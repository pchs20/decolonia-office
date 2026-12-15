## ADDED Requirements

### Requirement: Invoices show the address of the work performed
Invoice PDFs SHALL show where the invoiced work was done, taken from the client's work address in the materialized `ClientSnapshot`. It SHALL be rendered on the first page, after the header divider and immediately before the job items table, as one statement: a bold localized label followed by the address formatted as `<street>, <postal code> <city>`. It SHALL be rendered whenever the work address has content, including when it is identical to the client's billing address. Budget PDFs SHALL NOT show it. The issuer's work address SHALL NOT be rendered, and the document header SHALL keep its existing content and layout.

#### Scenario: Invoice PDF shows the work address
- **WHEN** an invoice PDF is rendered for a client snapshot with a work address
- **THEN** the first page shows the localized label followed by the work address, between the header and the job items table header

#### Scenario: Budget PDF does not show the work address
- **WHEN** a budget PDF is rendered for a client snapshot with a work address
- **THEN** neither the label nor the client's work address appears in the PDF

#### Scenario: Work address identical to billing address
- **WHEN** an invoice PDF is rendered and the client's work address equals the billing address
- **THEN** the work address is still shown, and the billing address remains in the client block

#### Scenario: Issuer work address stays hidden
- **WHEN** an invoice PDF is rendered and the worker snapshot's work address differs from its billing address
- **THEN** no issuer work address appears anywhere in the PDF

#### Scenario: First page only
- **WHEN** an invoice PDF spans several pages
- **THEN** the work address appears only on the first page, and continuation pages show only the repeated items table header

#### Scenario: Long addresses wrap between words
- **WHEN** the work address does not fit on one line
- **THEN** it wraps under itself, aligned after the label, without splitting words with a hyphen

#### Scenario: Work address without content
- **WHEN** an invoice PDF or live preview is rendered from a client snapshot whose work address street, postal code, and city are all empty
- **THEN** the work address is omitted and no standalone label is rendered

### Requirement: Work performed label is localized
The PDF translation catalog SHALL provide the invoice work address label for every supported locale: `Dirección del trabajo realizado` (Spanish), `Adreça del treball realitzat` (Catalan), and `Address of work performed` (English).

#### Scenario: Supported locales provide the label
- **WHEN** an invoice PDF is rendered in Spanish, Catalan, or English
- **THEN** the work address uses that locale's label
