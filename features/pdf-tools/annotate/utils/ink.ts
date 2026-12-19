import type { Point, Rect } from "@/features/pdf-tools/shared/utils/coords";

/**
 * Drops points closer than `tolerance` to the last kept one, so a stroke
 * stays small in the file. The final point is always kept so the line ends
 * where the pen lifted.
 */
export function thinStroke(points: readonly Point[], tolerance: number): Point[] {
  const [first, ...rest] = points;
  if (!first) return [];
  const kept: Point[] = [first];
  for (const point of rest) {
    const last = kept[kept.length - 1];
    if (Math.hypot(point.x - last.x, point.y - last.y) >= tolerance) kept.push(point);
  }
  const end = points[points.length - 1];
  if (points.length > 1 && kept[kept.length - 1] !== end) kept.push(end);
  return kept;
}

/** Bounds of all strokes, grown by `padding` on each side (half the line width, so caps aren't clipped). */
export function strokesBounds(strokes: readonly (readonly Point[])[], padding = 0): Rect {
  const points = strokes.flat();
  if (points.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x = Math.min(...xs) - padding;
  const y = Math.min(...ys) - padding;
  return { x, y, width: Math.max(...xs) + padding - x, height: Math.max(...ys) + padding - y };
}

/** An SVG path for a stroke in viewport coordinates. */
export function strokePath(points: readonly { x: number; y: number }[]): string {
  const [first, ...rest] = points;
  if (!first) return "";
  // A single tap still shows as a dot.
  if (rest.length === 0) return `M${first.x} ${first.y}l0.01 0`;
  return `M${first.x} ${first.y}${rest.map((p) => `L${p.x} ${p.y}`).join("")}`;
}
