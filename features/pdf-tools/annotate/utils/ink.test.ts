import { describe, expect, it } from "vitest";
import { strokePath, strokesBounds, thinStroke } from "./ink";

describe("thinStroke", () => {
  it("drops points closer than the tolerance but keeps the end", () => {
    const points = [
      { x: 0, y: 0 },
      { x: 0.2, y: 0 },
      { x: 1, y: 0 },
      { x: 1.1, y: 0 },
    ];
    expect(thinStroke(points, 0.75)).toEqual([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1.1, y: 0 }]);
  });

  it("handles empty and single-point strokes", () => {
    expect(thinStroke([], 1)).toEqual([]);
    expect(thinStroke([{ x: 3, y: 4 }], 1)).toEqual([{ x: 3, y: 4 }]);
  });
});

describe("strokesBounds", () => {
  it("covers every stroke plus padding", () => {
    const bounds = strokesBounds([[{ x: 10, y: 10 }, { x: 20, y: 5 }], [{ x: 0, y: 30 }]], 1);
    expect(bounds).toEqual({ x: -1, y: 4, width: 22, height: 27 });
  });
});

describe("strokePath", () => {
  it("draws a line, and a dot for a single tap", () => {
    expect(strokePath([{ x: 1, y: 2 }, { x: 3, y: 4 }])).toBe("M1 2L3 4");
    expect(strokePath([{ x: 1, y: 2 }])).toBe("M1 2l0.01 0");
    expect(strokePath([])).toBe("");
  });
});
