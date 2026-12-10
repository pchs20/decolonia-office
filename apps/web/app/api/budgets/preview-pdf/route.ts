import { NextRequest, NextResponse } from "next/server";
import { getErrorResponse } from "@/api/errors/api-errors";
import { documentPreviewUseCases } from "@/api/composition/document-preview";
import { parseDocumentDraft, parseDraftDate, readDraftPayload } from "@/api/validators/document-draft-request";
import { LOCALE_COOKIE } from "@/presentation/i18n/config";

/**
 * POST /api/budgets/preview-pdf
 * Render a PDF from an unsaved budget draft. Nothing is written to the database and the amounts
 * are calculated on the server.
 */
export async function POST(request: NextRequest) {
  try {
    const payload = await readDraftPayload(request);
    const draft = parseDocumentDraft(payload);
    const locale = request.cookies.get(LOCALE_COOKIE)?.value;

    const pdf = await documentPreviewUseCases.previewBudgetPdf(
      { ...draft, deliveredAt: parseDraftDate(payload, "deliveredAt") },
      locale
    );

    return new NextResponse(pdf as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="preview.pdf"',
        "Cache-Control": "no-store"
      }
    });
  } catch (error) {
    console.error("POST /api/budgets/preview-pdf failed", error);
    const mapped = getErrorResponse(error);
    return NextResponse.json(mapped.body, { status: mapped.status });
  }
}
