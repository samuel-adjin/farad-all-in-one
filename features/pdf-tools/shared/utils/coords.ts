/**
 * Geometry between PDF user space (points, origin bottom-left, unrotated) and
 * the rendered page (CSS pixels, origin top-left, page /Rotate applied).
 * Edits are always stored in user space so pdf-lib can draw them directly.
 */

/** PDF matrix [a b c d e f]: x' = a·x + c·y + e, y' = b·x + d·y + f. */
export type Matrix = readonly [number, number, number, number, number, number];
export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; width: number; height: number };
/** `view` is the visible page box [x0, y0, x1, y1]; `rotate` is the page's /Rotate. */
export type PageGeometry = { view: readonly [number, number, number, number]; rotate: number };
export type Viewport = { width: number; height: number; transform: Matrix };

export const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

export function normalizeRotation(angle: number): 0 | 90 | 180 | 270 {
  const r = (((Math.round(angle / 90) * 90) % 360) + 360) % 360;
  return r === 90 || r === 180 || r === 270 ? r : 0;
}

/** Same transform PDF.js uses for its page viewports, so overlays line up with renders. */
export function viewportOf({ view, rotate }: PageGeometry, scale = 1): Viewport {
  const [x0, y0, x1, y1] = view;
  const centerX = (x0 + x1) / 2;
  const centerY = (y0 + y1) / 2;
  const [a, b, c, d] = {
    0: [1, 0, 0, -1],
    90: [0, 1, 1, 0],
    180: [-1, 0, 0, 1],
    270: [0, -1, -1, 0],
  }[normalizeRotation(rotate)];
  const sideways = a === 0;
  const offsetX = Math.abs(sideways ? centerY - y0 : centerX - x0) * scale;
  const offsetY = Math.abs(sideways ? centerX - x0 : centerY - y0) * scale;
  const width = (sideways ? y1 - y0 : x1 - x0) * scale;
  const height = (sideways ? x1 - x0 : y1 - y0) * scale;
  return {
    width,
    height,
    transform: [
      a * scale,
      b * scale,
      c * scale,
      d * scale,
      offsetX - a * scale * centerX - c * scale * centerY,
      offsetY - b * scale * centerX - d * scale * centerY,
    ],
  };
}

export function applyMatrix(m: Matrix, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

/** The matrix that applies `inner` first, then `outer` (how a `cm` operator updates the CTM). */
export function compose(outer: Matrix, inner: Matrix): Matrix {
  return [
    outer[0] * inner[0] + outer[2] * inner[1],
    outer[1] * inner[0] + outer[3] * inner[1],
    outer[0] * inner[2] + outer[2] * inner[3],
    outer[1] * inner[2] + outer[3] * inner[3],
    outer[0] * inner[4] + outer[2] * inner[5] + outer[4],
    outer[1] * inner[4] + outer[3] * inner[5] + outer[5],
  ];
}

function boundsOf(points: readonly (readonly [number, number])[]): Rect {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** Axis-aligned bounds of the unit square under `m` (where images are painted). */
export function unitSquareBounds(m: Matrix): Rect {
  return boundsOf([applyMatrix(m, 0, 0), applyMatrix(m, 1, 0), applyMatrix(m, 0, 1), applyMatrix(m, 1, 1)]);
}

/** A user-space rect as a top-left based rect on the rendered page. */
export function rectToViewport(rect: Rect, m: Matrix): Rect {
  const { x, y, width, height } = rect;
  return boundsOf([
    applyMatrix(m, x, y),
    applyMatrix(m, x + width, y),
    applyMatrix(m, x, y + height),
    applyMatrix(m, x + width, y + height),
  ]);
}

/** Converts a movement on the rendered page into a movement in user space. */
export function deltaToPdf(dx: number, dy: number, m: Matrix): [number, number] {
  const det = m[0] * m[3] - m[1] * m[2];
  if (det === 0) return [0, 0];
  return [(m[3] * dx - m[2] * dy) / det, (-m[1] * dx + m[0] * dy) / det];
}

/** Converts a point on the rendered page (viewport units) to user space. */
export function pointToPdf(x: number, y: number, m: Matrix): Point {
  const [px, py] = deltaToPdf(x - m[4], y - m[5], m);
  return { x: px, y: py };
}

/** Keeps a point inside the page box. */
export function clampPoint(point: Point, { view }: PageGeometry): Point {
  const [x0, y0, x1, y1] = view;
  return { x: Math.min(Math.max(point.x, x0), x1), y: Math.min(Math.max(point.y, y0), y1) };
}

/** Keeps a rect inside the page box, shrinking it only if it is larger than the page. */
export function clampToPage(rect: Rect, { view }: PageGeometry): Rect {
  const [x0, y0, x1, y1] = view;
  const width = Math.min(rect.width, x1 - x0);
  const height = Math.min(rect.height, y1 - y0);
  return {
    x: Math.min(Math.max(rect.x, x0), x1 - width),
    y: Math.min(Math.max(rect.y, y0), y1 - height),
    width,
    height,
  };
}

/** True when the page shows sideways, so on-screen width runs along user-space y. */
export const isSideways = (rotate: number) => normalizeRotation(rotate) % 180 !== 0;

/**
 * Where to draw an image so it fills `rect` and looks upright on a page with
 * /Rotate `rotate`. pdf-lib rotates counter-clockwise about (x, y), and the
 * viewer turns the page clockwise, so rotating by the page's own angle cancels out.
 */
export function uprightPlacement(rect: Rect, rotate: number) {
  const angle = normalizeRotation(rotate);
  const { x, y, width, height } = rect;
  switch (angle) {
    case 90:
      return { x: x + width, y, width: height, height: width, angle };
    case 180:
      return { x: x + width, y: y + height, width, height, angle };
    case 270:
      return { x, y: y + height, width: height, height: width, angle };
    default:
      return { x, y, width, height, angle };
  }
}
