## 1. Test harness

- [x] 1.1 Make Jest able to render the PDF components: enable TSX in the SWC transform, honor the `@jsxImportSource .` pragma, and define a global `__non_webpack_require__` (= `require`) in the test setup; confirm all existing tests still pass
- [x] 1.2 Add `pdfjs-dist` as a dev dependency and write a small test helper that renders a budget/invoice via `renderToBuffer` and returns page count and text per page
- [x] 1.3 Add a data builder for test documents (short, 9 items, 14 long items, one item taller than a page) for both budgets and invoices
- [x] 1.4 Write the failing tests for the three reproduced defects (orphaned disclaimer, split item row, continuation page without header/footer) so they fail on the current code

## 2. Shared PDF pieces

- [x] 2.1 Extract the items table header row into a shared component and share the optional-column derivation so the first and repeated headers match
- [x] 2.2 Add a `ClosingBlock` wrapper (`View wrap={false}`) around the summary and an optional disclaimer child
- [x] 2.3 Add a `PageFooter` component (fixed, absolutely positioned, `render` with `pageNumber`/`totalPages`) showing document type, number and "Page X of Y"
- [x] 2.4 Add the page-position label to the `pdf` group in the es/ca/en message files and expose it through `pdf-translations`

## 3. Page-break behavior

- [x] 3.1 Add an item-row height estimate (explicit newlines plus wrapped characters per line from the description column width) and make rows `wrap={false}` only below a conservative fraction of usable page height
- [x] 3.2 Set `orphans`/`widows` on the description text of rows that stay breakable, and confirm an oversized item still renders all of its text
- [x] 3.3 Add the page-aware fixed table header (renders only when `pageNumber > 1`) as the first child of the page, keeping the in-flow header on page 1
- [x] 3.4 Apply the closing block, repeated header and footer to `BudgetDocument` (disclaimer inside the closing block) and increase page bottom padding so content clears the footer
- [x] 3.5 Apply the same changes to `InvoiceDocument` (no disclaimer) and keep accent bar and issuer/client header on the first page only

## 4. Verification

- [x] 4.1 Make the tests from 1.4 pass and add tests for: totals never split, header columns match when optional columns are hidden, footer text per locale (es/ca/en), footer does not overlap content, single-page document shows "Page 1 of 1"
- [x] 4.2 Run the full test suite, type check and lint for `@decolonia/web`
- [x] 4.3 Render sample budget and invoice PDFs at 1, 2 and 3 pages and inspect them visually (page images) for white-space and footer placement; adjust padding and the row-height cutoff if needed
- [x] 4.4 Verify the backup export and cloud-sync flows still produce valid PDFs with the shared renderer
- [x] 4.5 Update the affected main specs and docs after implementation (archive the change) and note the PDF footer change in the docs
