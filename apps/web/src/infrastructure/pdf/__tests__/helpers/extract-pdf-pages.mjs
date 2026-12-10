// Reads a PDF file path from argv and prints a JSON array with the text of each page.
// Runs in its own Node process because pdfjs-dist is ESM-only and Jest runs CommonJS.
import { readFileSync } from "node:fs";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const data = new Uint8Array(readFileSync(process.argv[2]));
const pdf = await getDocument({ data, useSystemFonts: true, verbosity: 0 }).promise;
const pages = [];
for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
  const page = await pdf.getPage(pageNumber);
  const content = await page.getTextContent();
  const lines = [];
  let line = "";
  for (const item of content.items) {
    line += item.str;
    if (item.hasEOL) {
      lines.push(line);
      line = "";
    }
  }
  if (line) lines.push(line);
  pages.push(lines.filter(entry => entry.trim().length > 0));
}
process.stdout.write(JSON.stringify(pages));
