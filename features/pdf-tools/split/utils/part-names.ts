import { toPdfFileName } from "@/features/pdf-tools/shared/utils/format";

/** Builds a download name such as "report-pages-1-3.pdf" from zero-based page indexes. */
export function partFileName(sourceName: string, pages: readonly number[]): string {
  const base = toPdfFileName(sourceName, "document.pdf").replace(/\.pdf$/i, "");
  const first = (pages[0] ?? 0) + 1;
  const last = (pages[pages.length - 1] ?? 0) + 1;
  const contiguous = pages.every((page, i) => i === 0 || page === (pages[i - 1] ?? 0) + 1);

  if (pages.length === 1) return `${base}-page-${first}.pdf`;
  if (contiguous) return `${base}-pages-${first}-${last}.pdf`;
  return `${base}-${pages.length}-pages.pdf`;
}
