/**
 * Shared page geometry (points) for the budget and invoice PDFs, and a conservative
 * estimate of how tall an item row is. react-pdf silently truncates a row marked
 * `wrap={false}` when it is taller than a page, so only rows that are safely smaller
 * than a page are kept in one piece; larger rows stay breakable (and lossless).
 */
export const PAGE_HEIGHT = 841.89; // A4
export const PAGE_WIDTH = 595.28;
export const PAGE_PADDING_TOP = 40;
export const PAGE_PADDING_BOTTOM = 64; // leaves room for the per-page footer
export const PAGE_PADDING_HORIZONTAL = 48;

const USABLE_HEIGHT = PAGE_HEIGHT - PAGE_PADDING_TOP - PAGE_PADDING_BOTTOM;
/** Rows estimated taller than this share of a page are allowed to break across pages. */
const KEEP_TOGETHER_MAX_SHARE = 0.6;

const TITLE_FONT_SIZE = 9;
const DESCRIPTION_FONT_SIZE = 8;
// Deliberately pessimistic average glyph width (em) and line height (em): overestimating
// the height only means a tall row is allowed to break, never that content is lost.
const AVERAGE_GLYPH_WIDTH = 0.55;
const LINE_HEIGHT = 1.3;
const ROW_VERTICAL_CHROME = 8; // padding + border

function countLines(text: string, fontSize: number, columnWidth: number): number {
  const charactersPerLine = Math.max(1, Math.floor(columnWidth / (fontSize * AVERAGE_GLYPH_WIDTH)));
  return text
    .split("\n")
    .reduce((lines, paragraph) => lines + Math.max(1, Math.ceil(paragraph.length / charactersPerLine)), 0);
}

export function estimateItemRowHeight(
  item: { title: string; description?: string | null },
  descriptionColumnShare: number
): number {
  const columnWidth = (PAGE_WIDTH - 2 * PAGE_PADDING_HORIZONTAL) * descriptionColumnShare;
  const titleLines = countLines(item.title, TITLE_FONT_SIZE, columnWidth);
  const descriptionLines = item.description ? countLines(item.description, DESCRIPTION_FONT_SIZE, columnWidth) : 0;
  return (
    titleLines * TITLE_FONT_SIZE * LINE_HEIGHT +
    descriptionLines * DESCRIPTION_FONT_SIZE * LINE_HEIGHT +
    ROW_VERTICAL_CHROME
  );
}

/** True when the row is small enough to move whole to the next page instead of splitting. */
export function shouldKeepRowTogether(
  item: { title: string; description?: string | null },
  descriptionColumnShare: number
): boolean {
  return estimateItemRowHeight(item, descriptionColumnShare) <= USABLE_HEIGHT * KEEP_TOGETHER_MAX_SHARE;
}
