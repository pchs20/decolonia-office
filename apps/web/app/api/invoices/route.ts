import { NextRequest, NextResponse } from "next/server";
import { ApiError, getErrorResponse } from "@/api/errors/api-errors";
import { mapInvoiceToResponse } from "@/api/mappers/invoice-mapper";
import { commercialDocumentsUseCases } from "@/api/composition/commercial-documents";
import {
  parsePricingMode,
  parseManualSubtotalAmount,
  parseRequiredDate,
  parseClientSnapshot,
  parseWorkerSnapshot
} from "@/api/validators/commercial-document-input";

const { createInvoice, listInvoices } = commercialDocumentsUseCases;

/**
 * GET /api/invoices
 * List all invoices with optional filtering and pagination
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const page = Number(searchParams.get("page") ?? "1");
    const limit = Number(searchParams.get("limit") ?? "20");
    const clientId = searchParams.get("clientId") ?? undefined;
    const yearParam = searchParams.get("year");
    const year = yearParam ? Number(yearParam) : undefined;
    const search = searchParams.get("search") ?? undefined;

    const result = await listInvoices(page, limit, clientId, year, search);

    return NextResponse.json(
      {
        invoices: result.invoices.map(mapInvoiceToResponse),
        total: result.total,
        page: result.page,
        limit: result.limit
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/invoices failed", error);
    const mapped = getErrorResponse(error);
    return NextResponse.json(mapped.body, { status: mapped.status });
  }
}

/**
 * POST /api/invoices
 * Create a new invoice
 */
export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const clientId = typeof payload.clientId === "string" ? payload.clientId.trim() : "";
    const workerId = typeof payload.workerId === "string" ? payload.workerId.trim() : "";
    const notes = typeof payload.notes === "string" ? payload.notes : null;
    const taxId = typeof payload.taxId === "string" && payload.taxId.trim() ? payload.taxId.trim() : null;
    const pricingMode = parsePricingMode(payload.pricingMode);
    const manualSubtotalAmount = parseManualSubtotalAmount(payload.manualSubtotalAmount);
    const sourceBudgetId = typeof payload.sourceBudgetId === "string" && payload.sourceBudgetId.trim()
      ? payload.sourceBudgetId.trim()
      : null;
    const clientSnapshot = parseClientSnapshot(payload.clientSnapshot);
    const workerSnapshot = parseWorkerSnapshot(payload.workerSnapshot);
    const identifierSource = payload.identifierSource === "custom" ? "custom" : "automatic";
    const number = typeof payload.number === "string" ? payload.number : undefined;
    const issuedAt = parseRequiredDate(payload.issuedAt, "issuedAt");

    if (!clientId) {
      throw new ApiError(400, "clientId is required");
    }

    if (!workerId) {
      throw new ApiError(400, "workerId is required");
    }

    const invoice = await createInvoice({
      clientId,
      workerId,
      clientSnapshot,
      workerSnapshot,
      notes,
      taxId,
      pricingMode,
      manualSubtotalAmount,
      sourceBudgetId,
      number,
       identifierSource,
       confirmDuplicateNumber: payload.confirmDuplicateNumber === true,
       issuedAt
    });

    return NextResponse.json(mapInvoiceToResponse(invoice), { status: 201 });
  } catch (error) {
    console.error("POST /api/invoices failed", error);
    const mapped = getErrorResponse(error);
    return NextResponse.json(mapped.body, { status: mapped.status });
  }
}
