# pdf-document-layout Specification

## Purpose
Defines how generated budget and invoice PDFs are laid out: the compact header and summary, and how multi-page documents break across pages (unsplit item rows, kept-together closing block, repeated table header and per-page footer).
## Requirements
### Requirement: Compact commercial document header
Generated budget and invoice PDFs SHALL render worker information, client information, and document identity information in a shared horizontal header, with the client block positioned between the worker block and the document block.

#### Scenario: Header contains all three information areas
- **WHEN** a budget or invoice PDF is rendered with worker and client data
- **THEN** the worker block appears on the left, the client block appears in the middle, and the title/image/number/date block appears on the right

#### Scenario: Header saves vertical space
- **WHEN** a budget or invoice PDF is rendered
- **THEN** client information is not rendered as a separate full-width section below the header

### Requirement: Optional client contact details
The client block SHALL render the client's name, tax ID, billing address, phone, and email when available, and SHALL omit missing optional phone or email values without displaying empty labels or placeholder text.

#### Scenario: Client phone and email are present
- **WHEN** the client has a phone number and email address
- **THEN** both values appear in the middle client block

#### Scenario: Client phone and email are absent
- **WHEN** the client phone and email values are null or absent
- **THEN** neither value nor an empty contact label appears in the PDF

### Requirement: Compact totals and payment summary
Budget and invoice PDFs SHALL render payment information in a left-hand summary column and subtotal, tax, and total information in a right-hand totals column within the same lower summary area.

#### Scenario: Bank account is configured
- **WHEN** the worker has a bank account
- **THEN** the payment method and bank account appear to the left of the totals computation

#### Scenario: Bank account is not configured
- **WHEN** the worker has no bank account
- **THEN** the payment block is omitted and the totals remain visible in the right-hand totals area

#### Scenario: Totals remain unchanged
- **WHEN** the lower summary layout is rendered
- **THEN** subtotal, tax, no-tax messaging, and total values retain their existing labels, values, and calculation order

### Requirement: Shared localized behavior
The compact layout SHALL apply consistently to both budget and invoice PDFs without changing existing localized labels, document images, dates, numbers, or budget-only disclaimer behavior.

#### Scenario: Budget PDF
- **WHEN** a budget PDF is rendered in a supported locale
- **THEN** it uses the compact header and lower summary layout and continues to render the budget disclaimer

#### Scenario: Invoice PDF
- **WHEN** an invoice PDF is rendered in a supported locale
- **THEN** it uses the compact header and lower summary layout and does not render the budget disclaimer

### Requirement: Item rows are never split across pages
Budget and invoice PDFs SHALL render each job item row (title, description, quantity, unit price and total) as an unsplittable unit. When a row does not fit in the space remaining on a page, the whole row SHALL move to the next page instead of continuing there.

#### Scenario: Long description does not fit at the bottom of a page
- **WHEN** a job item's title and description are taller than the space remaining on the current page
- **THEN** the entire row, including its numeric columns, starts at the top of the next page and no part of its text remains on the previous page

#### Scenario: Row taller than a full page
- **WHEN** a single job item is taller than the usable height of one page
- **THEN** the PDF still renders the complete item text (the row may continue onto following pages) and rendering does not fail or drop content

#### Scenario: Short items are unaffected
- **WHEN** all job item rows fit on the first page
- **THEN** rows keep their existing order, spacing and values

### Requirement: Closing block stays together
Budget and invoice PDFs SHALL render the closing block (payment details when present, subtotal, tax, total and, for budgets, the coverage disclaimer) as one unsplittable unit placed after the last item. If the block does not fit in the space remaining on the page, the whole block SHALL move to the next page. The block SHALL NOT be split between its parts, and the disclaimer SHALL NOT appear alone on a page when the totals are on a previous page.

#### Scenario: Closing block does not fit after the last item
- **WHEN** the last job item ends near the bottom of a page and the closing block would not fit below it
- **THEN** the last item row, the payment details, subtotal, tax, total and disclaimer all appear together on the next page, so the closing block is never on a page without at least one item above it

#### Scenario: Disclaimer is never orphaned
- **WHEN** a budget PDF is rendered with enough items that the disclaimer would not fit on the same page as the totals
- **THEN** the totals and the disclaimer appear on the same page

#### Scenario: Totals are never split
- **WHEN** a budget or invoice PDF spans multiple pages
- **THEN** the subtotal, tax and total lines always appear on the same page

#### Scenario: Invoice closing block
- **WHEN** an invoice PDF is rendered
- **THEN** its payment details and totals are kept together as one unit and no disclaimer is rendered

### Requirement: Items table header repeats on continuation pages
When the items table continues onto additional pages, the PDF SHALL repeat the table column header row (description, quantity, unit price and total, limited to the columns shown) at the top of each continuation page.

#### Scenario: Items span two pages
- **WHEN** job items continue onto a second page
- **THEN** the second page begins with the same column header row used on the first page, followed by the remaining items

#### Scenario: Single-page document
- **WHEN** all items fit on the first page
- **THEN** the column header appears once, on the first page

#### Scenario: Header row stays aligned with the columns
- **WHEN** the table shows only some optional columns (for example no quantity or unit price)
- **THEN** the repeated header row shows exactly the same columns as the first page header

### Requirement: Per-page footer with document identity and page count
Every page of a budget or invoice PDF SHALL show a footer containing the localized document type, the document number, and the page position in the form "Page X of Y" in the PDF locale. The footer SHALL NOT overlap page content.

#### Scenario: Footer on every page
- **WHEN** a budget or invoice PDF has more than one page
- **THEN** each page shows the document type and number and its own page number out of the total page count

#### Scenario: Single-page document footer
- **WHEN** a PDF has only one page
- **THEN** the footer shows "Page 1 of 1" in the PDF locale together with the document type and number

#### Scenario: Localized page label
- **WHEN** the PDF is rendered in Spanish, Catalan or English
- **THEN** the footer wording ("Página X de Y", "Pàgina X de Y", "Page X of Y") uses the corresponding locale

#### Scenario: Footer does not collide with content
- **WHEN** a page is filled with items
- **THEN** content stops above the footer area and never overlaps it

### Requirement: First-page identity blocks are not repeated
The accent bar and the issuer/client/document header SHALL be rendered on the first page only; continuation pages SHALL rely on the repeated table header and the footer for context.

#### Scenario: Continuation page content
- **WHEN** a PDF has a second page
- **THEN** the second page does not contain the issuer, client or document image header and does not render the accent bar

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
