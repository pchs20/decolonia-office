import { buildPreviewDraft, PreviewDraftInput, withTypingItem } from "@/presentation/components/document-preview/build-preview-draft";
import { emptyDocumentPartySnapshot } from "@/presentation/components/commercial-documents/document-party-snapshot";

const address = { street: "Calle Mayor 1", city: "Girona", postalCode: "17001" };
const party = { ...emptyDocumentPartySnapshot(), name: "Cliente", taxId: "A1", workAddress: address, billingAddress: address };

function input(overrides: Partial<PreviewDraftInput> = {}): PreviewDraftInput {
  return {
    number: "7",
    clientSnapshot: party,
    workerSnapshot: { ...party, name: "Worker", taxId: "B2" },
    taxId: "tax-1",
    pricingMode: "computed",
    manualSubtotalAmount: "",
    items: [{ id: "a", title: "Uno", quantity: 1, unitPrice: 10 }],
    typingItem: null,
    editingItemId: null,
    dateField: "deliveredAt",
    dateValue: "2026-03-04",
    ...overrides
  };
}

describe("buildPreviewDraft", () => {
  it("builds the endpoint body from the form state without totals", () => {
    const draft = buildPreviewDraft(input())!;

    expect(draft).toMatchObject({
      number: "7",
      taxId: "tax-1",
      pricingMode: "computed",
      manualSubtotalAmount: null,
      deliveredAt: "2026-03-04T00:00:00.000Z",
      items: [{ title: "Uno", description: null, quantity: 1, unitPrice: 10, totalPrice: null }]
    });
    expect(draft).not.toHaveProperty("subtotalAmount");
    expect(draft).not.toHaveProperty("totalAmount");
  });

  it("returns null until client and worker are complete", () => {
    expect(buildPreviewDraft(input({ clientSnapshot: emptyDocumentPartySnapshot() }))).toBeNull();
    expect(buildPreviewDraft(input({ workerSnapshot: { ...party, billingAddress: { ...address, city: " " } } }))).toBeNull();
  });

  it("sends the manual subtotal only in manual-subtotal mode", () => {
    expect(buildPreviewDraft(input({ pricingMode: "manual-subtotal", manualSubtotalAmount: "250.5" }))!.manualSubtotalAmount).toBe(250.5);
    expect(buildPreviewDraft(input({ pricingMode: "computed", manualSubtotalAmount: "250.5" }))!.manualSubtotalAmount).toBeNull();
  });

  it("uses the invoice date field and omits an invalid date", () => {
    const draft = buildPreviewDraft(input({ dateField: "issuedAt", dateValue: "" }))!;

    expect(draft).toHaveProperty("issuedAt", undefined);
    expect(draft).not.toHaveProperty("deliveredAt");
  });

  it("includes the item being typed once it has a title", () => {
    const draft = buildPreviewDraft(input({ typingItem: { title: "Nuevo", description: "texto" } }))!;

    expect((draft.items as { title: string }[]).map(item => item.title)).toEqual(["Uno", "Nuevo"]);
  });
});

describe("withTypingItem", () => {
  const items = [{ id: "a", title: "Uno" }, { id: "b", title: "Dos" }];

  it("ignores an item without a title", () => {
    expect(withTypingItem(items, { title: "  " }, null)).toBe(items);
    expect(withTypingItem(items, null, null)).toBe(items);
  });

  it("replaces the item being edited instead of adding a copy", () => {
    const result = withTypingItem(items, { title: "Dos editado" }, "b");

    expect(result.map(item => item.title)).toEqual(["Uno", "Dos editado"]);
  });
});
