## Context

Budget and invoice PDFs are rendered server-side with `@react-pdf/renderer` 4.5.x (`BudgetDocument.tsx`, `InvoiceDocument.tsx`, shared `DocumentHeader`, `JobItemsTable`, `DocumentSummary`, `TotalsBlock`, `PaymentBlock` in `apps/web/src/presentation/components/pdf/`). Each document is a single A4 `<Page>` (padding 40/48) and react-pdf flows overflow onto extra pages automatically. No component sets any page-break behavior, and there is no footer or per-page chrome.

Rendering the real `BudgetDocument` with long data reproduced three defects: (1) with 9 items the one-line disclaimer lands alone on page 2; (2) with 14 long items an item's description is cut across pages 1 and 2; (3) continuation pages have no table header, page number or document number.

The PDF components load React through `__non_webpack_require__` via a custom JSX runtime (`/** @jsxImportSource . */`) to avoid Next's RSC React; this must be kept. `next.config.ts` already lists `@react-pdf/renderer` as a server external package, and the renderer is shared by the export endpoints and the backup/cloud-sync use cases, so changes here affect all exported PDFs. Part 2 (live preview) will render these same components, so this layout becomes what users see while editing.

## Goals / Non-Goals

**Goals:**
- Clean page breaks for documents that legitimately need 2–3 pages: no split rows, no orphaned closing content.
- Every page is identifiable (document type, number, page X of Y) and continuation pages keep the table header.
- Same behavior for budgets and invoices through shared components; no change to amounts, existing labels or single-page body layout.
- Automated, render-based tests that would have caught the three reproduced defects.

**Non-Goals:**
- The live preview in the edit form (separate change).
- Showing per-item page markers in the editor, or any change to the edit UI.
- Redesigning the header, colors or typography; changing amounts or calculations.
- Repeating the issuer/client header on continuation pages.

## Decisions

### 1. Unsplittable rows only when they can fit on a page
A row `View` with `wrap={false}` moves whole to the next page, which is the desired behavior. But a spike showed that an unwrappable `View` taller than the page height logs "can't wrap between pages and it's bigger than available page height" and **silently truncates content** (268 of 600 repeated phrases survived). Unconditional `wrap={false}` would therefore lose data for a very long description.

Decision: set `wrap={false}` on a row only when its estimated height is safely below one page's usable height; larger rows stay breakable so all text is still rendered. The estimate is a line count (explicit newlines plus characters-per-line derived from the description column width and font size), and the cutoff is conservative (about 60% of usable page height) so estimation error cannot push a row that truly exceeds a page into the unwrappable path. Breakable oversized rows additionally set `orphans`/`widows` on the description text so a split never leaves a single stranded line.

Alternatives considered:
- *Unconditional `wrap={false}`*: simplest, but loses content (verified). Rejected.
- *Always breakable with `orphans`/`widows` only*: never loses content but still splits ordinary rows, contradicting the requirement. Rejected as the default.
- *Measure exact text height with react-pdf/fontkit and decide precisely*: more exact but couples to react-pdf internals; the conservative heuristic is enough because the fallback path is lossless.

### 2. Closing block is one unwrappable group
Wrap `DocumentSummary` and, for budgets, the disclaimer in a single `View wrap={false}` (new small shared wrapper, e.g. `ClosingBlock`) rendered after the table. Its height is small and bounded (a few lines), so the truncation risk in decision 1 does not apply. The last item row is bundled in the same unwrappable group (when that row itself is small enough to keep together, per decision 1), so a pushed closing block always has at least one item above it instead of sitting alone under a bare table header. react-pdf's `minPresenceAhead` was tried for this and had no effect on this layout, so `JobItemsTable` takes the closing block as a `closing` prop and renders the last row and the closing block inside one `wrap={false}` view. `BudgetDocument` passes the disclaimer as a child; `InvoiceDocument` passes none. The existing order (summary, then disclaimer) is kept; no change to `budget-pdf-disclaimer` requirements.

### 3. Table header repeats via a page-aware fixed element
react-pdf's `fixed` repeats an element on every page, including the first, where the header is already rendered in flow. A spike confirmed the following pattern works: a first-child `View fixed` whose `render` returns the header row only when `pageNumber > 1` (and `null` on page 1), while the normal in-flow header stays in the table. The header row is extracted into one component used by both places so columns stay identical, including the optional-column logic (`showQuantity`, `showUnitPrice`, `showTotal`), which `JobItemsTable` already derives. That derivation must be shared so the repeated header matches the first one.

Alternative considered: manually splitting items into page chunks and rendering a `<Page>` per chunk. Rejected because it requires predicting page capacity, which is the problem we are avoiding.

### 4. Footer via fixed absolutely-positioned text
A `fixed` `Text` positioned at the page bottom with `render={({ pageNumber, totalPages }) => ...}` shows "document type + number · Page X of Y". The page `paddingBottom` increases from 40 to about 60 so content stops above the footer. The accent bar and issuer/client header are unchanged (first page only, in flow). A spike verified `Page N of M` renders correctly on every page.

New label keys in the `pdf` message group (es/ca/en): a page-position template (e.g. `page`, `of`, or a single interpolated string). Document type labels already exist (`budget`, `invoice`); the footer uses them, so footer text for budgets and invoices differs only through existing labels.

### 5. Shared pieces, no per-document duplication
Add a `PageFooter` component and a `ClosingBlock` wrapper plus the extracted `ItemsTableHeader` in `components/pdf/`, used by both `BudgetDocument` and `InvoiceDocument`. Both files keep their own `<Page>` and styles (the accent color differs).

### 6. Test strategy
Add render-based tests that call `renderToBuffer` on both documents with generated data (short, 9 items, 14 long items, one oversized item) and assert page count and per-page text. This needs PDF text extraction; use `pdfjs-dist` as a dev dependency (it is also needed by part 2, where it renders previews). The current Jest config transforms with `tsx: false` and the PDF tests today inspect source text only, so the config needs JSX support for the PDF components and a global `__non_webpack_require__` pointing to `require` in the test environment.

## Risks / Trade-offs

- [Heuristic row estimate is inexact] → The cutoff is deliberately conservative; the fallback path (breakable) is lossless, so the worst case is an unnecessary split of a very tall row, never lost text. Cover it with the oversized-item test.
- [White space at the bottom of pages when a tall row or the closing block is pushed to the next page] → Accepted trade-off for clean breaks; it is the behavior requested.
- [Footer changes every exported PDF, including backup and cloud-sync outputs] → Intended; call it out in the proposal and verify those use cases still produce a valid PDF (they use the same renderer, so no code change is expected).
- [Jest needs JSX/runtime changes to render PDF components] → Isolate the config change to this purpose; confirm existing tests still pass.
- [react-pdf layout differences across versions] → Pin behavior with the render-based tests; the dependency is already `^4.5.1`.
- [Totals splitting was not observed in the earlier repro] → Covered anyway by decision 2 and a dedicated test that places the totals near a page boundary.

## Migration Plan

No data or API migration. Deploy as a normal code change; previously generated PDFs are unaffected. Rollback is reverting the commit. Visually verify a budget and an invoice at 1, 2 and 3 pages on a Preview deploy before merging to `prod`.

## Open Questions

- Exact footer wording and placement (left identity text, right page number) and the exact `paddingBottom`; settle while implementing against the rendered result.
- Whether the footer should also show the issuer name; default no, to keep it minimal.
