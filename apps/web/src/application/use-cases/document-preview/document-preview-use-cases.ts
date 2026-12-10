import { Budget } from "@/domain/entities/budget";
import { Invoice } from "@/domain/entities/invoice";
import { ClientSnapshot } from "@/domain/value-objects/client-snapshot";
import { WorkerSnapshot } from "@/domain/value-objects/worker-snapshot";
import { JobItem } from "@/domain/value-objects/job-item";
import { PricingMode } from "@/domain/value-objects/pricing-mode";
import { TaxSnapshot } from "@/domain/value-objects/tax-snapshot";
import { calculateDocumentTotals } from "@/domain/value-objects/document-totals";
import { TaxRepository } from "@/application/outbound/tax-repository";
import { DraftPdfRenderer } from "@/application/outbound/draft-pdf-renderer";

export interface DraftItem {
  title: string;
  description: string | null;
  quantity: number | null;
  unitPrice: number | null;
  totalPrice: number | null;
}

/** The unsaved content of a budget or invoice form, as far as it affects the PDF. */
export interface DocumentDraft {
  number: string;
  clientSnapshot: ClientSnapshot;
  workerSnapshot: WorkerSnapshot;
  taxId: string | null;
  pricingMode: PricingMode;
  manualSubtotalAmount: number | null;
  items: DraftItem[];
}

export interface BudgetDraft extends DocumentDraft {
  deliveredAt: Date;
}

export interface InvoiceDraft extends DocumentDraft {
  issuedAt: Date;
}

export interface DocumentPreviewDependencies {
  taxRepository: Pick<TaxRepository, "getById">;
  pdfRenderer: DraftPdfRenderer;
}

const DRAFT_ID = "draft";

export function createDocumentPreviewUseCases(deps: DocumentPreviewDependencies) {
  async function buildCommonFields(draft: DocumentDraft) {
    const tax = draft.taxId ? await deps.taxRepository.getById(draft.taxId) : null;
    const taxSnapshot: TaxSnapshot | null = tax
      ? { name: tax.name, rate: tax.rate, behavior: tax.behavior }
      : null;

    const items: JobItem[] = draft.items.map((item, index) => ({
      id: `${DRAFT_ID}-${index + 1}`,
      commercialDocumentId: DRAFT_ID,
      position: index + 1,
      title: item.title,
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.totalPrice
    }));

    // Amounts always come from the same calculation used when a document is saved.
    const totals = calculateDocumentTotals({
      pricingMode: draft.pricingMode,
      manualSubtotalAmount: draft.manualSubtotalAmount,
      items,
      taxRate: taxSnapshot ? taxSnapshot.rate : null
    });

    const now = new Date();
    return {
      items,
      fields: {
        id: DRAFT_ID,
        number: draft.number,
        identifierSource: "automatic" as const,
        clientId: DRAFT_ID,
        clientSnapshot: draft.clientSnapshot,
        workerId: DRAFT_ID,
        workerSnapshot: draft.workerSnapshot,
        notes: null,
        taxSnapshot,
        pricingMode: draft.pricingMode,
        manualSubtotalAmount: draft.manualSubtotalAmount,
        ...totals,
        createdAt: now,
        updatedAt: now
      }
    };
  }

  return {
    async previewBudgetPdf(draft: BudgetDraft, locale?: string | null): Promise<Uint8Array> {
      const { items, fields } = await buildCommonFields(draft);
      const budget: Budget = { ...fields, deliveredAt: draft.deliveredAt };
      return deps.pdfRenderer.renderBudgetDraftPdf(budget, items, locale);
    },

    async previewInvoicePdf(draft: InvoiceDraft, locale?: string | null): Promise<Uint8Array> {
      const { items, fields } = await buildCommonFields(draft);
      const invoice: Invoice = { ...fields, issuedAt: draft.issuedAt, sourceBudgetId: null };
      return deps.pdfRenderer.renderInvoiceDraftPdf(invoice, items, locale);
    }
  };
}
