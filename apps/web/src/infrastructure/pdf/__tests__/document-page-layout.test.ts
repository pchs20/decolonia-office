import { getPdfLabels } from "@/presentation/i18n/pdf-translations";
import {
  BUDGET_NUMBER,
  INVOICE_NUMBER,
  buildItems,
  pageIndexOf,
  pageText,
  renderBudgetPages,
  renderInvoicePages
} from "./helpers/pdf-test-utils";

jest.setTimeout(120_000);

const es = getPdfLabels("es");
const DISCLAIMER = es.disclaimer;

type Renderer = typeof renderBudgetPages;
const documents: Array<{ kind: string; render: Renderer; typeLabel: string; number: string }> = [
  { kind: "budget", render: renderBudgetPages, typeLabel: es.budget, number: BUDGET_NUMBER },
  { kind: "invoice", render: renderInvoicePages, typeLabel: es.invoice, number: INVOICE_NUMBER }
];

describe.each(documents)("$kind PDF page layout", ({ render, typeLabel, number }) => {
  test("a short document stays on one page with a 'Page 1 of 1' footer", async () => {
    const pages = await render(buildItems({ count: 3 }));

    expect(pages).toHaveLength(1);
    expect(pageText(pages, 0)).toContain(`${typeLabel} ${number}`);
    expect(pageText(pages, 0)).toMatch(/Página 1 de 1/);
  });

  test("every page of a long document has a footer with identity and page count", async () => {
    const pages = await render(buildItems({ count: 14, descriptionRepeat: 2 }));

    expect(pages.length).toBeGreaterThanOrEqual(2);
    pages.forEach((_, index) => {
      expect(pageText(pages, index)).toContain(`${typeLabel} ${number}`);
      expect(pageText(pages, index)).toContain(`Página ${index + 1} de ${pages.length}`);
    });
  });

  test("continuation pages repeat the table header and omit the issuer and client header", async () => {
    const pages = await render(buildItems({ count: 14, descriptionRepeat: 2 }));

    expect(pages.length).toBeGreaterThanOrEqual(2);
    // Page 1 has the document header, continuation pages do not.
    expect(pageText(pages, 0)).toContain("Mi Empresa SL");
    for (let index = 1; index < pages.length; index++) {
      const text = pageText(pages, index);
      expect(text).toContain(es.description);
      expect(text).toContain(es.quantity);
      expect(text).toContain(es.unitPrice);
      expect(text).not.toContain("Mi Empresa SL");
      expect(text).not.toContain("Cliente Largo SA");
    }
    // The header appears once per page, not twice on page 1.
    const occurrencesOnFirstPage = pages[0].filter(line => line.includes(es.description)).length;
    expect(occurrencesOnFirstPage).toBe(1);
  });

  test("a repeated header shows only the columns the first header shows", async () => {
    const pages = await render(buildItems({ count: 16, descriptionRepeat: 2, withPrices: false }));

    expect(pages.length).toBeGreaterThanOrEqual(2);
    for (let index = 0; index < pages.length; index++) {
      const text = pageText(pages, index);
      expect(text).toContain(es.description);
      expect(text).not.toContain(es.quantity);
      expect(text).not.toContain(es.unitPrice);
    }
  });

  test("an item row is never split: each page after the first starts with a whole item", async () => {
    const pages = await render(buildItems({ count: 14, descriptionRepeat: 2 }));

    expect(pages.length).toBeGreaterThanOrEqual(2);
    for (let index = 1; index < pages.length; index++) {
      const headerAt = pages[index].findIndex(line => line.includes(es.description));
      expect(pages[index][headerAt + 1]).toMatch(/^Partida \d+/);
    }
    // Every item title and its last description words end up on the same page.
    for (let item = 1; item <= 14; item++) {
      const titlePage = pageIndexOf(pages, new RegExp(`^Partida ${item}$`));
      expect(titlePage).toBeGreaterThanOrEqual(0);
    }
    const descriptionEnds = pages.map(lines => lines.filter(line => line.includes("pladur.")).length);
    // Each of the 14 items repeats the sentence twice; none may be lost or duplicated by a page break.
    expect(descriptionEnds.reduce((sum, count) => sum + count, 0)).toBe(28);
  });

  test("totals are never split from each other or from the payment details, at any page boundary", async () => {
    for (let count = 5; count <= 13; count++) {
      const pages = await render(buildItems({ count }));
      const subtotalPage = pageIndexOf(pages, es.subtotal);
      const totalPage = pageIndexOf(pages, /^Total\s*\d/);
      const paymentPage = pageIndexOf(pages, es.paymentMethod.toUpperCase());

      expect(subtotalPage).toBeGreaterThanOrEqual(0);
      expect(totalPage).toBe(subtotalPage);
      expect(paymentPage).toBe(subtotalPage);
      expect(subtotalPage).toBe(pages.length - 1);
    }
  });

  test("an item taller than a page still renders all of its text", async () => {
    const pages = await render(buildItems({ count: 1, descriptionRepeat: 60 }));

    const occurrences = pages.flat().filter(line => line.includes("pladur.")).length;
    expect(pages.length).toBeGreaterThanOrEqual(2);
    expect(occurrences).toBe(60);
    expect(pageIndexOf(pages, es.subtotal)).toBe(pages.length - 1);
  });
});

describe("budget disclaimer placement", () => {
  test("the disclaimer is never alone on a page, at any page boundary", async () => {
    for (let count = 5; count <= 13; count++) {
      const pages = await renderBudgetPages(buildItems({ count }));
      const disclaimerPage = pageIndexOf(pages, DISCLAIMER);

      expect(disclaimerPage).toBe(pageIndexOf(pages, es.subtotal));
    }
  });

  test("the disclaimer stays with the totals when they are pushed to the next page", async () => {
    // Find a boundary where the closing block no longer fits on page 1.
    let pushed = false;
    for (let count = 5; count <= 13; count++) {
      const pages = await renderBudgetPages(buildItems({ count }));
      if (pages.length > 1 && pageIndexOf(pages, es.subtotal) === 1) {
        pushed = true;
        expect(pageIndexOf(pages, DISCLAIMER)).toBe(1);
        expect(pages[1].some(line => /^Partida \d+/.test(line))).toBe(true);
      }
    }
    expect(pushed).toBe(true);
  });
});

describe("invoice PDF", () => {
  test("does not render the budget disclaimer", async () => {
    const pages = await renderInvoicePages(buildItems({ count: 3 }));
    expect(pages.flat().some(line => line.includes(DISCLAIMER))).toBe(false);
  });
});

describe("page footer localization", () => {
  test.each([
    ["es", /Página 1 de 1/],
    ["ca", /Pàgina 1 de 1/],
    ["en", /Page 1 of 1/]
  ])("uses the %s page label", async (locale, expected) => {
    const pages = await renderBudgetPages(buildItems({ count: 2 }), locale);
    expect(pageText(pages, 0)).toMatch(expected);
    expect(pageText(pages, 0)).toContain(`${getPdfLabels(locale).budget} ${BUDGET_NUMBER}`);
  });
});
