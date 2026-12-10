import { NextRequest, NextResponse } from "next/server";
import { getErrorResponse, ApiError } from "@/api/errors/api-errors";
import { mapBudgetToResponse } from "@/api/mappers/budget-mapper";
import { commercialDocumentsUseCases } from "@/api/composition/commercial-documents";
import {
  parsePricingMode,
  parseManualSubtotalAmount,
  parseRequiredDate,
  parseClientSnapshot,
  parseWorkerSnapshot
} from "@/api/validators/commercial-document-input";

const { createBudget, listBudgets } = commercialDocumentsUseCases;

/**
 * GET /api/budgets
 * List all budgets with optional filtering and pagination
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const page = Number(searchParams.get("page") ?? "1");
    const limit = Number(searchParams.get("limit") ?? "20");
    const clientId = searchParams.get("clientId") ?? undefined;
    const search = searchParams.get("search") ?? undefined;

    const result = await listBudgets(page, limit, clientId, search);

    return NextResponse.json(
      {
        budgets: result.budgets.map(mapBudgetToResponse),
        total: result.total,
        page: result.page,
        limit: result.limit
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/budgets failed", error);
    const mapped = getErrorResponse(error);
    return NextResponse.json(mapped.body, { status: mapped.status });
  }
}

/**
 * POST /api/budgets
 * Create a new budget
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
    const clientSnapshot = parseClientSnapshot(payload.clientSnapshot);
    const workerSnapshot = parseWorkerSnapshot(payload.workerSnapshot);
    const identifierSource = payload.identifierSource === "custom" ? "custom" : "automatic";
    const number = typeof payload.number === "string" ? payload.number : undefined;
    const deliveredAt = parseRequiredDate(payload.deliveredAt, "deliveredAt");

    if (!clientId) {
      throw new ApiError(400, "clientId is required");
    }

    if (!workerId) {
      throw new ApiError(400, "workerId is required");
    }

    const budget = await createBudget({
      clientId,
      workerId,
      clientSnapshot,
      workerSnapshot,
      notes,
      taxId,
      pricingMode,
      manualSubtotalAmount,
      number,
       identifierSource,
       confirmDuplicateNumber: payload.confirmDuplicateNumber === true,
       deliveredAt
    });

    return NextResponse.json(mapBudgetToResponse(budget), { status: 201 });
  } catch (error) {
    console.error("POST /api/budgets failed", error);
    const mapped = getErrorResponse(error);
    return NextResponse.json(mapped.body, { status: mapped.status });
  }
}
