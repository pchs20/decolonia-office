import {
  BudgetDraft,
  InvoiceDraft,
  createDocumentPreviewUseCases
} from "@/application/use-cases/document-preview/document-preview-use-cases";
import { Budget } from "@/domain/entities/budget";
import { Invoice } from "@/domain/entities/invoice";
import { JobItem } from "@/domain/value-objects/job-item";

const address = { street: "Calle Mayor 1", city: "Girona", postalCode: "17001" };
const baseDraft = {
  number: "P-7",
  clientSnapshot: { name: "Cliente", taxId: "A1", phone: null, email: null, workAddress: address, billingAddress: address },
  workerSnapshot: { name: "Worker", taxId: "B2", phone: null, email: null, bankAccount: "ES00", workAddress: address, billingAddress: address },
  taxId: null as string | null,
  pricingMode: "computed" as const,
  manualSubtotalAmount: null as number | null,
  items: [
    { title: "Uno", description: "desc", quantity: 2, unitPrice: 50, totalPrice: null },
    { title: "Dos", description: null, quantity: null, unitPrice: null, totalPrice: 100 }
  ]
};

function setup() {
  const taxRepository = {
    getById: jest.fn().mockResolvedValue({
      id: "tax-1",
      name: "IVA",
      rate: 21,
      behavior: "added",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    })
  };
  const pdfRenderer = {
    renderBudgetDraftPdf: jest.fn().mockResolvedValue(new Uint8Array([1])),
    renderInvoiceDraftPdf: jest.fn().mockResolvedValue(new Uint8Array([2]))
  };
  return { taxRepository, pdfRenderer, useCases: createDocumentPreviewUseCases({ taxRepository, pdfRenderer }) };
}

describe("document preview use cases", () => {
  it("renders a budget with totals calculated on the server and the selected tax", async () => {
    const { useCases, pdfRenderer, taxRepository } = setup();
    const draft: BudgetDraft = { ...baseDraft, taxId: "tax-1", deliveredAt: new Date("2026-05-01T00:00:00Z") };

    const result = await useCases.previewBudgetPdf(draft, "ca");

    expect(result).toEqual(new Uint8Array([1]));
    expect(taxRepository.getById).toHaveBeenCalledWith("tax-1");
    const [budget, items, locale] = pdfRenderer.renderBudgetDraftPdf.mock.calls[0] as [Budget, JobItem[], string];
    expect(locale).toBe("ca");
    expect(budget).toMatchObject({
      number: "P-7",
      subtotalAmount: 200,
      taxAmount: 42,
      totalAmount: 242,
      taxSnapshot: { name: "IVA", rate: 21 },
      deliveredAt: new Date("2026-05-01T00:00:00Z")
    });
    expect(items.map(item => item.position)).toEqual([1, 2]);
    expect(items.map(item => item.title)).toEqual(["Uno", "Dos"]);
  });

  it("uses the manual subtotal in manual-subtotal mode", async () => {
    const { useCases, pdfRenderer } = setup();

    await useCases.previewBudgetPdf({
      ...baseDraft,
      pricingMode: "manual-subtotal",
      manualSubtotalAmount: 500,
      deliveredAt: new Date()
    });

    const [budget] = pdfRenderer.renderBudgetDraftPdf.mock.calls[0] as [Budget];
    expect(budget.subtotalAmount).toBe(500);
    expect(budget.totalAmount).toBe(500);
    expect(budget.taxSnapshot).toBeNull();
  });

  it("renders an invoice draft without looking up a tax when none is selected", async () => {
    const { useCases, pdfRenderer, taxRepository } = setup();
    const draft: InvoiceDraft = { ...baseDraft, issuedAt: new Date("2026-06-02T00:00:00Z") };

    const result = await useCases.previewInvoicePdf(draft);

    expect(result).toEqual(new Uint8Array([2]));
    expect(taxRepository.getById).not.toHaveBeenCalled();
    const [invoice] = pdfRenderer.renderInvoiceDraftPdf.mock.calls[0] as [Invoice];
    expect(invoice).toMatchObject({ number: "P-7", subtotalAmount: 200, totalAmount: 200, issuedAt: new Date("2026-06-02T00:00:00Z") });
  });

  it("propagates a missing tax instead of rendering", async () => {
    const { useCases, taxRepository, pdfRenderer } = setup();
    taxRepository.getById.mockRejectedValueOnce(new Error("Tax not found"));

    await expect(useCases.previewBudgetPdf({ ...baseDraft, taxId: "missing", deliveredAt: new Date() })).rejects.toThrow("Tax not found");
    expect(pdfRenderer.renderBudgetDraftPdf).not.toHaveBeenCalled();
  });
});
