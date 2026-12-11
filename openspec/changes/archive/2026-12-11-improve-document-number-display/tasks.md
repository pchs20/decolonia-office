## 1. Update document-number form controls

- [x] 1.1 Match budget and invoice number inputs to the delivery-date input width and keep the reset action beside the input in create forms.
- [x] 1.2 Shorten the reset action copy in English, Spanish, and Catalan; keep the create-only reset button and automatic suggestion on one line while preserving reset-to-automatic behavior.
- [x] 1.3 Add unit tests for the shared reset state, label, and responsive control classes used by both forms.

## 2. Verify responsive behavior

- [x] 2.1 Verify the shared delivery-date-style layout classes and one-line reset label through unit tests. Browser-rendered viewport verification is unavailable in this environment.
- [x] 2.2 Run the web test suite and TypeScript check (`pnpm test` and `pnpm check`).
