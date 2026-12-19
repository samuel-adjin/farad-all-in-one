import type { CSSProperties } from "react";
import { applyMatrix, rectToViewport, type Point, type Rect, type Viewport } from "./coords";

/** Positions a user-space rect on the page box as percentages, so no measuring is needed. */
export function placement(rect: Rect, viewport: Viewport): CSSProperties {
  const box = rectToViewport(rect, viewport.transform);
  return {
    left: `${(box.x / viewport.width) * 100}%`,
    top: `${(box.y / viewport.height) * 100}%`,
    width: `${(box.width / viewport.width) * 100}%`,
    height: `${(box.height / viewport.height) * 100}%`,
  };
}

/** Positions an overlay's top-left corner at a user-space point. */
export function anchor(point: Point, viewport: Viewport): CSSProperties {
  const [x, y] = applyMatrix(viewport.transform, point.x, point.y);
  return { left: `${(x / viewport.width) * 100}%`, top: `${(y / viewport.height) * 100}%` };
}
