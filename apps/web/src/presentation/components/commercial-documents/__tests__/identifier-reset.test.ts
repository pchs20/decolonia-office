import {
  documentIdentifierInputClassName,
  documentIdentifierResetButtonClassName,
  documentIdentifierRowClassName,
  formatIdentifierResetLabel,
  getAutomaticIdentifierResetValues
} from "@/presentation/components/commercial-documents/identifier-reset";

describe("identifier reset presentation", () => {
  test("shows the automatic number inline with the concise reset label", () => {
    expect(formatIdentifierResetLabel("Restablecer", "2347")).toBe("Restablecer (2347)");
  });

  test("shows only the reset label when no automatic number is available", () => {
    expect(formatIdentifierResetLabel("Reset", "")).toBe("Reset");
  });

  test("restores the automatic number and source", () => {
    expect(getAutomaticIdentifierResetValues("2347")).toEqual({
      number: "2347",
      identifierSource: "automatic"
    });
  });

  test("uses a responsive row, flexible input, and one-line reset control", () => {
    expect(documentIdentifierRowClassName).toContain("lg:flex-row");
    expect(documentIdentifierInputClassName).toContain("min-w-0");
    expect(documentIdentifierResetButtonClassName).toContain("whitespace-nowrap");
  });
});
