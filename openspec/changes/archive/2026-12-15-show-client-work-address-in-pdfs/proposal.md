## Why

Invoice PDFs only show the client's billing address, even though every client snapshot also stores a work address. The person reading an invoice cannot tell where the invoiced work was done, which matters when the billing address differs from the property or site that was worked on. The data is already materialized in `ClientSnapshot`; it is simply never rendered.

## What Changes

- Show where the invoiced work was done, from the client's work address, on invoice PDFs.
- Place it on the first page between the header divider and the job items table, as a bold label followed by the address on one line. It reads as part of the job, not as a detail of the issuer or the client.
- Label it `Dirección del trabajo realizado` (es), `Adreça del treball realitzat` (ca), `Address of work performed` (en).
- Show it always, including when the work address is identical to the billing address.
- Budget PDFs do not show it. The document header is unchanged, and only the client's work address is shown; the issuer's stays out of the PDF.
- Omit it (with no standalone label) when the snapshot's work address has no content, which can only happen with incomplete draft data in the live preview.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `pdf-document-layout`: invoice PDFs gain a localized work address statement on the first page, immediately before the job items table.

## Impact

- Affected PDF presentation components under `apps/web/src/presentation/components/pdf/` (a new work address block, rendered by `InvoiceDocument`).
- Affected PDF translation catalogs (`pdf` section of `es.json`, `ca.json`, `en.json`).
- New PDF rendering tests; the PDF test helpers accept client and worker overrides.
- Applies to exported invoice PDFs and the invoice live preview alike, since both use the same components.
- No API, persistence, database, snapshot, or dependency changes.
- No architecture decision record is expected: this is a presentation change within the existing PDF export design.
