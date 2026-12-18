/** An inclusive, one-based page range as the user typed it. */
export type PageRange = { start: number; end: number };

export type ParsedRanges = { ok: true; ranges: PageRange[] } | { ok: false; error: string };

const RANGE = /^(\d+)?\s*-\s*(\d+)?$/;
const SINGLE = /^\d+$/;

/**
 * Parses input such as "1-3, 5, 8-" against a document's page count. Open
 * ends run to the first or last page. Each comma-separated item becomes one
 * output file, so overlapping ranges are allowed.
 */
export function parseRanges(input: string, pageCount: number): ParsedRanges {
  const items = input
    .replace(/[–—]/g, "-")
    .split(/[,;]/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (items.length === 0) return { ok: false, error: "Enter at least one page or range, like 1-3." };

  const ranges: PageRange[] = [];
  for (const item of items) {
    let start: number;
    let end: number;
    if (SINGLE.test(item)) {
      start = end = Number(item);
    } else {
      const match = RANGE.exec(item);
      if (!match || (match[1] === undefined && match[2] === undefined)) {
        return { ok: false, error: `“${item}” isn’t a page or range. Use numbers like 2 or 4-7.` };
      }
      start = match[1] === undefined ? 1 : Number(match[1]);
      end = match[2] === undefined ? pageCount : Number(match[2]);
    }

    if (start < 1 || end < 1) return { ok: false, error: "Pages start at 1." };
    if (start > pageCount || end > pageCount) {
      return {
        ok: false,
        error: `“${item}” goes past the last page. This PDF has ${pageCount} ${pageCount === 1 ? "page" : "pages"}.`,
      };
    }
    if (start > end) return { ok: false, error: `“${item}” runs backwards. Write it as ${end}-${start}.` };
    ranges.push({ start, end });
  }
  return { ok: true, ranges };
}

export function describeRange({ start, end }: PageRange): string {
  return start === end ? `${start}` : `${start}–${end}`;
}

/** Zero-based page indexes covered by a range. */
export function rangeToIndexes({ start, end }: PageRange): number[] {
  return Array.from({ length: end - start + 1 }, (_, i) => start - 1 + i);
}
