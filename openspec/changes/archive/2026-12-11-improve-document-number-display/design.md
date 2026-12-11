## Context

The budget and invoice forms place the identifier input beside a create-only reset button. The button currently contains a long localized label plus the automatic suggestion, and its text wraps. That consumes horizontal space and makes the input look cramped in the creation view. In edit mode the reset action is absent, but the identifier field should retain a consistent, generous layout.

The custom identifier remains free text up to 255 characters. The UI change must not change its validation, persistence, duplicate-warning, or automatic-sequence behavior. The currently accepted ADRs are not superseded; ADR-0005 confirms identifiers are user-facing references rather than document identity. No architectural decision needs to change.

## Architecture Diagrams

Not needed: this is a presentation-only adjustment within the existing budget and invoice forms, with no change to system boundaries or data flow.

## Goals / Non-Goals

**Goals:**

- Make the identifier field more comfortable to read and edit in create and edit forms.
- Keep the create-only reset action compact and on one line, including its automatic suggestion when available.
- Use concise, natural localized action text in Spanish, Catalan, and English.
- Preserve support for existing custom identifiers, including long values.

**Non-Goals:**

- Change identifier generation, validation, duplicate handling, persistence, or PDF/list display.
- Add a maximum width that restricts the supported 255-character identifier.
- Change when the reset action is available.

## Decisions

1. **Keep the identifier input flexible instead of assigning it a narrow fixed width.** The input already grows to available space. Reducing the reset control's footprint lets it grow further during creation; in edit mode, where the reset control is absent, it can use the available form width. A fixed `w-24`/`w-32` style was considered but rejected because it would needlessly constrain the visible portion of long custom identifiers.

2. **Shorten and prevent wrapping in the reset control.** Use concise localized wording (Spanish `Restablecer`, Catalan `Restablir`, English `Reset`) followed inline by the automatic identifier when one exists. Keep the action on one line and prevent it from shrinking into a wrapped label. If the available viewport is too narrow for both controls, preserve responsiveness by allowing the form row to reflow rather than clipping the identifier input.

3. **Apply the same presentation to both document forms.** Budget and invoice creation and editing forms have matching identifier controls, so keep their behavior and proportions aligned. The reset action remains create-only.

Alternatives considered: a fixed-width number input would make the creation row visually balanced but reduce the visible area for custom values; moving the automatic suggestion to helper text would remove the dynamic text from the button but changes the current interaction more than necessary.

## Risks / Trade-offs

- [Risk] A one-line reset control could compete with the input at narrow widths → Keep the input shrinkable and allow the surrounding layout to reflow at small breakpoints; verify both forms at desktop and narrow viewport widths.
- [Risk] Shorter button text may be less explicit without the number suffix → Keep the automatic suggestion inline when present; activating the control continues to restore automatic mode.
- [Risk] Localization wording may be unnatural if translated literally → Use concise native equivalents per locale rather than requiring identical English structure.

## Migration Plan

No data, API, or dependency migration is required. Rollback consists of reverting the form styling and localized copy; stored identifiers and automatic sequences are unaffected.

## Open Questions

None. The layout and label direction is settled.
