/**
 * Turns PDF.js's raw text items and operator list into the things a user can
 * edit: lines of text and image boxes, all in PDF user space.
 */

import { compose, IDENTITY, unitSquareBounds, type Matrix, type PageGeometry, type Rect } from "./coords";
import { matchFont, type FontKey } from "./font-match";

export type RawTextItem = { str: string; transform: readonly number[]; width: number; fontName: string };
export type FontInfo = { name?: string; family?: string };

export type TextRun = {
  id: string;
  text: string;
  baseline: { x: number; y: number };
  fontSize: number;
  font: FontKey;
  /** The area to cover when this run is replaced. */
  rect: Rect;
};

export type ImageBox = { id: string; rect: Rect };

export type PageObjects = { geometry: PageGeometry; runs: TextRun[]; images: ImageBox[] };

/** Operator codes from PDF.js `OPS`, passed in so this module stays free of PDF.js. */
export type ImageOps = {
  save: number;
  restore: number;
  transform: number;
  paintImageXObject: number;
  paintInlineImageXObject: number;
  paintImageMaskXObject: number;
  paintFormXObjectBegin: number;
  paintFormXObjectEnd: number;
};

const EPSILON = 1e-3;
const MIN_FONT_SIZE = 1;
const MIN_IMAGE_SIDE = 4;
// Glyphs reach below the baseline and above the font size; the cover box allows for both.
const DESCENT = 0.25;
const ASCENT = 0.95;

type Draft = { text: string; x: number; y: number; end: number; fontSize: number; fontName: string };

function isMatrix(value: unknown): value is Matrix {
  if (value === null || typeof value !== "object" || !("length" in value) || value.length !== 6) return false;
  return Array.from(value as ArrayLike<unknown>).every((n) => typeof n === "number" && Number.isFinite(n));
}

/**
 * Joins text items that sit on one baseline with the same font into a single
 * editable line. Rotated or skewed text is skipped: it can't be replaced
 * reliably with upright text.
 */
export function buildTextRuns(
  items: readonly RawTextItem[],
  fontInfo: (fontName: string) => FontInfo,
  pageIndex: number,
): TextRun[] {
  const drafts: Draft[] = [];
  for (const item of items) {
    const [a, b, c, d, e, f] = item.transform;
    if (a === undefined || b === undefined || c === undefined || d === undefined || e === undefined || f === undefined) continue;
    if (Math.abs(b) > EPSILON || Math.abs(c) > EPSILON || a <= 0 || d <= 0) continue;
    const fontSize = d;
    if (fontSize < MIN_FONT_SIZE || !item.str) continue;

    const previous = drafts.at(-1);
    const sameLine =
      previous &&
      previous.fontName === item.fontName &&
      Math.abs(previous.fontSize - fontSize) < EPSILON * 10 &&
      Math.abs(previous.y - f) < fontSize * 0.2 &&
      e >= previous.end - fontSize * 0.1 &&
      e <= previous.end + fontSize * 0.6;

    if (previous && sameLine) {
      const gap = e - previous.end > fontSize * 0.15 && !/\s$/.test(previous.text) && !/^\s/.test(item.str);
      previous.text += (gap ? " " : "") + item.str;
      previous.end = e + item.width;
    } else {
      drafts.push({ text: item.str, x: e, y: f, end: e + item.width, fontSize, fontName: item.fontName });
    }
  }

  return drafts
    .filter((draft) => draft.text.trim().length > 0)
    .map((draft, index) => {
      const info = fontInfo(draft.fontName);
      return {
        id: `p${pageIndex}-t${index}`,
        text: draft.text.trim(),
        baseline: { x: draft.x, y: draft.y },
        fontSize: draft.fontSize,
        font: matchFont(info.name, info.family),
        rect: {
          x: draft.x - 0.5,
          y: draft.y - draft.fontSize * DESCENT,
          width: draft.end - draft.x + 1,
          height: draft.fontSize * (DESCENT + ASCENT),
        },
      };
    });
}

/**
 * Walks the operator list tracking the transformation matrix; every image is
 * painted into the unit square of the matrix in effect at that moment.
 */
export function findImageBoxes(
  fnArray: readonly number[],
  argsArray: readonly unknown[],
  ops: ImageOps,
  pageIndex: number,
): ImageBox[] {
  const paints = new Set([ops.paintImageXObject, ops.paintInlineImageXObject, ops.paintImageMaskXObject]);
  const stack: Matrix[] = [];
  let ctm: Matrix = IDENTITY;
  const boxes: ImageBox[] = [];

  fnArray.forEach((fn, index) => {
    const args = argsArray[index];
    if (fn === ops.save) {
      stack.push(ctm);
    } else if (fn === ops.restore) {
      ctm = stack.pop() ?? ctm;
    } else if (fn === ops.transform) {
      if (isMatrix(args)) ctm = compose(ctm, args);
    } else if (fn === ops.paintFormXObjectBegin) {
      stack.push(ctm);
      const matrix = Array.isArray(args) ? args[0] : undefined;
      if (isMatrix(matrix)) ctm = compose(ctm, matrix);
    } else if (fn === ops.paintFormXObjectEnd) {
      ctm = stack.pop() ?? ctm;
    } else if (paints.has(fn)) {
      const rect = unitSquareBounds(ctm);
      if (rect.width >= MIN_IMAGE_SIDE && rect.height >= MIN_IMAGE_SIDE) {
        boxes.push({ id: `p${pageIndex}-i${boxes.length}`, rect });
      }
    }
  });
  return boxes;
}
