import type { Size } from "@/features/image-tools/shared/utils/canvas-encode";

export const KB = 1024;
export const TARGET_PRESETS_KB = [20, 50, 100, 200, 500] as const;

export type Dimensions = { width: number | null; height: number | null; keepRatio: boolean };

/**
 * The output size before any target-size shrinking. With the ratio kept, the
 * image fits inside the given box; otherwise it is stretched to it exactly.
 */
export function resolveSize(original: Size, { width, height, keepRatio }: Dimensions): Size {
  if (!width && !height) return original;
  if (!keepRatio && width && height) return { width, height };
  const ratio = original.width / original.height;
  if (width && height) {
    const scale = Math.min(width / original.width, height / original.height);
    return { width: Math.round(original.width * scale), height: Math.round(original.height * scale) };
  }
  if (width) return { width, height: Math.max(1, Math.round(width / ratio)) };
  return { width: Math.max(1, Math.round((height ?? original.height) * ratio)), height: height ?? original.height };
}

/** Parses a positive whole number from a text field, or null when empty or invalid. */
export function parsePositiveInt(value: string, max = 20000): number | null {
  if (!/^\d+$/.test(value.trim())) return null;
  const parsed = Number.parseInt(value, 10);
  return parsed > 0 && parsed <= max ? parsed : null;
}
