import { describe, expect, it } from "vitest";
import { inkBounds, padBounds } from "./signature-image";

/** RGBA pixels with alpha set at the given points. */
function pixels(width: number, height: number, ink: [number, number, number][]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (const [x, y, alpha] of ink) data[(y * width + x) * 4 + 3] = alpha;
  return data;
}

describe("inkBounds", () => {
  it("finds the box around visible ink", () => {
    expect(inkBounds(pixels(10, 10, [[2, 3, 255], [6, 7, 200]]), 10, 10)).toEqual({ x: 2, y: 3, width: 5, height: 5 });
  });

  it("ignores faint antialiasing fuzz", () => {
    expect(inkBounds(pixels(10, 10, [[4, 4, 255], [0, 0, 3]]), 10, 10)).toEqual({ x: 4, y: 4, width: 1, height: 1 });
  });

  it("returns null for an empty pad", () => {
    expect(inkBounds(pixels(4, 4, []), 4, 4)).toBeNull();
  });
});

describe("padBounds", () => {
  it("adds a margin but stays inside the canvas", () => {
    expect(padBounds({ x: 2, y: 2, width: 4, height: 4 }, 5, 10, 8)).toEqual({ x: 0, y: 0, width: 10, height: 8 });
    expect(padBounds({ x: 10, y: 10, width: 4, height: 4 }, 2, 100, 100)).toEqual({ x: 8, y: 8, width: 8, height: 8 });
  });
});
