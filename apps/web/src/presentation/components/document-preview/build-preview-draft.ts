import { toDocumentPartySnapshotPayload } from "@/presentation/components/commercial-documents/document-party-snapshot";
import type { DocumentPartySnapshotFormData } from "@/presentation/components/commercial-documents/document-party-snapshot";
import { dateInputToUtcIso, isValidDateInput } from "@/presentation/utils/date-input";

export interface PreviewItemInput {
  id?: string;
  title: string;
  description?: string | null;
  quantity?: number | null;
  unitPrice?: number | null;
  totalPrice?: number | null;
}

export interface PreviewDraftInput {
  number: string;
  clientSnapshot: DocumentPartySnapshotFormData;
  workerSnapshot: DocumentPartySnapshotFormData;
  taxId: string;
  pricingMode: "computed" | "manual-subtotal";
  manualSubtotalAmount: string;
  items: PreviewItemInput[];
  /** Item currently being typed in the item form, not yet added. */
  typingItem: PreviewItemInput | null;
  /** Id of the existing item that `typingItem` is editing, if any. */
  editingItemId: string | null;
  dateField: "deliveredAt" | "issuedAt";
  dateValue: string;
}

function isPartyComplete(party: DocumentPartySnapshotFormData): boolean {
  const addressComplete = (address: DocumentPartySnapshotFormData["workAddress"]) =>
    Boolean(address.street.trim() && address.city.trim() && address.postalCode.trim());
  return Boolean(party.name.trim() && party.taxId.trim() && addressComplete(party.workAddress) && addressComplete(party.billingAddress));
}

function toDraftItem(item: PreviewItemInput) {
  return {
    title: item.title,
    description: item.description ?? null,
    quantity: item.quantity ?? null,
    unitPrice: item.unitPrice ?? null,
    totalPrice: item.totalPrice ?? null
  };
}

/** Items of the document as the PDF will show them, including the item being typed. */
export function withTypingItem(items: PreviewItemInput[], typingItem: PreviewItemInput | null, editingItemId: string | null) {
  if (!typingItem || !typingItem.title.trim()) {
    return items;
  }
  if (editingItemId && items.some(item => item.id === editingItemId)) {
    return items.map(item => (item.id === editingItemId ? { ...typingItem, id: item.id } : item));
  }
  return [...items, typingItem];
}

/**
 * Body for the preview endpoints, or `null` while the client or worker are not filled in yet. No totals
 * are included: the server calculates them.
 */
export function buildPreviewDraft(input: PreviewDraftInput): Record<string, unknown> | null {
  if (!isPartyComplete(input.clientSnapshot) || !isPartyComplete(input.workerSnapshot)) {
    return null;
  }

  const items = withTypingItem(input.items, input.typingItem, input.editingItemId)
    .filter(item => item.title.trim())
    .map(toDraftItem);

  const manualSubtotal = input.manualSubtotalAmount.trim() ? Number(input.manualSubtotalAmount) : null;

  return {
    number: input.number,
    clientSnapshot: toDocumentPartySnapshotPayload(input.clientSnapshot),
    workerSnapshot: toDocumentPartySnapshotPayload(input.workerSnapshot),
    taxId: input.taxId || null,
    pricingMode: input.pricingMode,
    manualSubtotalAmount: input.pricingMode === "manual-subtotal" && manualSubtotal !== null && Number.isFinite(manualSubtotal) ? manualSubtotal : null,
    [input.dateField]: isValidDateInput(input.dateValue) ? dateInputToUtcIso(input.dateValue) : undefined,
    items
  };
}
