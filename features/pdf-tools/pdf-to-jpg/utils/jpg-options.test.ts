import { describe, expect, it } from "vitest";
import { MAX_CANVAS_PIXELS, jpgFileName, renderScale } from "./jpg-options";

describe("jpgFileName", () => {
  it("pads page numbers to the page count's width", () => {
    expect(jpgFileName("report.pdf", 2, 12)).toBe("report-page-03.jpg");
    expect(jpgFileName("report.PDF", 0, 9)).toBe("report-page-1.jpg");
  });

  it("strips characters browsers reject and falls back when empty", () => {
    expect(jpgFileName('a:b*"c.pdf', 0, 1)).toBe("abc-page-1.jpg");
    expect(jpgFileName(".pdf", 0, 1)).toBe("page-page-1.jpg");
  });
});

describe("renderScale", () => {
  it("converts DPI to a PDF.js scale", () => {
    expect(renderScale(144, 612, 792)).toBe(2);
  });

  it("caps huge pages at the canvas pixel limit", () => {
    const scale = renderScale(300, 5000, 5000);
    expect(5000 * scale * 5000 * scale).toBeCloseTo(MAX_CANVAS_PIXELS, -2);
  });
});
