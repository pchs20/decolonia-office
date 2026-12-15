## 1. PDF localization

- [x] 1.1 Add the `pdf.workAddress` key to the Spanish (`Dirección del trabajo realizado`), Catalan (`Adreça del treball realitzat`), and English (`Address of work performed`) message catalogs.
- [x] 1.2 Confirm the typed `PdfLabels` shape exposes the new label.

## 2. PDF rendering

- [x] 2.1 Add a `WorkAddressBlock` component that renders a bold label followed by `<street>, <postal code> <city>` without hyphenating words, and renders nothing when street, postal code, and city are all empty.
- [x] 2.2 Render `WorkAddressBlock` with the client's work address right after the divider and before `JobItemsTable` in `InvoiceDocument` only, leaving `DocumentHeader` and `BudgetDocument` unchanged.

## 3. Verification

- [x] 3.1 Let the PDF test helpers take client and worker overrides.
- [x] 3.2 Add PDF tests covering: the label in every locale, placement between the header and the items table in invoices, display when work and billing addresses are equal, no issuer work address, first page only, omission when empty, and no work address in budgets.
- [x] 3.3 Run `pnpm test` and `pnpm check` (`pnpm build` skipped at the user's request).
- [x] 3.4 Render invoice PDFs and check the layout visually.
