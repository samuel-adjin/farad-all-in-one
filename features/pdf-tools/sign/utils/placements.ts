/**
 * What gets stamped onto the PDF. Everything is in PDF user space so pdf-lib
 * can draw it directly; the original pages are never changed in place.
 */

import { clampToPage, isSideways, pointToPdf, type PageGeometry, type Rect, type Viewport } from "@/features/pdf-tools/shared/utils/coords";

export type SignaturePlacement = { kind: "signature"; id: string; pageIndex: number; assetId: string; rect: Rect };
/** A typed line such as the date. `rect` is the text box; text is drawn to fill its height. */
export type TextPlacement = { kind: "text"; id: string; pageIndex: number; text: string; rect: Rect };
export type Placement = SignaturePlacement | TextPlacement;

export type History = { past: readonly Placement[][]; present: Placement[]; future: readonly Placement[][] };
export const EMPTY_HISTORY: History = { past: [], present: [], future: [] };

const MAX_HISTORY = 100;
/** New signatures start at most this share of the page's width. */
const SIGNATURE_WIDTH_SHARE = 0.3;
/** Height of a new text line, in points. */
export const TEXT_SIZE = 12;
/** Width of one character at size 1, a Helvetica average; the box is a hint for dragging, not exact. */
const CHAR_WIDTH = 0.55;
/** Smallest a signature can be resized to, in points of on-screen width. */
const MIN_WIDTH = 24;

export function commit(history: History, next: Placement[]): History {
  return { past: [...history.past, history.present].slice(-MAX_HISTORY), present: next, future: [] };
}

export function undo(history: History): History {
  const previous = history.past.at(-1);
  if (!previous) return history;
  return { past: history.past.slice(0, -1), present: previous, future: [history.present, ...history.future] };
}

export function redo(history: History): History {
  const [next, ...rest] = history.future;
  if (!next) return history;
  return { past: [...history.past, history.present], present: next, future: rest };
}

function pageSize({ view, rotate }: PageGeometry) {
  const [x0, y0, x1, y1] = view;
  // On a sideways page the on-screen width lies along user-space y.
  return isSideways(rotate) ? { across: y1 - y0, down: x1 - x0 } : { across: x1 - x0, down: y1 - y0 };
}

/** A user-space rect, sized on screen as `across` × `down`, centred on the page. */
function centred(geometry: PageGeometry, across: number, down: number): Rect {
  const [x0, y0, x1, y1] = geometry.view;
  const [width, height] = isSideways(geometry.rotate) ? [down, across] : [across, down];
  return clampToPage({ x: (x0 + x1 - width) / 2, y: (y0 + y1 - height) / 2, width, height }, geometry);
}

/** Where a new signature goes: centred, keeping the image's aspect ratio as it shows on screen. */
export function initialSignatureRect(geometry: PageGeometry, imageWidth: number, imageHeight: number): Rect {
  const page = pageSize(geometry);
  const across = Math.min(page.across * SIGNATURE_WIDTH_SHARE, page.across);
  const down = Math.min((across * imageHeight) / Math.max(imageWidth, 1), page.down);
  return centred(geometry, (down * imageWidth) / Math.max(imageHeight, 1), down);
}

/** On-screen width of `text` drawn at `size`. */
export function textWidth(text: string, size = TEXT_SIZE): number {
  return Math.max(text.length, 1) * size * CHAR_WIDTH;
}

export function initialTextRect(geometry: PageGeometry, text: string): Rect {
  return centred(geometry, textWidth(text), TEXT_SIZE);
}

/** Scales a rect about its centre, never below a usable size, and keeps it on the page. */
export function resizeRect(rect: Rect, factor: number, geometry: PageGeometry): Rect {
  const across = isSideways(geometry.rotate) ? rect.height : rect.width;
  const safe = across * factor < MIN_WIDTH ? MIN_WIDTH / across : factor;
  const width = rect.width * safe;
  const height = rect.height * safe;
  const page = pageSize(geometry);
  const fit = Math.min(1, page.across / (isSideways(geometry.rotate) ? height : width), page.down / (isSideways(geometry.rotate) ? width : height));
  const w = width * fit;
  const h = height * fit;
  return clampToPage({ x: rect.x + (rect.width - w) / 2, y: rect.y + (rect.height - h) / 2, width: w, height: h }, geometry);
}

export function updateRect(placements: readonly Placement[], id: string, rect: Rect): Placement[] {
  return placements.map((p) => (p.id === id ? { ...p, rect } : p));
}

export function removePlacement(placements: readonly Placement[], id: string): Placement[] {
  return placements.filter((p) => p.id !== id);
}

export function pagesWithPlacements(placements: readonly Placement[]): ReadonlySet<number> {
  return new Set(placements.map((p) => p.pageIndex));
}

export function describePlacement(placement: Placement): string {
  return placement.kind === "signature" ? "Signature" : `Text “${placement.text}”`;
}

/** Today's date in a form standard PDF fonts can always show, e.g. "Dec 19, 2026". */
export function formatSigningDate(date: Date): string {
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export function signedFileName(name: string): string {
  const base = name.replace(/\.pdf$/i, "") || "document";
  return `${base}-signed.pdf`;
}

/** The largest rect with the image's on-screen aspect ratio that fits centred inside `box`, such as a form's signature field. */
export function fitSignatureRect(box: Rect, rotate: number, imageWidth: number, imageHeight: number): Rect {
  const sideways = isSideways(rotate);
  const [across, down] = sideways ? [box.height, box.width] : [box.width, box.height];
  const scale = Math.min(across / Math.max(imageWidth, 1), down / Math.max(imageHeight, 1));
  const [width, height] = sideways ? [imageHeight * scale, imageWidth * scale] : [imageWidth * scale, imageHeight * scale];
  return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height };
}

/**
 * A text box whose top-left corner on screen is the clicked point (viewport
 * units), one line of `size` points tall and wide enough for `text`.
 */
export function textRectAt(screenX: number, screenY: number, viewport: Viewport, geometry: PageGeometry, text: string, size = TEXT_SIZE): Rect {
  const across = textWidth(text, size);
  const a = pointToPdf(screenX, screenY, viewport.transform);
  const b = pointToPdf(screenX + across, screenY + size, viewport.transform);
  const rect = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
  return clampToPage(rect, geometry);
}

/** Resizes a text box along the line to fit `text`, keeping its size and start. */
export function fitTextRect(rect: Rect, text: string, geometry: PageGeometry): Rect {
  const sideways = isSideways(geometry.rotate);
  const size = sideways ? rect.width : rect.height;
  const across = textWidth(text, size);
  return clampToPage(sideways ? { ...rect, height: across } : { ...rect, width: across }, geometry);
}

export function updateText(placements: readonly Placement[], id: string, text: string, rect: Rect): Placement[] {
  return placements.map((p) => (p.id === id && p.kind === "text" ? { ...p, text, rect } : p));
}
