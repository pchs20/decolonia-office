import { Budget } from "@/domain/entities/budget";
import { Invoice } from "@/domain/entities/invoice";
import { JobItem } from "@/domain/value-objects/job-item";

/** Renders a PDF from an unsaved document, without reading or writing stored data. */
export interface DraftPdfRenderer {
  renderBudgetDraftPdf(budget: Budget, items: JobItem[], locale?: string | null): Promise<Uint8Array>;
  renderInvoiceDraftPdf(invoice: Invoice, items: JobItem[], locale?: string | null): Promise<Uint8Array>;
}
