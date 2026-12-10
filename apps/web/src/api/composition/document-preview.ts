import { createDocumentPreviewUseCases } from "@/application/use-cases/document-preview/document-preview-use-cases";
import { postgresTaxRepository } from "@/infrastructure/persistence/postgres/repositories/tax-repository";
import { documentPdfRenderer } from "@/api/composition/backup-export";

export const documentPreviewUseCases = createDocumentPreviewUseCases({
  taxRepository: postgresTaxRepository,
  pdfRenderer: documentPdfRenderer
});
