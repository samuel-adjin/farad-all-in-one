export { formatBytes } from "@/lib/format";

export function formatPages(count: number): string {
  return `${count} ${count === 1 ? "page" : "pages"}`;
}

export function pluralFiles(count: number): string {
  return `${count} ${count === 1 ? "file" : "files"}`;
}

/** Strips characters that browsers reject in a download name and enforces .pdf. */
export function toPdfFileName(input: string, fallback = "merged.pdf"): string {
  const cleaned = input.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "").trim();
  if (!cleaned) return fallback;
  return /\.pdf$/i.test(cleaned) ? cleaned : `${cleaned}.pdf`;
}
