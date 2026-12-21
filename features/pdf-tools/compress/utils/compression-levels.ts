export type CompressionLevel = "basic" | "strong" | "extreme";

export type RasterSpec = { dpi: number; jpegQuality: number };

type LevelSpec = {
  label: string;
  hint: string;
  /** Lossless levels keep text, links and forms; raster levels redraw pages as images. */
  keepsText: boolean;
  dpi?: number;
  jpegQuality?: number;
};

export const COMPRESSION_LEVELS: Record<CompressionLevel, LevelSpec> = {
  basic: { label: "Basic", hint: "Lossless · text stays selectable", keepsText: true },
  strong: { label: "Strong", hint: "Smaller · good for email", keepsText: false, dpi: 150, jpegQuality: 0.7 },
  extreme: { label: "Extreme", hint: "Smallest · lower image quality", keepsText: false, dpi: 96, jpegQuality: 0.55 },
};

export const LEVEL_ORDER: readonly CompressionLevel[] = ["basic", "strong", "extreme"];

/** Raster settings tried in order, best quality first, when compressing to a target size. */
export const TARGET_LADDER: readonly RasterSpec[] = [
  { dpi: 150, jpegQuality: 0.7 },
  { dpi: 120, jpegQuality: 0.6 },
  { dpi: 96, jpegQuality: 0.5 },
  { dpi: 72, jpegQuality: 0.4 },
  { dpi: 60, jpegQuality: 0.3 },
  { dpi: 48, jpegQuality: 0.25 },
];
