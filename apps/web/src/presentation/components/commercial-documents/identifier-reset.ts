export const documentIdentifierRowClassName = "flex flex-col items-start gap-2 lg:flex-row lg:items-end";
export const documentIdentifierInputClassName = "w-full min-w-0 flex-1";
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
