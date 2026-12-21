/** PDF points are 1/72 inch, so a render scale of DPI / 72 gives that resolution. */
export type JpgQuality = "standard" | "high";

export type JpgPreset = { label: string; detail: string; dpi: number; quality: number };

export const JPG_PRESETS: Record<JpgQuality, JpgPreset> = {
  standard: { label: "Standard", detail: "150 DPI · smaller files", dpi: 150, quality: 0.85 },
  high: { label: "High", detail: "300 DPI · sharp for print", dpi: 300, quality: 0.92 },
};

export const JPG_QUALITIES: readonly JpgQuality[] = ["standard", "high"];

/**
 * Browsers cap canvas area (Safari near 16.7M pixels), so very large pages
 * render at a lower scale instead of failing.
 */
export const MAX_CANVAS_PIXELS = 16_000_000;

export function renderScale(dpi: number, pageWidth: number, pageHeight: number): number {
  const scale = dpi / 72;
  const pixels = pageWidth * scale * pageHeight * scale;
  return pixels > MAX_CANVAS_PIXELS ? Math.sqrt(MAX_CANVAS_PIXELS / (pageWidth * pageHeight)) : scale;
}

/** "report.pdf", page 3 of 12 → "report-page-03.jpg"; zero-padded so files sort in order. */
export function jpgFileName(pdfName: string, pageIndex: number, pageCount: number): string {
  const base = pdfName.replace(/\.pdf$/i, "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "").trim() || "page";
  const digits = String(pageCount).length;
  return `${base}-page-${String(pageIndex + 1).padStart(digits, "0")}.jpg`;
}
