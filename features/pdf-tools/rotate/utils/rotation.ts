/** Pure helpers for the page rotations a user has chosen. */

export type QuarterTurn = 0 | 90 | 180 | 270;

/** Rotation added on top of each page's original, keyed by zero-based page index. Unchanged pages are absent. */
export type Rotations = ReadonlyMap<number, Exclude<QuarterTurn, 0>>;

export const NO_ROTATIONS: Rotations = new Map();

/** Snaps any angle (negative, over 360, or off-axis) to the nearest quarter turn in 0–270. */
export function normalizeAngle(angle: number): QuarterTurn {
  const quarter = (((Math.round(angle / 90) % 4) + 4) % 4) as 0 | 1 | 2 | 3;
  return ([0, 90, 180, 270] as const)[quarter];
}

export function rotationOf(rotations: Rotations, index: number): QuarterTurn {
  return rotations.get(index) ?? 0;
}

function withRotation(next: Map<number, Exclude<QuarterTurn, 0>>, index: number, angle: QuarterTurn) {
  if (angle === 0) next.delete(index);
  else next.set(index, angle);
}

export function rotateBy(rotations: Rotations, index: number, delta: number): Rotations {
  const next = new Map(rotations);
  withRotation(next, index, normalizeAngle(rotationOf(rotations, index) + delta));
  return next;
}

export function rotateAll(rotations: Rotations, pageCount: number, delta: number): Rotations {
  const next = new Map(rotations);
  for (let index = 0; index < pageCount; index++) {
    withRotation(next, index, normalizeAngle(rotationOf(rotations, index) + delta));
  }
  return next;
}

export const changedCount = (rotations: Rotations) => rotations.size;
