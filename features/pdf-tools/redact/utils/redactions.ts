/**
 * The redaction model. Areas are stored in PDF user space, the same space the
 * page is rendered from, so they line up exactly when burned into the page.
 */

import type { Rect } from "@/features/pdf-tools/shared/utils/coords";
import type { SearchOptions } from "./find-text";

export type BoxRedaction = { kind: "box"; id: string; pageIndex: number; rect: Rect };
/** One search match. `term` and `options` are the search; `text` is the matched text. */
export type MatchRedaction = {
  kind: "match";
  id: string;
  pageIndex: number;
  rect: Rect;
  term: string;
  options: SearchOptions;
  text: string;
};

export type Redaction = BoxRedaction | MatchRedaction;

export type History = { past: readonly Redaction[][]; present: Redaction[]; future: readonly Redaction[][] };

export const EMPTY_HISTORY: History = { past: [], present: [], future: [] };

const MAX_HISTORY = 100;

export function commit(history: History, next: Redaction[]): History {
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

export function removeRedaction(list: readonly Redaction[], id: string): Redaction[] {
  return list.filter((r) => r.id !== id);
}

export function updateBox(list: readonly Redaction[], id: string, rect: Rect): Redaction[] {
  return list.map((r) => (r.id === id && r.kind === "box" ? { ...r, rect } : r));
}

export function pagesWithRedactions(list: readonly Redaction[]): ReadonlySet<number> {
  return new Set(list.map((r) => r.pageIndex));
}

/** Redaction areas grouped by page, for writing the output. */
export function rectsByPage(list: readonly Redaction[]): ReadonlyMap<number, Rect[]> {
  const pages = new Map<number, Rect[]>();
  for (const r of list) pages.set(r.pageIndex, [...(pages.get(r.pageIndex) ?? []), r.rect]);
  return pages;
}

export type SearchTerm = { term: string; options: SearchOptions };

/** Distinct searches, so the output can be checked for leftovers. */
export function searchTerms(list: readonly Redaction[]): SearchTerm[] {
  const terms = new Map<string, SearchTerm>();
  for (const r of list) {
    if (r.kind !== "match") continue;
    const key = `${r.options.matchCase ? 1 : 0}${r.options.wholeWord ? 1 : 0}${r.term}`;
    terms.set(key, { term: r.term, options: r.options });
  }
  return [...terms.values()];
}

/** True when the same match (same page and area) is already redacted. */
export function hasMatch(list: readonly Redaction[], pageIndex: number, rect: Rect): boolean {
  const near = (a: number, b: number) => Math.abs(a - b) < 0.5;
  return list.some(
    (r) =>
      r.pageIndex === pageIndex &&
      near(r.rect.x, rect.x) &&
      near(r.rect.y, rect.y) &&
      near(r.rect.width, rect.width) &&
      near(r.rect.height, rect.height),
  );
}

/** A short, screen-reader friendly description. */
export function describeRedaction(redaction: Redaction): string {
  if (redaction.kind === "box") return "Box";
  const text = redaction.text.length > 40 ? `${redaction.text.slice(0, 40)}…` : redaction.text;
  return `“${text}”`;
}
