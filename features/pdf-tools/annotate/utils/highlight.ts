import type { Rect } from "@/features/pdf-tools/shared/utils/coords";
import type { TextRun } from "@/features/pdf-tools/shared/utils/page-objects";

export type HighlightArea = { quads: Rect[]; text: string };

/** A drag smaller than this (in points) on a page without text is treated as a stray click. */
const MIN_BOX_SIDE = 4;
/** A line counts as dragged over when the drag covers this share of its height. */
const MIN_LINE_OVERLAP = 0.3;

function overlap(a0: number, a1: number, b0: number, b1: number) {
  return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
}

/** Character index ranges of the words in `text`. */
function wordSpans(text: string): { start: number; end: number }[] {
  const spans: { start: number; end: number }[] = [];
  for (const match of text.matchAll(/\S+/g)) spans.push({ start: match.index, end: match.index + match[0].length });
  return spans;
}

/**
 * The part of one line a drag covers, widened to whole words. PDF.js gives a
 * width per line rather than per glyph, so word edges are estimated by
 * spreading the line's width evenly over its characters.
 */
function snapLine(run: TextRun, x0: number, x1: number): HighlightArea | null {
  const { rect, text } = run;
  if (!text.length || rect.width <= 0) return null;
  const charWidth = rect.width / text.length;
  const words = wordSpans(text).filter(({ start, end }) => overlap(rect.x + start * charWidth, rect.x + end * charWidth, x0, x1) > 0);
  const first = words[0];
  const last = words.at(-1);
  if (!first || !last) return null;
  const left = rect.x + first.start * charWidth;
  const right = rect.x + last.end * charWidth;
  return { quads: [{ x: left, y: rect.y, width: right - left, height: rect.height }], text: text.slice(first.start, last.end) };
}

/**
 * What a drag over the page highlights: whole words on every line it crosses,
 * top to bottom, or the dragged box itself where there is no text (scans).
 * Returns null for a drag too small to mean anything.
 */
export function highlightArea(drag: Rect, runs: readonly TextRun[]): HighlightArea | null {
  const x0 = drag.x;
  const x1 = drag.x + drag.width;
  const lines = runs
    .filter(({ rect }) => rect.height > 0 && overlap(rect.y, rect.y + rect.height, drag.y, drag.y + drag.height) >= rect.height * MIN_LINE_OVERLAP)
    .sort((a, b) => b.rect.y - a.rect.y || a.rect.x - b.rect.x)
    .map((run) => snapLine(run, x0, x1))
    .filter((area): area is HighlightArea => area !== null);

  if (lines.length > 0) {
    return { quads: lines.flatMap((line) => line.quads), text: lines.map((line) => line.text).join(" ") };
  }
  if (drag.width < MIN_BOX_SIDE || drag.height < MIN_BOX_SIDE) return null;
  return { quads: [drag], text: "" };
}

/** A whole line, for highlighting from the keyboard. */
export function lineArea(run: TextRun): HighlightArea {
  return { quads: [run.rect], text: run.text };
}

/** The normalised rect between two corner points. */
export function rectBetween(a: { x: number; y: number }, b: { x: number; y: number }): Rect {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
}
