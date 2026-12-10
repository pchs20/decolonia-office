import { NextRequest } from "next/server";
import { POST as previewBudget } from "../../app/api/budgets/preview-pdf/route";
import { POST as previewInvoice } from "../../app/api/invoices/preview-pdf/route";
import { documentPreviewUseCases } from "@/api/composition/document-preview";
import { MAX_DRAFT_BODY_CHARACTERS } from "@/api/validators/document-draft-request";

jest.mock("@/api/composition/document-preview", () => ({
  documentPreviewUseCases: {
    previewBudgetPdf: jest.fn(),
    previewInvoicePdf: jest.fn()
  }
}));

const address = { street: "Calle Mayor 1", city: "Girona", postalCode: "17001" };
const validDraft = {
  number: "P-1",
  clientSnapshot: { name: "Cliente", taxId: "A1", workAddress: address, billingAddress: address },
  workerSnapshot: { name: "Worker", taxId: "B2", bankAccount: "ES00", workAddress: address, billingAddress: address },
  taxId: "tax-1",
  pricingMode: "computed",
  items: [{ title: "Partida", description: "Texto", quantity: "2", unitPrice: 10, totalPrice: null }]
};

function post(path: string, body: unknown, cookie?: string) {
  return new NextRequest(`http://localhost:3000${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(cookie ? { cookie } : {}) },
    body: typeof body === "string" ? body : JSON.stringify(body)
  });
}

const budgetUseCase = documentPreviewUseCases.previewBudgetPdf as jest.Mock;
const invoiceUseCase = documentPreviewUseCases.previewInvoicePdf as jest.Mock;

beforeEach(() => {
  jest.resetAllMocks();
  budgetUseCase.mockResolvedValue(new Uint8Array([37, 80, 68, 70]));
  invoiceUseCase.mockResolvedValue(new Uint8Array([37, 80, 68, 70]));
});

describe.each([
  ["budget", previewBudget, budgetUseCase, "/api/budgets/preview-pdf", "deliveredAt"],
  ["invoice", previewInvoice, invoiceUseCase, "/api/invoices/preview-pdf", "issuedAt"]
] as const)("%s preview route", (_kind, handler, useCase, path, dateField) => {
  it("returns a non-cached PDF for a valid draft", async () => {
    const response = await handler(post(path, { ...validDraft, [dateField]: "2026-03-04" }, "locale=ca"));

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const [draft, locale] = useCase.mock.calls[0];
    expect(draft).toMatchObject({
      number: "P-1",
      taxId: "tax-1",
      pricingMode: "computed",
      items: [{ title: "Partida", description: "Texto", quantity: 2, unitPrice: 10, totalPrice: null }]
    });
    expect(draft[dateField]).toEqual(new Date("2026-03-04"));
    expect(locale).toBe("ca");
  });

  it("defaults the date to today when the draft has none", async () => {
    await handler(post(path, validDraft));

    expect(useCase.mock.calls[0][0][dateField]).toBeInstanceOf(Date);
  });

  it("ignores totals sent by the browser", async () => {
    await handler(post(path, { ...validDraft, subtotalAmount: 1, taxAmount: 2, totalAmount: 3 }));

    const [draft] = useCase.mock.calls[0];
    expect(draft).not.toHaveProperty("subtotalAmount");
    expect(draft).not.toHaveProperty("taxAmount");
    expect(draft).not.toHaveProperty("totalAmount");
  });

  it.each([
    ["an item without a title", { ...validDraft, items: [{ title: "  " }] }],
    ["a non-numeric price", { ...validDraft, items: [{ title: "x", unitPrice: "abc" }] }],
    ["items that are not an array", { ...validDraft, items: "nope" }],
    ["a missing client", { ...validDraft, clientSnapshot: undefined }],
    ["a missing worker", { ...validDraft, workerSnapshot: undefined }],
    ["an invalid pricing mode", { ...validDraft, pricingMode: "weird" }]
  ])("rejects %s with 400 and renders nothing", async (_name, body) => {
    const response = await handler(post(path, body));

    expect(response.status).toBe(400);
    expect((await response.json()).message).toEqual(expect.any(String));
    expect(useCase).not.toHaveBeenCalled();
  });

  it("rejects a body that is not JSON", async () => {
    const response = await handler(post(path, "{not json"));

    expect(response.status).toBe(400);
    expect(useCase).not.toHaveBeenCalled();
  });

  it("rejects an oversized draft with 413", async () => {
    const response = await handler(post(path, JSON.stringify({ filler: "x".repeat(MAX_DRAFT_BODY_CHARACTERS + 1) })));

    expect(response.status).toBe(413);
    expect(useCase).not.toHaveBeenCalled();
  });
});
