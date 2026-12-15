import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { renderToBuffer } from "@react-pdf/renderer";
import { BudgetResponse } from "@/api/schemas/budget-schemas";
import { InvoiceResponse } from "@/api/schemas/invoice-schemas";
import { JobItemResponse } from "@/api/schemas/job-item-schemas";
import { DocumentPartySchema } from "@/api/schemas/commercial-document-schema";
import { BudgetDocument } from "@/presentation/components/pdf/BudgetDocument";
import { InvoiceDocument } from "@/presentation/components/pdf/InvoiceDocument";
import { getPdfLabels } from "@/presentation/i18n/pdf-translations";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const React = require("react") as typeof import("react");

const imageSource = `data:image/jpeg;base64,${readFileSync(
  path.join(process.cwd(), "public", "pdf", "budget-image.jpg")
).toString("base64")}`;

const EXTRACT_SCRIPT = path.join(__dirname, "extract-pdf-pages.mjs");

export type PdfPages = string[][];

export function party(name: string): DocumentPartySchema & { id: string } {
  return {
    id: name,
    name,
    taxId: "B12345678",
    phone: "600000000",
    email: "contacto@example.com",
    bankAccount: "ES00 0000 0000 0000 0000 0000",
    workAddress: { street: "Calle Mayor 12", city: "Girona", postalCode: "17001" },
    billingAddress: { street: "Calle Mayor 12", city: "Girona", postalCode: "17001" }
  };
}

const LOREM =
  "Suministro e instalación de ventanas de aluminio con rotura de puente térmico, incluyendo desmontaje de las existentes, " +
  "retirada de escombros, sellado perimetral con silicona neutra y remates interiores en pladur. ";

export interface BuildItemsOptions {
  count: number;
  descriptionRepeat?: number;
  withPrices?: boolean;
}

/** Items titled "Partida N" so tests can tell which page each one lands on. */
export function buildItems({ count, descriptionRepeat = 1, withPrices = true }: BuildItemsOptions): JobItemResponse[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `item-${index + 1}`,
    commercialDocumentId: "doc",
    position: index + 1,
    title: `Partida ${index + 1}`,
    description: LOREM.repeat(descriptionRepeat).trim(),
    quantity: withPrices ? 2 : null,
    unitPrice: withPrices ? 150 : null,
    totalPrice: withPrices ? 300 : null
  }));
}

const baseDocument = {
  id: "doc",
  identifierSource: "automatic" as const,
  pricingMode: "computed" as const,
  manualSubtotalAmount: null,
  client: party("Cliente Largo SA"),
  worker: party("Mi Empresa SL"),
  notes: null,
  tax: { name: "IVA", rate: 21, behavior: "add" },
  subtotalAmount: 1000,
  taxAmount: 210,
  totalAmount: 1210,
  createdAt: new Date("2026-01-15T10:00:00Z"),
  updatedAt: new Date("2026-01-15T10:00:00Z")
};

export const BUDGET_NUMBER = "P-2026-001";
export const INVOICE_NUMBER = "F-2026-001";

export function extractPages(buffer: Uint8Array): PdfPages {
  const dir = mkdtempSync(path.join(os.tmpdir(), "pdf-test-"));
  try {
    const file = path.join(dir, "document.pdf");
    writeFileSync(file, buffer);
    const result = spawnSync(process.execPath, [EXTRACT_SCRIPT, file], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    if (result.status !== 0) {
      throw new Error(`PDF text extraction failed: ${result.stderr}`);
    }
    return JSON.parse(result.stdout) as PdfPages;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export type DocumentOverrides = Partial<Pick<BudgetResponse, "client" | "worker">>;

export async function renderBudgetPages(items: JobItemResponse[], locale = "es", overrides: DocumentOverrides = {}): Promise<PdfPages> {
  const budget = { ...baseDocument, ...overrides, number: BUDGET_NUMBER, deliveredAt: new Date("2026-01-20T10:00:00Z") } as BudgetResponse;
  const buffer = await renderToBuffer(
    React.createElement(BudgetDocument, { budget, items, labels: getPdfLabels(locale), imageSource }) as React.ReactElement<never>
  );
  return extractPages(new Uint8Array(buffer));
}

export async function renderInvoicePages(items: JobItemResponse[], locale = "es", overrides: DocumentOverrides = {}): Promise<PdfPages> {
  const invoice = { ...baseDocument, ...overrides, number: INVOICE_NUMBER, issuedAt: new Date("2026-01-20T10:00:00Z"), sourceBudgetId: null } as InvoiceResponse;
  const buffer = await renderToBuffer(
    React.createElement(InvoiceDocument, { invoice, items, labels: getPdfLabels(locale), imageSource }) as React.ReactElement<never>
  );
  return extractPages(new Uint8Array(buffer));
}

export const pageText = (pages: PdfPages, pageIndex: number): string => pages[pageIndex].join("\n");
export const pageIndexOf = (pages: PdfPages, needle: string | RegExp): number =>
  pages.findIndex(lines => lines.some(line => (typeof needle === "string" ? line.includes(needle) : needle.test(line))));
