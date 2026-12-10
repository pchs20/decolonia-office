import { calculateDocumentTotals } from "@/domain/value-objects/document-totals";

const item = (quantity: number | null, unitPrice: number | null, totalPrice: number | null) => ({
  quantity,
  unitPrice,
  totalPrice
});

describe("calculateDocumentTotals", () => {
  it("sums total prices and quantity times unit price in computed mode", () => {
    const totals = calculateDocumentTotals({
      pricingMode: "computed",
      manualSubtotalAmount: null,
      items: [item(null, null, 100), item(2, 50, null), item(3, null, null), item(null, 10, null)],
      taxRate: null
    });

    expect(totals).toEqual({ subtotalAmount: 200, taxAmount: 0, totalAmount: 200 });
  });

  it("prefers the item total price over quantity times unit price", () => {
    const totals = calculateDocumentTotals({
      pricingMode: "computed",
      manualSubtotalAmount: null,
      items: [item(2, 50, 90)],
      taxRate: null
    });

    expect(totals.subtotalAmount).toBe(90);
  });

  it("uses the manual subtotal and ignores item prices in manual-subtotal mode", () => {
    const totals = calculateDocumentTotals({
      pricingMode: "manual-subtotal",
      manualSubtotalAmount: 500,
      items: [item(1, 10, 10)],
      taxRate: 21
    });

    expect(totals).toEqual({ subtotalAmount: 500, taxAmount: 105, totalAmount: 605 });
  });

  it("treats a missing manual subtotal as zero", () => {
    const totals = calculateDocumentTotals({
      pricingMode: "manual-subtotal",
      manualSubtotalAmount: null,
      items: [],
      taxRate: null
    });

    expect(totals.subtotalAmount).toBe(0);
  });

  it("applies the tax rate to the subtotal", () => {
    const totals = calculateDocumentTotals({
      pricingMode: "computed",
      manualSubtotalAmount: null,
      items: [item(null, null, 1000)],
      taxRate: 21
    });

    expect(totals).toEqual({ subtotalAmount: 1000, taxAmount: 210, totalAmount: 1210 });
  });

  it("adds no tax when there is no tax rate", () => {
    const totals = calculateDocumentTotals({
      pricingMode: "computed",
      manualSubtotalAmount: null,
      items: [item(null, null, 80)],
      taxRate: null
    });

    expect(totals.taxAmount).toBe(0);
    expect(totals.totalAmount).toBe(80);
  });
});
