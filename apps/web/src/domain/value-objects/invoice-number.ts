export function formatAutomaticInvoiceNumber(sequence: number, year: number): string {
  return `${year}${sequence}`;
}
