## 1. Update document-number form controls

- [x] 1.1 Adjust budget and invoice identifier-field layout in create and edit modes so the input uses available horizontal space without restricting supported custom identifiers.
- [x] 1.2 Shorten the reset action copy in English, Spanish, and Catalan; keep the create-only reset button and automatic suggestion on one line while preserving reset-to-automatic behavior.
- [x] 1.3 Add unit tests for the shared reset state, label, and responsive control classes used by both forms.

## 2. Verify responsive behavior

- [x] 2.1 Verify responsive layout rules through the shared breakpoint classes and unit test: controls stack below `lg`, align side-by-side at `lg`, and the reset label stays on one line. Browser-rendered viewport verification is unavailable in this environment.
- [x] 2.2 Run the web test suite and TypeScript check (`pnpm test` and `pnpm check`).
