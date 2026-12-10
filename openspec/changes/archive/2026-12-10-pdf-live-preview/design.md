## Context

Budgets and invoices are created and edited in `BudgetForm.tsx` and `InvoiceForm.tsx`. Both keep the whole document as an unsaved client-side draft until the user presses save: items live in local state (`formItems`, new ones with `new-…` ids), together with client and worker snapshots, tax, pricing mode, manual subtotal, number and date. Items are only persisted on submit, one request per item. `JobItemForm` only commits an item through `onSubmit` ("Add") and exposes `onDirtyChange`, not its values.

The PDF is generated on the server with react-pdf (`BudgetDocument`, `InvoiceDocument`, rendered by `infrastructure/pdf/document-pdf-renderer.ts`) and can only be exported from the saved document's detail page (`/api/budgets/[id]/pdf`, `/api/invoices/[id]/pdf`). The PDF components load React through `__non_webpack_require__` and a custom JSX runtime, so they cannot run in the browser bundle. Totals are calculated in `calculateBudgetTotals` and `calculateInvoiceTotals` (`application/use-cases/`), two near-identical functions that read items from repositories and persist the result, so there is no pure, reusable calculation.

Prior change `pdf-page-layout` (PR #52) made multi-page documents break cleanly, with a footer showing "Page X of Y". Users edit on desktop, iPad, iPhone and Android. The app is deployed on Vercel (free tier) with Supabase; a server render took about 100–350 ms locally. Every route except login and auth is protected by the Auth.js middleware.

Constraints from accepted ADRs: ADR 0002 requires one-way layering (`app/api` adapters compose `application` use cases which use `domain` and outbound ports; infrastructure implements the ports), flat transport contracts, and OpenAPI kept as a source-controlled artifact. ADR 0003 and 0005 (commercial document design decisions, non-unique identifiers) are not affected.

## Architecture Diagrams

```
 Browser (form page)                        Server (Next.js route handlers)
┌──────────────────────────────┐            ┌─────────────────────────────────────────┐
│ BudgetForm / InvoiceForm     │            │ POST /api/budgets/preview-pdf           │
│  draft state ─┐              │            │ POST /api/invoices/preview-pdf          │
│  JobItemForm ─┤ in-progress  │  draft     │  validate draft → load tax by id        │
│               ▼ item         │  JSON      │  → pure totals calc (shared w/ saving)  │
│  usePdfPreview (debounce,    │──────────▶ │  → map to response shape                │
│   AbortController, latest-   │            │  → renderToBuffer(BudgetDocument|…)     │
│   wins)                      │  PDF bytes │  (same renderer as the export)          │
│        │                     │◀────────── │                                         │
│        ▼                     │            └─────────────────────────────────────────┘
│ PdfPreview (pdf.js → canvas) │
└──────────────────────────────┘
```

Assumptions: single user at a time per document; preview traffic stays well inside Vercel free-tier limits. Open question: render time and cold start on a Preview deployment (see Open Questions).

## Goals / Non-Goals

**Goals:**
- An exact, live preview of the draft PDF while editing budgets and invoices, on every device the user has.
- Reuse the real PDF components, and make preview totals provably the same as saved totals.
- Keep saving and form behavior unchanged.

**Non-Goals:**
- Per-item page markers in the item list, click-to-jump to an item's page (future work).
- Changes to the PDF layout, the export endpoints or the detail page.
- Offline support, collaborative editing, or storing preview renders.
- Rendering PDFs in the browser.

## Decisions

### 1. Render on the server from a draft payload
The preview endpoints (`POST /api/budgets/preview-pdf`, `POST /api/invoices/preview-pdf`) take the draft and return PDF bytes. The draft body reuses the snapshot payload shape and validators already used by budget and invoice create/update (including `toDocumentPartySnapshotPayload` output), plus `items`, `taxId`, `pricingMode`, `manualSubtotalAmount`, `number`, and the delivery or issue date. No identifiers or database rows are required, so it also works for documents that do not exist yet.

Alternatives considered: *save automatically, then render the stored document* (rejected: changes what is persisted and creates junk documents); *render in the browser with `@react-pdf/renderer`* (rejected: the components depend on a server-only React loading trick, the library is heavy for phones, and the client would need a second copy of the layout pipeline); *an HTML mock of the PDF* (rejected: not exact, which defeats the purpose).

### 2. Extract a pure totals calculation
Move the subtotal, tax and total arithmetic out of `calculateBudgetTotals` and `calculateInvoiceTotals` into one pure domain function (input: pricing mode, manual subtotal, items, tax rate; output: subtotal, tax amount, total). Both existing use cases call it, and so does the preview use case. This removes today's duplication and guarantees preview and saved totals cannot diverge. The browser's own subtotal computation in the form is left alone and is never sent. Behavior of existing use cases must not change, and existing tests must continue to pass.

### 3. Layering (ADR 0002)
Route handlers in `app/api/.../preview-pdf/route.ts` are thin adapters. A new application use case builds a preview document from the draft: it resolves the tax through the existing tax repository port, calls the pure totals function and returns a document response object. The existing `DocumentPdfRenderer` port gets draft-capable render methods (accepting already-built response objects) next to the current `renderBudgetPdf(documentId)` methods, so the react-pdf code stays in `infrastructure/pdf`. Both new endpoints are added to the OpenAPI artifact, and the contract check script is extended if it covers PDF routes.

### 4. Show the PDF with pdf.js on canvases
The client fetches the PDF as a blob and renders every page with `pdfjs-dist` into canvases (sized by device pixel ratio for sharpness). An iframe or embed is not used: iOS Safari shows only the first page and Android Chrome does not render PDFs inline, and the user works on both. `pdfjs-dist` is pinned to 4.10.38 (already a dev dependency, Node 20 compatible) and moves to runtime dependencies. The pdf.js worker is loaded as a bundled module worker through Next's asset handling; this is validated early because worker loading is the most common integration failure.

Alternatives considered: *iframe/embed/object* (rejected as above); *server-side rasterization to images* (works everywhere but needs native or WASM tooling on Vercel and returns heavier payloads); *a third-party viewer component* (more code to own and less control over page count, scaling and zoom).

### 5. One reusable preview component and hook, used by both forms
A `PdfPreview` component (canvas pages, page count chip, updating overlay, error and "missing data" states, layout shell with the wide-screen split and the narrow-screen tabs) and a `usePdfPreview` hook (debounce, cancellation, latest-wins, keeps the last render) live in `presentation/components/commercial-documents/` and are used by `BudgetForm` and `InvoiceForm`. The forms only provide a function that builds the draft payload and the document kind. This keeps budget and invoice behavior identical by construction.

### 6. Request lifecycle: debounce, cancellation, latest wins
The hook waits about 500 ms after the last change, aborts any in-flight request with an `AbortController` when a new one starts, and tags each request with an increasing sequence number so a response that is no longer the latest is discarded even if abort did not stop it. While loading, the previous canvases stay mounted and are dimmed with an "Updating…" indicator; the first load shows a placeholder. On error the last good render is kept and a non-blocking message is shown; the next form change retries. The draft payload is serialized and compared so identical drafts do not trigger a new request. These rules are implemented in plain, testable functions separate from React.

### 7. Include the item being typed
`JobItemForm` gets an optional `onValuesChange` callback reporting its current values (and a way to know when it is closed or cancelled). The form stores that in-progress item and the preview draft adds it as an extra row, or substitutes it for the item being edited, as soon as its title is non-empty. Closing or cancelling the item editor clears it. This must not change dirty-state behavior (`onDirtyChange`) or when items are committed.

### 8. Layout
On screens of about 1280 px and wider the page shows the form (kept at its current width) on the left and the preview sticky on the right (`position: sticky` with its own scroll). Below that, a two-tab control "Edit | Preview (N pages)" switches between them; both stay mounted so form state is never lost, and the preview is refreshed in the background so it is current when its tab is opened. On phones pages are scaled to fit the width and the preview supports pinch-to-zoom and pan (native touch scrolling with a scalable inner container). The page containers for the new and edit routes drop their `max-w-2xl` wrapper so the split layout can use the full width.

### 9. Preview state is separate from form state
Preview data (blob, page count, loading and error flags) lives in the hook and never feeds back into the form, so it cannot mark the form dirty or alter what is submitted.

### 10. Localization
New messages (tabs, page count chip with singular and plural, updating, error, missing data) are added under the existing i18n structure in `es`, `ca` and `en`. The PDF locale in the preview follows the same cookie-based locale as the export.

### 11. No new ADR
This change adds an endpoint, a component and a dependency inside the existing architecture. It does not revise any in-force ADR, so no ADR is created.

## Risks / Trade-offs

- [Server render cost on Vercel free tier; cold starts could make the first preview slow] → debounce and cancellation limit calls; measure on a Preview deployment; keep the previous render visible so latency never blanks the screen.
- [pdf.js worker configuration under Next.js (bundling, CSP, Node vs browser builds)] → spike it first; pin 4.10.38; keep the worker as a bundled asset.
- [Large documents (many pages) make many canvases heavy on phones] → render pages lazily as they approach the viewport and reuse canvases between renders.
- [Preview totals diverging from saved totals] → single shared pure function used by both; a test asserts parity.
- [Draft payload drifting from create/update payloads] → reuse the same snapshot payload builders and validators; add a test that a draft equal to a saved document renders the same pages as the export.
- [Stale or flickering updates while typing fast] → latest-wins sequencing plus keeping the previous render; unit tests on the lifecycle logic.
- [Wider page layout changes the look of the form pages] → keep the form column at its current width; only add the preview column.
- [Draft endpoints accept arbitrary client data and render PDFs, a possible abuse surface] → same authentication and allowlist as every API route, request body size limit, strict validation, no persistence.

## Migration Plan

No data migration. Deploy as a normal change: new routes, new dependency usage in the client bundle, updated pages. Roll back by reverting the commit; the export endpoints and saved data are unaffected. Verify on a Vercel Preview deployment (render time, pdf.js worker, iOS Safari and Android Chrome) before merging to `prod`.

## Open Questions

- Real render time and cold-start behavior on the Vercel free tier (to be measured during implementation).
- Exact body size limit for the draft payload (items are plain text; likely a few hundred KB at most).
- Whether the mobile "Preview" tab should auto-refresh while hidden or only when opened (default: refresh in the background with the same debounce; revisit if it proves wasteful on mobile data).
