import { PricingMode } from "@/domain/value-objects/pricing-mode";

export interface PricedItem {
  quantity: number | null;
  unitPrice: number | null;
  totalPrice: number | null;
}

export interface DocumentTotalsInput {
  pricingMode: PricingMode;
  manualSubtotalAmount: number | null;
  items: PricedItem[];
  /** Tax rate in percent, or null when the document has no tax. */
  taxRate: number | null;
}

export interface DocumentTotals {
  subtotalAmount: number;
  taxAmount: number;
  totalAmount: number;
}

/**
 * Subtotal, tax and total of a budget or invoice. Shared by saving a document and by the draft
 * preview so both always show the same amounts.
 */
export function calculateDocumentTotals({
  pricingMode,
  manualSubtotalAmount,
  items,
  taxRate
}: DocumentTotalsInput): DocumentTotals {
  let subtotal = 0;
  if (pricingMode === "manual-subtotal") {
    subtotal = manualSubtotalAmount ?? 0;
  } else {
    for (const item of items) {
      if (item.totalPrice !== null) {
        subtotal += item.totalPrice;
      } else if (item.quantity !== null && item.unitPrice !== null) {
        subtotal += item.quantity * item.unitPrice;
      }
    }
  }

  const taxAmount = taxRate !== null ? (subtotal * taxRate) / 100 : 0;
  return { subtotalAmount: subtotal, taxAmount, totalAmount: subtotal + taxAmount };
}
