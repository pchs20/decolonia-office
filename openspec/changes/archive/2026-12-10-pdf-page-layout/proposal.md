## Why

When a budget or invoice needs more than one page, the generated PDF breaks in awkward places: the closing disclaimer can end up alone on a second page, an item's description can be cut in half across pages, and the continuation page has no table header, page number or document number. This was reproduced by rendering the real `BudgetDocument` with long data. Users trim content just to avoid a stray second page and cannot tell where a longer document will be cut. Documents that legitimately need 2–3 pages should break cleanly and be identifiable page by page.

This is part 1 of 2. Part 2 (a separate change) adds a live PDF preview in the edit form, which will show this corrected layout.

## What Changes

- Item rows in the items table are never split across pages: a row that does not fit moves whole to the next page.
- The closing block (totals, payment/bank details and, for budgets, the disclaimer) is kept together as one unit: it is never split and never leaves the disclaimer or a fragment alone on a page.
- The items table header row (Description / Qty / Unit price / Total) repeats at the top of every page after the first.
- Every page shows a footer with the document type and number and "Page X of Y", localized (es/ca/en) through new PDF labels.
- The issuer/client header block and the accent bar remain on the first page only.
- Applies identically to budget and invoice PDFs, using the shared PDF components.
- No change to amounts, labels of existing fields, calculations, or single-page documents' appearance beyond the new footer.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `pdf-document-layout`: adds requirements for page-break behavior (unsplittable item rows, unsplittable closing block), repeated table header on continuation pages, and a per-page footer with document number and page count.

## Impact

- Code: `apps/web/src/presentation/components/pdf/` (`BudgetDocument.tsx`, `InvoiceDocument.tsx`, `JobItemsTable.tsx`, `DocumentSummary.tsx`, possibly a new shared footer component), `apps/web/src/presentation/i18n/pdf-translations.ts` and the es/ca/en message files (new "page X of Y" labels).
- Tests: new render-based Jest tests under `apps/web/src/infrastructure/pdf/__tests__/` (page counts and extracted text per page).
- APIs and data: none. Export endpoints, backup/cloud-sync use of the renderer and the database are unaffected, but exported PDFs change appearance (footer on every page).
- Dependencies: none new (uses existing `@react-pdf/renderer` 4.5.x features: `wrap={false}`, `fixed`, `render` page numbers).
- Follow-up (not in this change): live PDF preview in the edit form.
