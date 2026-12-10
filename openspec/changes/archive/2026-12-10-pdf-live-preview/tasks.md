## 1. Spike and dependency

- [x] 1.1 Move `pdfjs-dist` (pinned 4.10.38) from devDependencies to dependencies and confirm the test helper that uses it still works
- [x] 1.2 Spike: render a sample PDF blob to canvases in a client component with the pdf.js worker bundled by Next (dev server and `next build`), and note the working worker setup in the design if it differs from the plan

## 2. Server: totals and draft rendering

- [x] 2.1 Extract a pure domain function for subtotal, tax amount and total (pricing mode, manual subtotal, items, tax rate) and make `calculateBudgetTotals` and `calculateInvoiceTotals` use it; existing tests still pass and unit tests cover computed, manual-subtotal, quantity times unit price, total-price items and no tax
- [x] 2.2 Add draft-capable render methods to the `DocumentPdfRenderer` port and `createDocumentPdfRenderer` (render from already-built document response objects and items), keeping the existing id-based methods unchanged
- [x] 2.3 Add the draft request schema and validation (reuse the existing snapshot payload shape and validators; items, taxId, pricing mode, manual subtotal, number, date), rejecting invalid items and non-numeric prices with a 400
- [x] 2.4 Add the budget and invoice preview use cases: resolve the tax through the tax repository port, compute totals with the pure function, build the response objects, render, and persist nothing
- [x] 2.5 Add `POST /api/budgets/preview-pdf` and `POST /api/invoices/preview-pdf` route handlers returning `application/pdf` (thin adapters, locale from the existing cookie, body size limit, same error mapping as the other routes)
- [x] 2.6 Add both endpoints to the OpenAPI artifact and extend the contract check if it covers PDF routes
- [x] 2.7 Server tests: valid draft returns a PDF, unauthenticated request rejected, invalid draft returns 400, no database writes, browser-supplied totals ignored, preview of a draft equal to a saved document has the same page count and text as the export, for budgets and invoices

## 3. Client: preview logic

- [x] 3.1 Implement the preview request lifecycle as plain functions: debounce about 500 ms, abort of in-flight requests, sequence numbers so only the latest response is used, skipping identical drafts, keeping the last good render on error
- [x] 3.2 Unit tests for the lifecycle logic (rapid changes send one request, outdated requests cancelled, out-of-order responses discarded, error keeps last render, recovery on next change)
- [x] 3.3 Implement `usePdfPreview` (draft builder in, blob, page count, loading, error and missing-data state out) on top of the lifecycle functions
- [x] 3.4 Implement `PdfPreview`: pdf.js canvases per page sized for the device pixel ratio (all pages are drawn off screen and swapped in together; lazy rendering was left out as documents are a few pages), page count chip with singular and plural, dimmed previous render with "Updating…", first-load placeholder, error and missing-data messages
- [x] 3.5 Implement the responsive layout shell: side by side with a sticky preview at about 1280 px and wider, "Edit | Preview (N pages)" tabs below that with both panes kept mounted, and phone display with pages fitted to the width plus pinch-to-zoom and pan

## 4. Client: form integration

- [x] 4.1 Add `onValuesChange` (reports null when the form closes) to `JobItemForm` without changing `onDirtyChange` or commit behavior; the draft building and ghost item logic is unit tested in `build-preview-draft.test.ts`
- [x] 4.2 Integrate the preview into `BudgetForm` (new and edit): build the draft from form state including the in-progress item, number and delivery date; drop the narrow `max-w-2xl` wrappers on the budget new and edit pages so the split layout fits
- [x] 4.3 Integrate the preview into `InvoiceForm` (new and edit) the same way, with the issue date and source budget handling, and the same page wrappers
- [x] 4.4 Add all new messages in `es`, `ca` and `en` (tabs, page chip singular and plural, updating, error, missing data) and keep the i18n tests passing
- [x] 4.5 Confirm the preview never marks the form dirty and does not change what is submitted when saving

## 5. Verification

- [x] 5.1 Run `pnpm test`, `pnpm check` and `pnpm build`, and fix any failures
- [x] 5.2 In a browser, verify budget and invoice forms: items update the preview, the typed item appears before pressing Add, page count and breaks match the exported PDF, rapid typing does not show stale pages, switching tabs keeps data, and the error and missing-data states show correctly
- [x] 5.3 Verify the narrow (tablet) and phone layouts with viewport emulation, including fit-to-width pages and zoom, and the Catalan and English interface
- [x] 5.4 Measure preview render time (locally, and on a Vercel Preview deployment if available) and record the result and any cold-start concern
- [x] 5.5 Update the README and docs for the preview, and sync and archive the change after verification
