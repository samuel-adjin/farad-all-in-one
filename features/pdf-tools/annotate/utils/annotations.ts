/**
 * The annotation model. Everything is stored in PDF user space so it can be
 * written straight into the page's /Annots as standard PDF annotations.
 */

import type { Point, Rect } from "@/features/pdf-tools/shared/utils/coords";

export type HighlightAnnotation = { kind: "highlight"; id: string; pageIndex: number; quads: Rect[]; color: string; text: string };
export type NoteAnnotation = { kind: "note"; id: string; pageIndex: number; point: Point; text: string; color: string };
export type InkAnnotation = { kind: "ink"; id: string; pageIndex: number; strokes: Point[][]; color: string; width: number };

export type Annotation = HighlightAnnotation | NoteAnnotation | InkAnnotation;

export type History = { past: readonly Annotation[][]; present: Annotation[]; future: readonly Annotation[][] };

export const EMPTY_HISTORY: History = { past: [], present: [], future: [] };

const MAX_HISTORY = 100;

export function commit(history: History, next: Annotation[]): History {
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

export function removeAnnotation(list: readonly Annotation[], id: string): Annotation[] {
  return list.filter((a) => a.id !== id);
}

export function updateNote(list: readonly Annotation[], id: string, change: Partial<Pick<NoteAnnotation, "text" | "point">>): Annotation[] {
  return list.map((a) => (a.id === id && a.kind === "note" ? { ...a, ...change } : a));
}

export function pagesWithAnnotations(list: readonly Annotation[]): ReadonlySet<number> {
  return new Set(list.map((a) => a.pageIndex));
}

export const HIGHLIGHT_COLORS = [
  { name: "Yellow", value: "#ffd400" },
  { name: "Green", value: "#5fd068" },
  { name: "Blue", value: "#5ab0ff" },
  { name: "Pink", value: "#ff7eb6" },
] as const;

export const PEN_COLORS = [
  { name: "Red", value: "#e5322d" },
  { name: "Blue", value: "#1f5fd6" },
  { name: "Black", value: "#111111" },
  { name: "Green", value: "#1e8a3c" },
] as const;

export const NOTE_COLOR = "#ffd400";

const ANNOTATION_LABELS = { highlight: "Highlight", note: "Comment", ink: "Drawing" } as const;

/** A short, screen-reader friendly description of an annotation. */
export function describeAnnotation(annotation: Annotation): string {
  const label = ANNOTATION_LABELS[annotation.kind];
  const text = annotation.kind === "ink" ? "" : annotation.text.trim();
  if (!text) return label;
  return `${label}: “${text.length > 40 ? `${text.slice(0, 40)}…` : text}”`;
}

/** Parses #rrggbb into 0–1 channels. Invalid input falls back to black. */
export function hexToRgb(hex: string): [number, number, number] {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) return [0, 0, 0];
  const n = Number.parseInt(match[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
