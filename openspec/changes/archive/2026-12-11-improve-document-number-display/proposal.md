## Why

On budget and invoice forms, the document-number input is visually cramped beside a reset button whose label wraps onto multiple lines. Make the number easier to see and edit while keeping the reset action clear and compact.

## What Changes

- Match the number input and reset action to the delivery-date input-and-button layout in both create and edit forms, while preserving support for long custom identifiers.
- Keep the create-only reset button label on one line and shorten its localized wording (for example, `Restablecer (2347)`).
- Preserve existing identifier behavior: resetting restores the automatic suggestion and automatic source mode.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `custom-document-identifiers`: Clarify the number-field and reset-control presentation in budget and invoice forms while preserving reset semantics.

## Impact

- Budget and invoice form layout in `apps/web/src/presentation/components/commercial-documents/BudgetForm.tsx` and `apps/web/src/presentation/components/invoices/InvoiceForm.tsx`.
- Localized reset-control wording in the English, Spanish, and Catalan message files under `apps/web/src/presentation/i18n/messages/`.
- The `custom-document-identifiers` OpenSpec capability.
