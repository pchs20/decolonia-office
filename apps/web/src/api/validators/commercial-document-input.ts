import { ApiError } from "@/api/errors/api-errors";
import { ClientSnapshot } from "@/domain/value-objects/client-snapshot";
import { WorkerSnapshot } from "@/domain/value-objects/worker-snapshot";

// Request parsing shared by the budget and invoice collection and preview routes.

export function parsePricingMode(value: unknown): "computed" | "manual-subtotal" | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === "computed" || value === "manual-subtotal") {
    return value;
  }
  throw new ApiError(400, "pricingMode must be 'computed' or 'manual-subtotal'");
}

export function parseManualSubtotalAmount(value: unknown): number | null | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null || value === "") {
    return null;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new ApiError(400, "manualSubtotalAmount must be a valid number");
  }
  return parsed;
}

export function parseOptionalDate(value: unknown, fieldName: string): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    throw new ApiError(400, `${fieldName} must be a valid date`);
  }
  return date;
}

export function parseRequiredDate(value: unknown, fieldName: string): Date {
  const date = parseOptionalDate(value, fieldName);
  if (!date) {
    throw new ApiError(400, `${fieldName} is required`);
  }
  return date;
}

function parseSnapshotAddress(value: unknown, fieldName: string) {
  if (!value || typeof value !== "object") {
    throw new ApiError(400, `${fieldName} is required`);
  }

  const raw = value as Record<string, unknown>;
  const street = typeof raw.street === "string" ? raw.street.trim() : "";
  const city = typeof raw.city === "string" ? raw.city.trim() : "";
  const postalCode = typeof raw.postalCode === "string" ? raw.postalCode.trim() : "";

  if (!street || !city || !postalCode) {
    throw new ApiError(400, `${fieldName} requires street, city, and postalCode`);
  }

  return { street, city, postalCode };
}

export function parseClientSnapshot(value: unknown): ClientSnapshot | null {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== "object") {
    throw new ApiError(400, "clientSnapshot must be an object");
  }

  const raw = value as Record<string, unknown>;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const taxId = typeof raw.taxId === "string" ? raw.taxId.trim() : "";

  if (!name || !taxId) {
    throw new ApiError(400, "clientSnapshot requires name and taxId");
  }

  return {
    name,
    taxId,
    phone: typeof raw.phone === "string" && raw.phone.trim() ? raw.phone.trim() : null,
    email: typeof raw.email === "string" && raw.email.trim() ? raw.email.trim() : null,
    workAddress: parseSnapshotAddress(raw.workAddress, "clientSnapshot.workAddress"),
    billingAddress: parseSnapshotAddress(raw.billingAddress, "clientSnapshot.billingAddress")
  };
}

export function parseWorkerSnapshot(value: unknown): WorkerSnapshot | null {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== "object") {
    throw new ApiError(400, "workerSnapshot must be an object");
  }

  const raw = value as Record<string, unknown>;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const taxId = typeof raw.taxId === "string" ? raw.taxId.trim() : "";

  if (!name || !taxId) {
    throw new ApiError(400, "workerSnapshot requires name and taxId");
  }

  return {
    name,
    taxId,
    phone: typeof raw.phone === "string" && raw.phone.trim() ? raw.phone.trim() : null,
    email: typeof raw.email === "string" && raw.email.trim() ? raw.email.trim() : null,
    bankAccount: typeof raw.bankAccount === "string" && raw.bankAccount.trim() ? raw.bankAccount.trim() : null,
    workAddress: parseSnapshotAddress(raw.workAddress, "workerSnapshot.workAddress"),
    billingAddress: parseSnapshotAddress(raw.billingAddress, "workerSnapshot.billingAddress")
  };
}

export interface JobItemDraftInput {
  title: string;
  description: string | null;
  quantity: number | null;
  unitPrice: number | null;
  totalPrice: number | null;
}

function parseOptionalNumber(value: unknown, fieldName: string): number | null {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new ApiError(400, `${fieldName} must be a valid number or null`);
  }
  return parsed;
}

/** Same rules as adding an item to a saved document, applied to one entry of a draft. */
export function parseJobItemDraft(value: unknown, index: number): JobItemDraftInput {
  if (!value || typeof value !== "object") {
    throw new ApiError(400, `items[${index}] must be an object`);
  }
  const raw = value as Record<string, unknown>;
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (!title) {
    throw new ApiError(400, `items[${index}].title is required`);
  }

  return {
    title,
    description: typeof raw.description === "string" && raw.description.trim() ? raw.description : null,
    quantity: parseOptionalNumber(raw.quantity, `items[${index}].quantity`),
    unitPrice: parseOptionalNumber(raw.unitPrice, `items[${index}].unitPrice`),
    totalPrice: parseOptionalNumber(raw.totalPrice, `items[${index}].totalPrice`)
  };
}

export function parseJobItemDrafts(value: unknown): JobItemDraftInput[] {
  if (value === undefined || value === null) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new ApiError(400, "items must be an array");
  }
  return value.map(parseJobItemDraft);
}
