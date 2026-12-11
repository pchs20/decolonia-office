## MODIFIED Requirements

### Requirement: Create a new invoice
The system SHALL allow users to create a new invoice with a client, optional notes, optional source budget linkage, and an empty job items list. The issuer (worker) SHALL be automatically resolved from the configured primary worker without user selection.

#### Scenario: Successful invoice creation
- **WHEN** user fills out the new invoice form with required fields (client) and a primary worker is configured
- **THEN** system creates an invoice with an auto-assigned year-scoped sequential number in the format `<year><sequence>` (for example, invoice sequence 30 in 2026 is stored as `202630`), the primary worker snapshot captured automatically, empty job items, and current timestamp

#### Scenario: Invoice creation blocked with no primary worker
- **WHEN** a user opens the new invoice form and no primary worker is configured in Settings
- **THEN** the system displays a blocking message indicating a primary worker must be configured, and the submit action is disabled

#### Scenario: Invoice assigned with year-scoped sequential number
- **WHEN** a new invoice is created
- **THEN** system assigns a year-scoped sequential number with the year directly followed by the sequence and no separator (e.g., invoice #20261, #20262 in 2026; invoice #20271, #20272 in 2027)

#### Scenario: Link invoice to existing budget
- **WHEN** user selects a source budget during invoice creation
- **THEN** system sets sourceBudgetId reference and optionally pre-populates job items from the budget (optional behavior, not required)

### Requirement: List invoices
The system SHALL display a paginated list of invoices with client name, number, total amount, and issued date.

#### Scenario: View invoice list
- **WHEN** user navigates to the invoices list page
- **THEN** system displays all invoices sorted by creation date descending, paginated by 20

#### Scenario: Filter by client
- **WHEN** user filters the invoice list by a specific client
- **THEN** system displays only invoices linked to that client

#### Scenario: Filter by year
- **WHEN** user filters the invoice list by year (e.g., 2026)
- **THEN** system displays only invoices issued in that year

#### Scenario: Search by invoice number
- **WHEN** user searches for an invoice number (e.g., "Invoice #202642" or legacy "Invoice #42/2026")
- **THEN** system returns matching invoices, including invoices whose existing identifiers retain the previous format
