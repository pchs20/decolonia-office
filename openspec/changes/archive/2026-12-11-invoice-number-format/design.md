## Context

Invoice identifiers are stored as text. Automatic numbering allocates a per-year sequence and currently formats it as `<sequence>/<year>` in invoice creation, the creation-form suggestion, and invoice duplication. Lists, details, PDFs, search, and exports consume the stored identifier. Custom identifiers are user-provided text, and existing invoice identifiers must remain unchanged.

The change affects multiple application paths but does not alter the sequence model, database schema, API contract, or the identity of stored invoices. The in-force ADRs were reviewed: ADR-0005 keeps user-facing identifiers distinct from UUID identity and permits non-unique identifiers; none requires a particular automatic invoice format.

## Architecture Diagrams

Not needed: the existing allocation and persistence boundaries remain unchanged; only the automatic identifier formatting changes.

## Goals / Non-Goals

**Goals:**

- Store new automatically allocated invoice identifiers as `<year><sequence>` with no separator or sequence padding (for example, `2026` + `30` = `202630`).
- Keep the creation-form suggestion consistent with the value persisted by the application.
- Use the same format for newly duplicated invoices.
- Preserve existing identifiers, custom identifiers, sequence allocation, and budget numbering.

**Non-Goals:**

- Reformat or migrate existing invoice records.
- Change invoice sequence state, year scoping, or custom identifier rules.
- Change API response shapes, PDF/export naming rules, or invoice UUIDs.

## Decisions

1. **Keep the year-scoped sequence and change only automatic identifier composition.** The sequence allocator continues returning the next integer for the current year. Application paths combine that year and sequence directly as `<year><sequence>`. This preserves existing numbering state and avoids a database migration. Alternatives considered: changing the sequence data model or adding a separator/padding; both are unnecessary for the requested `30/2026` → `202630` format.

2. **Apply one formatting rule at every automatic-numbering entry point.** Invoice creation, its automatic suggestion, and invoice duplication must all produce the same year-first value. Display surfaces continue rendering the stored identifier, so no separate conversion or presentation-only formatting is introduced. Custom identifiers bypass automatic formatting.

3. **Leave historical identifiers untouched.** Existing rows, including identifiers such as `30/2026`, retain their exact value and remain searchable/exportable. New duplicates receive a newly allocated identifier in the new format rather than inheriting the source number. This avoids rewriting user-facing historical references.

## Risks / Trade-offs

- [Risk] Historical and new invoices will have different identifier formats → Keep search and display based on the stored identifier; do not normalize older values.
- [Risk] One automatic-numbering path could retain the old format → Cover creation, creation-form suggestion, and duplication with focused tests against the same examples.
- [Trade-off] The concatenated format has no visual separator → This matches the requested example; custom identifiers remain available for users who need another representation.

## Migration Plan

No database migration is required. Deploy the application change; existing stored identifiers remain untouched. Rollback requires reverting the formatting behavior only; identifiers created in the new format remain valid text identifiers and are not rewritten.

## Open Questions

None identified. The sequence remains year-scoped and unpadded; historical identifiers remain unchanged.
