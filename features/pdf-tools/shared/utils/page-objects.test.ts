import { describe, expect, it } from "vitest";
import { buildTextRuns, findImageBoxes, type RawTextItem } from "./page-objects";

const item = (str: string, x: number, y: number, width: number, size = 12, fontName = "f1"): RawTextItem => ({
  str,
  transform: [size, 0, 0, size, x, y],
  width,
  fontName,
});

const fonts = () => ({ name: "ABCDEF+Arial-BoldMT", family: "sans-serif" });

describe("buildTextRuns", () => {
  it("joins items on one baseline and inserts spaces at gaps", () => {
    const runs = buildTextRuns([item("Invoice", 10, 700, 40), item("total", 54, 700, 28), item("$40", 82, 700, 18)], fonts, 0);
    expect(runs).toHaveLength(1);
    expect(runs[0]).toMatchObject({ id: "p0-t0", text: "Invoice total$40", fontSize: 12, font: "HelveticaBold" });
    expect(runs[0]?.baseline).toEqual({ x: 10, y: 700 });
    expect(runs[0]?.rect.width).toBeCloseTo(91);
    expect(runs[0]?.rect.y).toBeLessThan(700);
  });

  it("splits lines, fonts and far-apart columns", () => {
    const runs = buildTextRuns(
      [item("One", 10, 700, 20), item("Two", 10, 680, 20), item("Bold", 32, 680, 20, 12, "f2"), item("Far", 300, 680, 20, 12, "f2")],
      fonts,
      2,
    );
    expect(runs.map((r) => r.text)).toEqual(["One", "Two", "Bold", "Far"]);
    expect(runs[3]?.id).toBe("p2-t3");
  });

  it("skips rotated, empty and whitespace-only text", () => {
    const rotated: RawTextItem = { str: "Side", transform: [0, 12, -12, 0, 10, 10], width: 20, fontName: "f1" };
    expect(buildTextRuns([rotated, item("", 0, 0, 0), item("   ", 0, 0, 10)], fonts, 0)).toEqual([]);
  });
});

const OPS = {
  save: 10,
  restore: 11,
  transform: 12,
  paintImageXObject: 85,
  paintInlineImageXObject: 86,
  paintImageMaskXObject: 83,
  paintFormXObjectBegin: 74,
  paintFormXObjectEnd: 75,
};

describe("findImageBoxes", () => {
  it("tracks the transform through save/restore and forms", () => {
    const fn = [
      OPS.save,
      OPS.transform,
      OPS.paintImageXObject,
      OPS.restore,
      OPS.paintFormXObjectBegin,
      OPS.transform,
      OPS.paintInlineImageXObject,
      OPS.paintFormXObjectEnd,
      OPS.transform,
      OPS.paintImageXObject,
    ];
    const args = [
      null,
      [100, 0, 0, 50, 10, 20],
      ["img1"],
      null,
      [[1, 0, 0, 1, 200, 0], null],
      [40, 0, 0, 40, 0, 0],
      [{}],
      null,
      [1, 0, 0, 1, 0, 0],
      ["tiny"],
    ];
    expect(findImageBoxes(fn, args, OPS, 1)).toEqual([
      { id: "p1-i0", rect: { x: 10, y: 20, width: 100, height: 50 } },
      { id: "p1-i1", rect: { x: 200, y: 0, width: 40, height: 40 } },
    ]);
  });

  it("accepts typed-array matrices", () => {
    const boxes = findImageBoxes([OPS.transform, OPS.paintImageXObject], [new Float32Array([20, 0, 0, 20, 5, 5]), []], OPS, 0);
    expect(boxes[0]?.rect).toEqual({ x: 5, y: 5, width: 20, height: 20 });
  });
});
