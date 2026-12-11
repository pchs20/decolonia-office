export const documentIdentifierRowClassName = "flex items-end gap-2";
export const documentIdentifierInputClassName = "w-48 shrink-0";
export const documentIdentifierResetButtonClassName = "w-fit shrink-0 whitespace-nowrap px-3 py-2 border rounded text-sm";

export function getAutomaticIdentifierResetValues(automaticNumber: string) {
  return {
    number: automaticNumber,
    identifierSource: "automatic" as const
  };
}

export function formatIdentifierResetLabel(resetLabel: string, automaticNumber: string): string {
  return automaticNumber ? `${resetLabel} (${automaticNumber})` : resetLabel;
}
