## Why

Budgets and invoices are edited in a form but the PDF can only be exported from the detail page after saving. While editing, there is no way to see how many pages the document will have or where the pages will break, so users trim text blindly and loop through edit, save, export, look, edit again to avoid a stray extra page. A live preview of the real PDF next to the form removes that loop. The previous change (`pdf-page-layout`, PR #52) made multi-page breaks clean and predictable, so what the preview shows is now worth trusting.

## What Changes

- A live preview of the PDF next to the budget and invoice edit forms (create and edit), identical behavior for both document types.
- The preview shows the real PDF, produced by the same server-side react-pdf components as the export, so page count and page breaks are exact.
- The preview renders the **unsaved draft** (items, client and worker details, tax, notes, pricing mode, manual subtotal, number, date), not what is stored in the database. Two new authenticated preview endpoints (budget and invoice) accept the draft and return PDF bytes. They never write to the database.
- Totals in the preview come from the server's normal totals calculation, extracted into a shared pure function so the preview cannot diverge from the saved document.
- Pages are drawn with pdf.js onto canvases, not an iframe or embed, so the preview works on desktop, iPad, iPhone and Android.
- Layout: side by side on wide screens (form left, preview sticky right); tabs "Edit | Preview (N pages)" on narrower screens; a "N pages" chip in the preview header. On phones whole pages are fitted to the screen width, with pinch-to-zoom and pan.
- Updates while typing: the item currently being typed appears in the preview as a not-yet-added item. Updates are debounced (about 500 ms), outdated requests are cancelled so a stale render never replaces a newer one, and the previous render stays visible, dimmed, with an "Updating…" indicator.
- The preview shows the number from the form's number field and dates from the form values (today for new documents).
- New UI text in Spanish, Catalan and English.
- `JobItemForm` reports its in-progress values so the preview can include them.
- `pdfjs-dist` moves from a dev dependency to a runtime dependency.

## Capabilities

### New Capabilities
- `document-live-preview`: the draft-based PDF preview for budget and invoice forms: draft preview endpoints, what the preview must show, update behavior (debounce, cancellation, no blank flashes, in-progress item), responsive layout and per-device display, localization.

### Modified Capabilities
<!-- None. Existing requirements in budget-management and invoice-management (totals, PDF export) keep their behavior; the totals calculation is only refactored into a shared pure function. -->

## Impact

- Code: `apps/web/src/presentation/components/commercial-documents/` (`BudgetForm.tsx`, `JobItemForm.tsx`), `apps/web/src/presentation/components/invoices/InvoiceForm.tsx`, a new shared preview component and hook, new API routes under `apps/web/app/api/budgets/` and `apps/web/app/api/invoices/`, the PDF renderer in `apps/web/src/infrastructure/pdf/document-pdf-renderer.ts`, the totals calculation in `apps/web/src/application/use-cases/budget-use-cases.ts` and `invoice-use-cases.ts`, the `budgets/new`, `budgets/[id]` edit and invoice equivalents pages (wider layout), i18n message files (es, ca, en), and the OpenAPI document.
- APIs: two new POST endpoints (draft preview) returning `application/pdf`. Existing endpoints are unchanged.
- Dependencies: `pdfjs-dist` (pinned 4.10.38, Node 20 compatible) becomes a runtime dependency; its worker must be bundled for Next.js.
- Operations: each preview is a server render (about 100–350 ms locally); to be measured on a Vercel Preview deployment within the free tier.
- Out of scope (future work): per-item page markers in the item list and click-to-jump to an item's page; any change to the PDF layout; offline support.
