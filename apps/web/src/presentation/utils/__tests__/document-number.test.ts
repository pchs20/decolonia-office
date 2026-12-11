import { TFunction } from "i18next";
import { formatDocumentNumber } from "@/presentation/utils/document-number";

describe("formatDocumentNumber", () => {
  it("continues to display legacy invoice identifiers unchanged", () => {
    const t = ((key: string) => key) as unknown as TFunction;

    expect(formatDocumentNumber("30/2026", "invoice", t))
      .toBe("catalog.numbering.documentTypes.invoice #30/2026");
  });
});
