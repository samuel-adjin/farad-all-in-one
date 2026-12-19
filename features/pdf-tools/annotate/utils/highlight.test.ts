import { describe, expect, it } from "vitest";
import type { TextRun } from "@/features/pdf-tools/shared/utils/page-objects";
import { highlightArea, lineArea, rectBetween } from "./highlight";

// 10 characters over 100pt, so each character is 10pt wide.
const run = (id: string, text: string, y: number): TextRun => ({
  id,
  text,
  baseline: { x: 0, y: y + 3 },
  fontSize: 12,
  font: "Helvetica",
  rect: { x: 0, y, width: text.length * 10, height: 14 },
});

const top = run("a", "Hello big world", 100);
const bottom = run("b", "Second line", 80);

describe("highlightArea", () => {
  it("widens a drag to the whole words it touches", () => {
    // From the middle of "Hello" (x=25) into "big" (x=75).
    const area = highlightArea({ x: 25, y: 102, width: 50, height: 6 }, [top]);
    expect(area).toEqual({ quads: [{ x: 0, y: 100, width: 90, height: 14 }], text: "Hello big" });
  });

  it("covers every line crossed, top to bottom", () => {
    const area = highlightArea({ x: 0, y: 82, width: 200, height: 25 }, [bottom, top]);
    expect(area?.text).toBe("Hello big world Second line");
    expect(area?.quads.map((q) => q.y)).toEqual([100, 80]);
  });

  it("ignores a line the drag barely grazes", () => {
    const area = highlightArea({ x: 0, y: 112, width: 100, height: 20 }, [top]);
    expect(area).toEqual({ quads: [{ x: 0, y: 112, width: 100, height: 20 }], text: "" });
  });

  it("falls back to the dragged box where there is no text", () => {
    const drag = { x: 10, y: 10, width: 50, height: 30 };
    expect(highlightArea(drag, [])).toEqual({ quads: [drag], text: "" });
  });

  it("treats a tiny drag on an empty page as a stray click", () => {
    expect(highlightArea({ x: 10, y: 10, width: 2, height: 30 }, [])).toBeNull();
  });

  it("skips gaps between words", () => {
    // x=55 is the space between "Hello" and "big".
    expect(highlightArea({ x: 51, y: 102, width: 3, height: 6 }, [top])).toBeNull();
  });
});

describe("lineArea and rectBetween", () => {
  it("highlights a whole line", () => {
    expect(lineArea(top)).toEqual({ quads: [top.rect], text: "Hello big world" });
  });

  it("normalises corners in any order", () => {
    expect(rectBetween({ x: 50, y: 10 }, { x: 20, y: 40 })).toEqual({ x: 20, y: 10, width: 30, height: 30 });
  });
});
