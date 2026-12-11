import { formatAutomaticInvoiceNumber } from "@/domain/value-objects/invoice-number";

describe("formatAutomaticInvoiceNumber", () => {
  it("places the year before the sequence without a separator", () => {
    expect(formatAutomaticInvoiceNumber(30, 2026)).toBe("202630");
  });

  it("does not pad the sequence with zeroes", () => {
    expect(formatAutomaticInvoiceNumber(1, 2026)).toBe("20261");
  });
});
