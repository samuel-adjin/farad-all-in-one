import type { Rect } from "@/features/pdf-tools/shared/utils/coords";
import type { TextRun } from "@/features/pdf-tools/shared/utils/page-objects";

export type SearchOptions = { matchCase: boolean; wholeWord: boolean };
export type TextMatch = { rect: Rect; text: string };

/**
 * Extra width on each side of a match, as a share of one character. PDF.js
 * gives a width per line rather than per glyph, so match edges are estimated;
 * the margin makes sure the first and last glyphs are covered completely.
 */
const EDGE_MARGIN = 0.4;

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The search as a regular expression, or null for a blank query. Runs of spaces match any whitespace. */
export function searchPattern(query: string, { matchCase, wholeWord }: SearchOptions): RegExp | null {
  const words = query.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  let source = words.map(escapeRegExp).join("\\s+");
  if (wholeWord) source = `(?<![\\p{L}\\p{N}_])${source}(?![\\p{L}\\p{N}_])`;
  return new RegExp(source, matchCase ? "gu" : "giu");
}

/** Every place on a page where the query appears, with the area to black out. */
export function findMatches(query: string, runs: readonly TextRun[], options: SearchOptions): TextMatch[] {
  const pattern = searchPattern(query, options);
  if (!pattern) return [];
  const matches: TextMatch[] = [];
  for (const run of runs) {
    const { rect, text } = run;
    if (!text.length || rect.width <= 0) continue;
    const charWidth = rect.width / text.length;
    for (const match of text.matchAll(pattern)) {
      const start = Math.max(0, match.index - EDGE_MARGIN);
      const end = Math.min(text.length, match.index + match[0].length + EDGE_MARGIN);
      matches.push({
        rect: { x: rect.x + start * charWidth, y: rect.y, width: (end - start) * charWidth, height: rect.height },
        text: match[0],
      });
    }
  }
  return matches;
}

/**
 * Whether the query still appears in a page's extracted text. Used after
 * saving to check nothing searched for was left behind; it reads the raw text
 * items so text that search couldn't place (rotated lines) is caught too.
 */
export function textContains(items: readonly string[], query: string, options: SearchOptions): boolean {
  const pattern = searchPattern(query, options);
  if (!pattern) return false;
  // Items may split a word, or sit on separate lines; check both joinings.
  return [items.join(""), items.join(" ")].some((text) => {
    pattern.lastIndex = 0;
    return pattern.test(text);
  });
}
