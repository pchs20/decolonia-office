## Context

Budget and invoice PDFs are built from shared react-pdf components in `apps/web/src/presentation/components/pdf/`. `BudgetDocument` and `InvoiceDocument` render the same sequence: accent bar, `DocumentHeader` (issuer, client, and a document column with title, image, number, and date), a divider, `JobItemsTable` with its closing block, and `PageFooter`.

`ClientSnapshot.workAddress` already reaches both documents through `client`, but nothing renders it. The live preview (`document-live-preview`) renders these same components from form data.

In-force ADRs (0001–0006, none superseded) do not constrain PDF composition; ADR-0003 only covers the JobItem model, table inheritance, and compiler settings.

## Goals / Non-Goals

**Goals:**
- Show on every invoice PDF where the invoiced work was done.
- Make it read as information about the job, not about either party.

**Non-Goals:**
- Showing it on budget PDFs (product decision).
- Showing the issuer's work address.
- Hiding the work address when it equals the billing address.
- Changing the document header, snapshots, API responses, persistence, or the client form.
- A per-document work site distinct from the client's work address.

## Decisions

### 1. Place it between the divider and the job items table

```
DocumentHeader   (issuer | client | title, image, number, date)              ← unchanged
divider
Dirección del trabajo realizado:  Via Octaviana 38, 08340 Vilassar de Mar   ← new
Descripción        Cant.   Precio unit.   Total
...
```

The work address introduces the list of invoiced work, so readers do not mistake it for an issuer or client detail.

- **Alternative:** inside the header, below the issuer and client blocks. This was implemented first and rejected after review: starting under the issuer's details, it read as an attribute of the worker, and the small grey label looked like a footnote.
- **Alternative:** a full-width tinted band. Rejected for now: it competes with the table header for attention.

### 2. Invoices only, with a past-tense label

The work address is shown on invoices only, labelled `Dirección del trabajo realizado` / `Adreça del treball realitzat` / `Address of work performed`. Because only invoices show it, the label can describe completed work.

- **Alternative:** show it on budgets and invoices with a tense-neutral label (`Lugar de realización`). This was implemented and reviewed, then narrowed to invoices by product decision.

### 3. One-line statement with a bold label

`WorkAddressBlock({ address, label })` renders a row: the label in bold, at body size, followed by `<street>, <postal code> <city>` in a flex column that wraps under itself. Hyphenation is disabled for the address (`hyphenationCallback` returns whole words), so street and town names are never split.

### 4. Rendered by `InvoiceDocument`, first page only

`InvoiceDocument` renders `<WorkAddressBlock address={invoice.client.workAddress} label={labels.workAddress} />` right after the divider. It sits outside `JobItemsTable`, so the repeated continuation header on later pages does not include it. `DocumentHeader` and `BudgetDocument` are untouched.

### 5. Always render, omit only when empty

The block renders whenever any of street, postal code, or city is non-empty, without comparing it to the billing address (product decision). Persisted clients always have a work address (the client validator requires street, city, and postal code), so omission only covers incomplete draft data in the live preview, where it prevents an orphan label.

### 6. `pdf.workAddress` translation key

`PdfLabels` is typed from the `pdf` section of `es.json`, so the key goes in that section of all three catalogs.

## Risks / Trade-offs

- [The block adds one or two lines on the first page, so an invoice that just fit on one page may now break onto a second] → Accepted: page breaking already handles any content height.
- [Showing the same address twice when work and billing match] → Accepted product decision. The label shows that they mean different things.

## Migration Plan

Presentation-only. Existing invoices show the work address the next time their PDF is generated, because the data is already in their snapshots. Rollback means reverting the component and catalog changes.

## Open Questions

None.
