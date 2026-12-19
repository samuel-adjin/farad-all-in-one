/**
 * The edit model. Every edit is in PDF user space and is applied on top of
 * the original page; nothing underneath is removed.
 */

import { isSideways, type Point, type Rect } from "@/features/pdf-tools/shared/utils/coords";
import type { FontKey } from "@/features/pdf-tools/shared/utils/font-match";

export type TextEdit = {
  kind: "text";
  id: string;
  pageIndex: number;
  runId: string;
  original: string;
  text: string;
  baseline: { x: number; y: number };
  fontSize: number;
  font: FontKey;
  color: string;
  cover: Rect;
  coverColor: string;
};

export type ImageAddEdit = { kind: "image-add"; id: string; pageIndex: number; assetId: string; rect: Rect };

export type ImageReplaceEdit = {
  kind: "image-replace";
  id: string;
  pageIndex: number;
  targetId: string;
  assetId: string;
  rect: Rect;
  coverColor: string;
};

export type ImageRemoveEdit = {
  kind: "image-remove";
  id: string;
  pageIndex: number;
  targetId: string;
  rect: Rect;
  coverColor: string;
};

/** New text typed onto the page. `origin` is the top-left of the first line, in user space. */
export type TextAddEdit = {
  kind: "text-add";
  id: string;
  pageIndex: number;
  text: string;
  origin: Point;
  fontSize: number;
  font: FontKey;
  color: string;
};

export type TextAddChange = Partial<Pick<TextAddEdit, "text" | "origin" | "fontSize" | "font" | "color">>;

export type Edit = TextEdit | ImageAddEdit | ImageReplaceEdit | ImageRemoveEdit | TextAddEdit;
export type TargetEdit = ImageReplaceEdit | ImageRemoveEdit;

export type History = { past: readonly Edit[][]; present: Edit[]; future: readonly Edit[][] };

export const EMPTY_HISTORY: History = { past: [], present: [], future: [] };

const MAX_HISTORY = 100;

export function commit(history: History, next: Edit[]): History {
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

/** Adds a text edit, replacing any earlier edit of the same run. */
export function putTextEdit(edits: readonly Edit[], edit: TextEdit): Edit[] {
  return [...edits.filter((e) => !(e.kind === "text" && e.runId === edit.runId)), edit];
}

/** Adds a replace/remove edit, replacing any earlier edit of the same image. */
export function putTargetEdit(edits: readonly Edit[], edit: TargetEdit): Edit[] {
  return [...edits.filter((e) => !("targetId" in e && e.targetId === edit.targetId)), edit];
}

export function removeEdit(edits: readonly Edit[], id: string): Edit[] {
  return edits.filter((e) => e.id !== id);
}

export function updateAddedRect(edits: readonly Edit[], id: string, rect: Rect): Edit[] {
  return edits.map((e) => (e.id === id && e.kind === "image-add" ? { ...e, rect } : e));
}

export function updateTextAdd(edits: readonly Edit[], id: string, change: TextAddChange): Edit[] {
  return edits.map((e) => (e.id === id && e.kind === "text-add" ? { ...e, ...change } : e));
}

/** Line spacing, as a multiple of the font size, shared by the preview and the PDF output. */
export const LINE_HEIGHT = 1.2;
/** How far below the top of a line its baseline sits, as a multiple of the font size. */
const BASELINE_DROP = 0.9;

/** Where pdf-lib should start drawing added text: the first line's baseline. */
export function textAddBaseline(edit: Pick<TextAddEdit, "origin" | "fontSize">): Point {
  return { x: edit.origin.x, y: edit.origin.y - edit.fontSize * BASELINE_DROP };
}

export function textEditFor(edits: readonly Edit[], runId: string): TextEdit | undefined {
  return edits.find((e): e is TextEdit => e.kind === "text" && e.runId === runId);
}

export function targetEditFor(edits: readonly Edit[], targetId: string): TargetEdit | undefined {
  return edits.find((e): e is TargetEdit => "targetId" in e && e.targetId === targetId);
}

export function pagesWithEdits(edits: readonly Edit[]): ReadonlySet<number> {
  return new Set(edits.map((e) => e.pageIndex));
}

/** The largest rect with the image's aspect ratio that fits in `box`, centred. */
export function fitContain(box: Rect, imageWidth: number, imageHeight: number): Rect {
  if (imageWidth <= 0 || imageHeight <= 0) return box;
  const scale = Math.min(box.width / imageWidth, box.height / imageHeight);
  const width = imageWidth * scale;
  const height = imageHeight * scale;
  return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height };
}

/** Like `fitContain`, for an image that must look upright on a page with /Rotate `rotate`. */
export function fitUpright(box: Rect, imageWidth: number, imageHeight: number, rotate: number): Rect {
  return isSideways(rotate) ? fitContain(box, imageHeight, imageWidth) : fitContain(box, imageWidth, imageHeight);
}

/** Scales a rect about its centre. */
export function scaleRect(rect: Rect, factor: number): Rect {
  const width = rect.width * factor;
  const height = rect.height * factor;
  return { x: rect.x + (rect.width - width) / 2, y: rect.y + (rect.height - height) / 2, width, height };
}
