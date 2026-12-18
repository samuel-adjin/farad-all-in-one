/**
 * Pure helpers for the page sequence that defines the merged output.
 * The sequence holds every page of every readable file; excluded pages stay
 * in place so users can restore them without losing their arrangement.
 */

export type PageRef = {
  id: string;
  fileId: string;
  pageIndex: number;
  included: boolean;
};

export const pageId = (fileId: string, pageIndex: number) => `${fileId}:${pageIndex}`;

export function pagesForFile(fileId: string, pageCount: number): PageRef[] {
  return Array.from({ length: pageCount }, (_, pageIndex) => ({
    id: pageId(fileId, pageIndex),
    fileId,
    pageIndex,
    included: true,
  }));
}

/** A, B, …, Z, AA, AB, … — short labels that tie pages to their file. */
export function fileTag(index: number): string {
  let tag = "";
  let n = index;
  do {
    tag = String.fromCharCode(65 + (n % 26)) + tag;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return tag;
}

/** The lowest tag index not used by any current file, so tags stay short. */
export function nextTagIndex(used: Iterable<number>): number {
  const taken = new Set(used);
  let index = 0;
  while (taken.has(index)) index += 1;
  return index;
}

/**
 * Groups pages by the given file order. Within a file, pages keep their
 * current relative order and their included flags.
 */
export function regroupByFiles(pages: readonly PageRef[], fileOrder: readonly string[]): PageRef[] {
  const rank = new Map(fileOrder.map((id, index) => [id, index]));
  return pages
    .filter((p) => rank.has(p.fileId))
    .map((page, position) => ({ page, position }))
    .sort((a, b) => (rank.get(a.page.fileId) ?? 0) - (rank.get(b.page.fileId) ?? 0) || a.position - b.position)
    .map(({ page }) => page);
}

/** True when pages of different files are interleaved, i.e. regrouping would change the order. */
export function isInterleaved(pages: readonly PageRef[], fileOrder: readonly string[]): boolean {
  const grouped = regroupByFiles(pages, fileOrder);
  return grouped.some((page, index) => page.id !== pages[index]?.id);
}

/** True when the sequence differs from "every page, file by file, in original order". */
export function isCustomized(pages: readonly PageRef[], fileOrder: readonly string[]): boolean {
  const rank = new Map(fileOrder.map((id, index) => [id, index]));
  return pages.some((page, index) => {
    if (!page.included) return true;
    const prev = pages[index - 1];
    if (!prev) return page.pageIndex !== 0;
    if (prev.fileId === page.fileId) return page.pageIndex !== prev.pageIndex + 1;
    return page.pageIndex !== 0 || (rank.get(prev.fileId) ?? 0) > (rank.get(page.fileId) ?? 0);
  });
}

export function movePage(pages: readonly PageRef[], from: number, to: number): PageRef[] {
  if (from === to || from < 0 || to < 0 || from >= pages.length || to >= pages.length) return [...pages];
  const next = [...pages];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function togglePage(pages: readonly PageRef[], id: string): PageRef[] {
  return pages.map((p) => (p.id === id ? { ...p, included: !p.included } : p));
}

/** Restores every page, file by file, in original order. */
export function resetPages(pages: readonly PageRef[], fileOrder: readonly string[]): PageRef[] {
  return regroupByFiles(
    [...pages].sort((a, b) => a.pageIndex - b.pageIndex).map((p) => ({ ...p, included: true })),
    fileOrder,
  );
}
