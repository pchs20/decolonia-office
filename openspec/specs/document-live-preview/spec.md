# document-live-preview Specification

## Purpose
Show the real PDF of an unsaved budget or invoice beside its edit form, so page count and page breaks are visible while editing.

## Requirements

### Requirement: Draft preview endpoints
The system SHALL provide authenticated preview endpoints for budgets and invoices that accept the unsaved draft of a document (items, client and worker details, tax, pricing mode, manual subtotal, number and date) and respond with a PDF rendered by the same components used for the PDF export. The endpoints SHALL NOT create, modify or delete any stored data, and SHALL require the same authentication and allowlist checks as the rest of the API.

#### Scenario: Valid budget draft returns a PDF
- **WHEN** an authenticated client posts a valid budget draft to the budget preview endpoint
- **THEN** the response is a PDF (`application/pdf`) rendered with the draft values and nothing is persisted

#### Scenario: Valid invoice draft returns a PDF
- **WHEN** an authenticated client posts a valid invoice draft to the invoice preview endpoint
- **THEN** the response is a PDF rendered with the draft values and nothing is persisted

#### Scenario: Unauthenticated request is rejected
- **WHEN** a request without a valid session is sent to a preview endpoint
- **THEN** the response is 401 and no PDF is rendered

#### Scenario: Invalid draft is rejected
- **WHEN** a preview request has an invalid body (for example an item without a title, or a non-numeric price)
- **THEN** the response is a 400 error with a message and no PDF is rendered

#### Scenario: Preview matches the export for saved content
- **WHEN** a draft contains exactly the content of a saved document
- **THEN** the preview PDF has the same page count and the same page text as the exported PDF of that document

### Requirement: Preview totals use the server calculation
Subtotal, tax amount and total in the preview SHALL be computed on the server with the same calculation used for saved budgets and invoices, using the draft items, pricing mode, manual subtotal and the selected tax. The server SHALL NOT use totals supplied by the browser.

#### Scenario: Computed pricing
- **WHEN** a draft uses computed pricing with items priced by total price or by quantity and unit price
- **THEN** the preview subtotal is the sum of item totals, with tax applied at the selected tax rate

#### Scenario: Manual subtotal
- **WHEN** a draft uses manual subtotal pricing
- **THEN** the preview subtotal is the manual subtotal regardless of item prices

#### Scenario: No tax selected
- **WHEN** a draft has no tax
- **THEN** the preview shows the no-tax message and a total equal to the subtotal

#### Scenario: Browser-supplied totals are ignored
- **WHEN** a preview request includes subtotal, tax or total values that differ from the calculation
- **THEN** the PDF shows the server-calculated values

### Requirement: Preview reflects the unsaved form state
The preview SHALL render what the form currently contains, not what is stored. It SHALL show the number from the form's number field and the date from the form's date field (the current date for a new document without a chosen date), and SHALL update when items, client or worker details, tax, pricing mode, manual subtotal, number or date change in the form.

#### Scenario: New document with unsaved items
- **WHEN** a user adds items to a new, unsaved budget
- **THEN** the preview shows those items and the number currently in the number field

#### Scenario: Edited existing document
- **WHEN** a user edits an item of a saved budget without saving
- **THEN** the preview shows the edited item while the stored document is unchanged

#### Scenario: Number edited in the form
- **WHEN** a user changes the document number in the number field
- **THEN** the preview shows the new number

### Requirement: Item being typed is previewed
While the item editor is open, the preview SHALL include the item currently being typed as an additional row (or as the edited version of the item being edited) as soon as its title is not empty, without requiring the user to add or save it first. When the editor is cancelled or closed without adding, that item SHALL disappear from the preview.

#### Scenario: Typing a new item
- **WHEN** a user types a title and description in the new item editor without pressing Add
- **THEN** the preview shows that item after the update delay

#### Scenario: Editing an existing item
- **WHEN** a user edits an existing item in the item editor
- **THEN** the preview shows the in-progress values in place of that item's saved values

#### Scenario: Cancelling the item editor
- **WHEN** a user cancels the item editor
- **THEN** the preview no longer includes the in-progress item

#### Scenario: Empty title
- **WHEN** the item editor is open with an empty title
- **THEN** the preview does not include an item for it

### Requirement: Preview updates are debounced and never show stale content
The preview SHALL wait about 500 ms after the last change before requesting a new render, SHALL cancel any request still in flight when a newer one is made, and SHALL NOT replace the displayed render with the result of a request that is no longer the latest.

#### Scenario: Rapid typing
- **WHEN** a user types continuously for several seconds
- **THEN** at most one render request is sent after typing pauses for the delay, and earlier in-flight requests are cancelled

#### Scenario: Out-of-order responses
- **WHEN** an older request completes after a newer one has been made
- **THEN** its result is discarded and the displayed render corresponds to the latest form state

### Requirement: Previous render stays visible while updating
While a new render is being requested or loaded, the preview SHALL keep showing the previous render, visually dimmed, with a localized "Updating…" indicator, and SHALL NOT show a blank area between renders.

#### Scenario: Update in progress
- **WHEN** a new render is pending
- **THEN** the previous pages remain visible, dimmed, with an updating indicator

#### Scenario: Update completes
- **WHEN** the new render arrives
- **THEN** the pages are replaced without an intermediate empty state and the indicator disappears

#### Scenario: First render
- **WHEN** the preview is shown for the first time and no render exists yet
- **THEN** a loading placeholder is shown until the first pages are ready

### Requirement: Render failures do not block editing
If a preview request fails (network error, server error or invalid draft), the preview SHALL keep the last successful render, show a localized, non-blocking message that the preview could not be updated, and SHALL retry on the next form change. The form SHALL remain fully usable and saving SHALL be unaffected.

#### Scenario: Server error
- **WHEN** a preview request returns an error
- **THEN** the last successful render stays visible with an error message and the user can keep editing and saving

#### Scenario: Recovery
- **WHEN** a later preview request succeeds
- **THEN** the error message disappears and the new render is shown

#### Scenario: Incomplete draft
- **WHEN** the draft is not renderable yet (for example no client selected)
- **THEN** the preview shows a message asking for the missing data instead of an error

### Requirement: Pages are drawn without relying on the browser PDF viewer
The preview SHALL draw every page of the PDF onto canvases using pdf.js, so that all pages are visible on desktop, iPad, iPhone and Android browsers, and SHALL NOT rely on an iframe, embed or object PDF viewer. The preview header SHALL show the number of pages of the current render as a localized chip (for example "2 pages").

#### Scenario: Multi-page document on a tablet or phone
- **WHEN** the preview is shown on a device whose browser cannot display PDFs inline
- **THEN** all pages are still visible, one below another

#### Scenario: Page count chip
- **WHEN** a render has two pages
- **THEN** the preview header shows a chip with the count of two pages, in the user's language, with the correct singular form for one page

### Requirement: Responsive preview layout
On screens at least about 1280 px wide, the form and the preview SHALL be shown side by side, with the form on the left and the preview on the right staying in view while the form scrolls. On narrower screens the page SHALL show two tabs, "Edit" and "Preview", with the current page count in the Preview tab label; the form and the preview SHALL NOT be shown simultaneously. The same layout and behavior SHALL apply to budget and invoice forms, for both creating and editing.

#### Scenario: Wide screen
- **WHEN** a user opens a budget or invoice form on a screen of about 1280 px or wider
- **THEN** the form and the preview are shown side by side and the preview remains in view when the form is scrolled

#### Scenario: Narrow screen
- **WHEN** a user opens the form on a narrower screen
- **THEN** an Edit tab and a Preview tab are shown, the Edit tab is selected, and the Preview tab label includes the current page count

#### Scenario: Switching tabs keeps the draft
- **WHEN** a user switches between Edit and Preview on a narrow screen
- **THEN** no form data is lost and the preview is up to date with the draft when opened

#### Scenario: Both document types
- **WHEN** a user opens an invoice form (new or edit)
- **THEN** it has the same preview layout and behavior as the budget form

### Requirement: Phone display shows whole pages with zoom
On phone-sized screens the preview SHALL show each page fitted to the available screen width so that the number of pages and the page breaks are visible at a glance, and SHALL let the user pinch to zoom and pan to read details.

#### Scenario: Phone preview
- **WHEN** a user opens the Preview tab on a phone
- **THEN** each page is shown fitted to the screen width without horizontal scrolling

#### Scenario: Zooming
- **WHEN** a user pinches to zoom into a page
- **THEN** the page enlarges and can be panned to read small text

### Requirement: Preview does not affect form state or saving
Showing or updating the preview SHALL NOT mark the form as modified, SHALL NOT change the draft, and SHALL NOT change what is saved. Saving a document SHALL behave exactly as before.

#### Scenario: Opening the preview on an untouched form
- **WHEN** a user opens a form and the preview renders without any edit
- **THEN** the form is not considered changed and no unsaved-changes warning appears on leaving

#### Scenario: Saving
- **WHEN** a user saves the document
- **THEN** the stored document is the same as it would have been without the preview

### Requirement: Localized preview interface
All text introduced by the preview (tab labels, page count chip, updating indicator, error and missing-data messages) SHALL be available in Spanish, Catalan and English and follow the selected interface language. The PDF content itself SHALL follow the same locale rules as the PDF export.

#### Scenario: Language switch
- **WHEN** the interface language is Catalan
- **THEN** the tab labels, page chip, updating indicator and messages appear in Catalan

#### Scenario: PDF locale parity
- **WHEN** the preview is rendered while the interface locale is English
- **THEN** the PDF labels in the preview are the same as those the export would produce for that locale
