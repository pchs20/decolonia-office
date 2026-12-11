## 1. Update automatic invoice numbering

- [x] 1.1 Format newly created invoices and the automatic creation-form suggestion as `<year><sequence>` while leaving custom identifiers unchanged.
- [x] 1.2 Format newly duplicated invoices as `<year><sequence>` while preserving existing sequence allocation and identifier-source behavior.

## 2. Add regression coverage

- [x] 2.1 Update invoice-creation tests to assert the new stored format and verify custom identifiers remain unchanged.
- [x] 2.2 Update invoice-duplication tests to assert the new format and unchanged sequence behavior.
- [x] 2.3 Add unit coverage for the shared formatter used by the form, creation, and duplication paths.
- [x] 2.4 Verify existing invoice identifiers remain unchanged and continue to be searchable and displayable.

## 3. Validate the implementation

- [x] 3.1 Run the relevant tests, `pnpm check`, and `pnpm build`.
