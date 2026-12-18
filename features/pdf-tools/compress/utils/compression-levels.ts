export type CompressionLevel = "basic" | "strong" | "extreme";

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
