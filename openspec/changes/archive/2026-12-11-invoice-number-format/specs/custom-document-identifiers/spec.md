## MODIFIED Requirements

### Requirement: Automatic identifiers remain the default
The system SHALL preserve the current automatic allocation flow when a document is created. The creation form SHALL start in automatic mode, with the next suggested identifier displayed. Budgets SHALL continue using the budget sequence, and invoices SHALL continue using the current-year invoice sequence, stored as the year directly followed by the sequence with no separator.

#### Scenario: Create budget without custom identifier
- **WHEN** a user creates a budget and leaves the identifier unchanged
- **THEN** the system allocates the next budget sequence value and stores it as the budget identifier

#### Scenario: Create invoice without custom identifier
- **WHEN** a user creates an invoice and leaves the identifier unchanged
- **THEN** the system allocates the next invoice sequence value for the current year and stores it as `<year><sequence>` (for example, sequence 30 in 2026 is stored as `202630`)

#### Scenario: Reset a custom identifier to automatic mode
- **WHEN** a user edits the suggested identifier during creation and then selects "Reset to automatic"
- **THEN** the form restores the original automatic suggestion and submits the document in automatic mode

### Requirement: Duplicated documents preserve identifier source metadata
The system SHALL duplicate budgets and invoices with a new internal UUID and allocated user-facing identifier while preserving the source document's explicit `identifier_source` value.

#### Scenario: Duplicate a budget with a custom identifier
- **WHEN** a budget marked with `identifier_source = custom` is duplicated
- **THEN** the new budget is persisted with a new UUID, a newly allocated identifier, and `identifier_source = custom`

#### Scenario: Duplicate an invoice with an automatic identifier
- **WHEN** an invoice marked with `identifier_source = automatic` is duplicated
- **THEN** the new invoice is persisted with a new UUID, a newly allocated current-year identifier in `<year><sequence>` format (for example, sequence 30 in 2026 is stored as `202630`), and `identifier_source = automatic`

#### Scenario: Duplicate queries remain column aligned
- **WHEN** the budget or invoice duplication repository executes its `INSERT ... SELECT` statement
- **THEN** every target column has exactly one corresponding expression and the transaction completes without a PostgreSQL column-count error
