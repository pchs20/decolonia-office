## Why

Automatically assigned invoice identifiers currently put the sequence before the year (for example, `30/2026`). Use the year-first format `202630` for new automatic invoice identifiers while preserving identifiers already assigned to existing invoices.

## What Changes

- Store automatically allocated invoice identifiers as the invoice year followed directly by the sequence number (for example, sequence `30` in `2026` becomes `202630`).
- Apply the format to newly created and duplicated invoices that use automatic numbering.
- Leave existing invoice identifiers, custom identifiers, and budget numbering unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `invoice-management`: Specify the year-first format for automatically assigned invoice identifiers.
- `custom-document-identifiers`: Specify that automatic invoice identifiers use the new format, including when duplicating invoices, without changing custom identifiers.

## Impact

Changes the invoice numbering requirements and the automatic identifier allocation paths for invoice creation and duplication. Existing stored identifiers remain unchanged; no API shape or dependency change is anticipated.
