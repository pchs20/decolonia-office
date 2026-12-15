import { getPdfLabels } from "@/presentation/i18n/pdf-translations";
import { buildItems, party, renderBudgetPages, renderInvoicePages } from "./helpers/pdf-test-utils";

jest.setTimeout(120_000);

const workSite = { street: "Via Octaviana 38", city: "Vilassar de Mar", postalCode: "08340" };
const billing = { street: "Passeig de Gracia 100", city: "Barcelona", postalCode: "08008" };
const client = { ...party("Cliente Largo SA"), workAddress: workSite, billingAddress: billing };
const WORK_SITE_LINE = "Via Octaviana 38, 08340 Vilassar de Mar";
const label = getPdfLabels("es").workAddress;

const lineIndex = (lines: string[], needle: string): number => lines.findIndex(line => line.includes(needle));

describe("PDF work address label", () => {
  test.each([
    ["es", "Dirección del trabajo realizado"],
    ["ca", "Adreça del treball realitzat"],
    ["en", "Address of work performed"]
  ])("the %s catalog provides the work address label", (locale, expected) => {
    expect(getPdfLabels(locale).workAddress).toBe(expected);
  });
});

describe("invoice PDF work address", () => {
  test("shows the client work address between the header and the job items table", async () => {
    const [firstPage] = await renderInvoicePages(buildItems({ count: 2 }), "es", { client });

    const workSiteIndex = lineIndex(firstPage, WORK_SITE_LINE);
    expect(workSiteIndex).toBeGreaterThan(-1);
    expect(firstPage[workSiteIndex]).toContain(`${label}:`);
    expect(workSiteIndex).toBeGreaterThan(lineIndex(firstPage, "Passeig de Gracia 100"));
    expect(workSiteIndex).toBeLessThan(lineIndex(firstPage, getPdfLabels("es").description));
  });

  test("shows the work address even when it equals the billing address", async () => {
    const sameAddress = { ...client, billingAddress: workSite };
    const [firstPage] = await renderInvoicePages(buildItems({ count: 2 }), "es", { client: sameAddress });

    expect(lineIndex(firstPage, `${label}:`)).toBeGreaterThan(-1);
    expect(firstPage.filter(line => line.includes("Via Octaviana 38"))).toHaveLength(2);
  });

  test("never shows the issuer work address", async () => {
    const worker = { ...party("Mi Empresa SL"), workAddress: { street: "Taller Industrial 5", city: "Mataro", postalCode: "08302" } };
    const pages = await renderInvoicePages(buildItems({ count: 2 }), "es", { client, worker });

    expect(pages.flat().some(line => line.includes("Taller Industrial 5"))).toBe(false);
  });

  test("appears on the first page only", async () => {
    const pages = await renderInvoicePages(buildItems({ count: 14, descriptionRepeat: 2 }), "es", { client });

    expect(pages.length).toBeGreaterThanOrEqual(2);
    expect(pages.map(page => page.some(line => line.includes(`${label}:`)))).toEqual(pages.map((_, index) => index === 0));
  });

  test("is omitted, label included, when the work address is empty", async () => {
    const emptySite = { ...client, workAddress: { street: "", city: " ", postalCode: "" } };
    const [firstPage] = await renderInvoicePages(buildItems({ count: 2 }), "es", { client: emptySite });

    expect(lineIndex(firstPage, label)).toBe(-1);
  });
});

describe("budget PDF work address", () => {
  test("does not show the work address", async () => {
    const pages = await renderBudgetPages(buildItems({ count: 2 }), "es", { client });

    expect(pages.flat().some(line => line.includes(label) || line.includes("Via Octaviana 38"))).toBe(false);
  });
});
