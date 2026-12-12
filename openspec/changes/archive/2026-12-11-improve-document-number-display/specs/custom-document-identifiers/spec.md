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
- **WHEN** a user edits the suggested identifier during creation and activates the localized reset action
- **THEN** the form restores the original automatic suggestion and submits the document in automatic mode

## ADDED Requirements

### Requirement: Document-number controls remain readable in budget and invoice forms
The system SHALL display the document-number input beside the reset action, following the delivery-date input-and-button layout. The number input SHALL use the same width as the delivery-date input and continue to support the existing custom-identifier length and validation rules. In creation forms, the reset action SHALL remain on one line and use concise localized wording, showing the automatic suggestion inline when one is available.

#### Scenario: View document-number input while creating or editing
- **WHEN** a user opens a budget or invoice creation or editing form
- **THEN** the document-number input has the same width as the delivery-date input and remains usable for supported custom identifiers

#### Scenario: View automatic reset action during creation
- **WHEN** a user opens a budget or invoice creation form and an automatic identifier suggestion is available
- **THEN** the reset action is displayed beside the number input on one line with a concise localized label and the suggested identifier inline

#### Scenario: Reset a custom identifier during creation
- **WHEN** a user changes the suggested identifier and activates the reset action
- **THEN** the form restores the automatic suggestion and submits the document in automatic mode
