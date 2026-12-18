import { describe, expect, it } from "vitest";
import { NO_ROTATIONS, changedCount, normalizeAngle, rotateAll, rotateBy, rotationOf } from "./rotation";

describe("normalizeAngle", () => {
  it.each([
    [0, 0],
    [90, 90],
    [360, 0],
    [450, 90],
    [-90, 270],
    [-450, 270],
    [89, 90],
    [720, 0],
  ])("%i → %i", (input, expected) => {
    expect(normalizeAngle(input)).toBe(expected);
  });
});

describe("rotateBy / rotateAll", () => {
  it("tracks only changed pages and drops full turns", () => {
    let r = rotateBy(NO_ROTATIONS, 2, 90);
    expect(rotationOf(r, 2)).toBe(90);
    expect(changedCount(r)).toBe(1);
    r = rotateBy(r, 2, -90);
    expect(changedCount(r)).toBe(0);
    r = rotateBy(r, 0, -90);
    expect(rotationOf(r, 0)).toBe(270);
  });

  it("rotates every page relative to its own rotation without mutating input", () => {
    const start = rotateBy(NO_ROTATIONS, 1, 90);
    const all = rotateAll(start, 3, 90);
    expect([0, 1, 2].map((i) => rotationOf(all, i))).toEqual([90, 180, 90]);
    expect(changedCount(start)).toBe(1);
    expect(changedCount(rotateAll(all, 3, 270))).toBe(1);
  });
});
