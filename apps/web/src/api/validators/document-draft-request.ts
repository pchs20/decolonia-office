import { NextRequest } from "next/server";
import { ApiError } from "@/api/errors/api-errors";
import {
  parseClientSnapshot,
  parseJobItemDrafts,
  parseManualSubtotalAmount,
  parseOptionalDate,
  parsePricingMode,
  parseWorkerSnapshot
} from "@/api/validators/commercial-document-input";
import { DocumentDraft } from "@/application/use-cases/document-preview/document-preview-use-cases";

/** Drafts are plain text and numbers; anything larger than this is not a real document. */
export const MAX_DRAFT_BODY_CHARACTERS = 500_000;

export async function readDraftPayload(request: NextRequest): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > MAX_DRAFT_BODY_CHARACTERS) {
    throw new ApiError(413, "Draft is too large");
  }

  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new ApiError(400, "Request body must be valid JSON");
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new ApiError(400, "Request body must be a JSON object");
  }
  return payload as Record<string, unknown>;
}

/** Fields shared by budget and invoice drafts. Totals sent by the browser are never read. */
export function parseDocumentDraft(payload: Record<string, unknown>): DocumentDraft {
  const clientSnapshot = parseClientSnapshot(payload.clientSnapshot);
  if (!clientSnapshot) {
    throw new ApiError(400, "clientSnapshot is required");
  }
  const workerSnapshot = parseWorkerSnapshot(payload.workerSnapshot);
  if (!workerSnapshot) {
    throw new ApiError(400, "workerSnapshot is required");
  }

  return {
    number: typeof payload.number === "string" ? payload.number.trim() : "",
    clientSnapshot,
    workerSnapshot,
    taxId: typeof payload.taxId === "string" && payload.taxId.trim() ? payload.taxId.trim() : null,
    pricingMode: parsePricingMode(payload.pricingMode) ?? "computed",
    manualSubtotalAmount: parseManualSubtotalAmount(payload.manualSubtotalAmount) ?? null,
    items: parseJobItemDrafts(payload.items)
  };
}

/** Business date of the draft; a new document without a chosen date uses today. */
export function parseDraftDate(payload: Record<string, unknown>, fieldName: "deliveredAt" | "issuedAt"): Date {
  return parseOptionalDate(payload[fieldName], fieldName) ?? new Date();
}
