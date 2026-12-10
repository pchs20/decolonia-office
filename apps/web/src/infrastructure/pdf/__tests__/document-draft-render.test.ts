jest.setTimeout(30000);
import { createDocumentPdfRenderer } from "@/infrastructure/pdf/document-pdf-renderer";
import { createDocumentPreviewUseCases } from "@/application/use-cases/document-preview/document-preview-use-cases";
import { calculateDocumentTotals } from "@/domain/value-objects/document-totals";
import { Budget } from "@/domain/entities/budget";
import { Invoice } from "@/domain/entities/invoice";
import { JobItem } from "@/domain/value-objects/job-item";
import { buildItems, extractPages } from "@/infrastructure/pdf/__tests__/helpers/pdf-test-utils";

const address = { street: "Calle Mayor 12", city: "Girona", postalCode: "17001" };
const clientSnapshot = { name: "Cliente Largo SA", taxId: "B1", phone: null, email: null, workAddress: address, billingAddress: address };
const workerSnapshot = { name: "Mi Empresa SL", taxId: "B2", phone: "600", email: null, bankAccount: "ES00 0000", workAddress: address, billingAddress: address };
const tax = { id: "tax-1", name: "IVA", rate: 21, behavior: "added" as const, isActive: true, createdAt: new Date(), updatedAt: new Date() };

function savedItems(count: number): JobItem[] {
  return buildItems({ count, descriptionRepeat: 2 }).map(item => ({
    id: item.id,
    commercialDocumentId: "doc",
    position: item.position,
    title: item.title,
    description: item.description,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    totalPrice: null
  }));
}

function savedFields(items: JobItem[]) {
  const totals = calculateDocumentTotals({ pricingMode: "computed", manualSubtotalAmount: null, items, taxRate: tax.rate });
  return {
    id: "doc",
    number: "P-2026-050",
    identifierSource: "automatic" as const,
    clientId: "c",
    clientSnapshot,
    workerId: "w",
    workerSnapshot,
    notes: null,
    taxSnapshot: { name: tax.name, rate: tax.rate, behavior: tax.behavior },
    pricingMode: "computed" as const,
    manualSubtotalAmount: null,
    ...totals,
    createdAt: new Date("2026-02-01T10:00:00Z"),
    updatedAt: new Date("2026-02-01T10:00:00Z")
  };
}

function setup(items: JobItem[]) {
  const budget: Budget = { ...savedFields(items), deliveredAt: new Date("2026-02-10T00:00:00Z") };
  const invoice: Invoice = { ...savedFields(items), issuedAt: new Date("2026-02-10T00:00:00Z"), sourceBudgetId: null };
  const renderer = createDocumentPdfRenderer({
    budgetRepository: { getById: async () => budget },
    invoiceRepository: { getById: async () => invoice },
    jobItemRepository: { findByDocumentId: async () => items }
  });
  const previews = createDocumentPreviewUseCases({ taxRepository: { getById: async () => tax }, pdfRenderer: renderer });
  const draft = {
    number: budget.number,
    clientSnapshot,
    workerSnapshot,
    taxId: tax.id,
    pricingMode: "computed" as const,
    manualSubtotalAmount: null,
    items: items.map(item => ({
      title: item.title,
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.totalPrice
    }))
  };
  return { renderer, previews, draft };
}

describe("draft preview matches the exported PDF", () => {
  it.each([3, 14])("renders the same pages as the saved budget export with %s items", async count => {
    const { renderer, previews, draft } = setup(savedItems(count));

    const exported = extractPages(await renderer.renderBudgetPdf("doc", "es"));
    const preview = extractPages(await previews.previewBudgetPdf({ ...draft, deliveredAt: new Date("2026-02-10T00:00:00Z") }, "es"));

    expect(preview).toEqual(exported);
    if (count === 14) expect(preview.length).toBeGreaterThan(1);
  });

  it("renders the same pages as the saved invoice export", async () => {
    const { renderer, previews, draft } = setup(savedItems(14));

    const exported = extractPages(await renderer.renderInvoicePdf("doc", "ca"));
    const preview = extractPages(await previews.previewInvoicePdf({ ...draft, issuedAt: new Date("2026-02-10T00:00:00Z") }, "ca"));

    expect(preview).toEqual(exported);
  });
});
