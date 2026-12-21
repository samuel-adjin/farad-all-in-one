export type ErrorCorrection = "L" | "M" | "Q" | "H";

export type QrOptions = {
  /** Output width in pixels for the PNG. */
  size: number;
  errorCorrection: ErrorCorrection;
};

export type QrImages = {
  pngDataUrl: string;
  svgDataUrl: string;
};

// Black on white with a 4-module quiet zone is what scanners handle most reliably.
const COLORS = { dark: "#000000", light: "#ffffff" };
const MARGIN = 4;

export async function generateQr(text: string, options: QrOptions): Promise<QrImages> {
  // Lazy-loaded so the encoder only ships to people who use the tool.
  const QRCode = await import("qrcode");
  const shared = { errorCorrectionLevel: options.errorCorrection, margin: MARGIN, color: COLORS };

  const [pngDataUrl, svg] = await Promise.all([
    QRCode.toDataURL(text, { ...shared, type: "image/png", width: options.size }),
    QRCode.toString(text, { ...shared, type: "svg", width: options.size }),
  ]);

  return { pngDataUrl, svgDataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` };
}

/** File name from the link's host, e.g. "qr-example-com". */
export function qrFileBaseName(url: string): string {
  const host = new URL(url).hostname.replace(/^www\./, "");
  const slug = host.replace(/[^a-z\d]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
  return slug ? `qr-${slug}` : "qr-code";
}
