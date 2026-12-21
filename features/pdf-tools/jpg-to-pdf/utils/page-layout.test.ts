import { describe, expect, it } from "vitest";
import { layoutPage } from "./page-layout";

describe("layoutPage", () => {
  it("sizes fit pages to the image at 96 pixels per inch, plus margins", () => {
    expect(layoutPage(960, 480, { pageSize: "fit", margin: "none" })).toEqual({
      pageWidth: 720,
      pageHeight: 360,
      box: { x: 0, y: 0, width: 720, height: 360 },
    });
    expect(layoutPage(96, 96, { pageSize: "fit", margin: "small" }).pageWidth).toBe(72 + 36);
  });

  it("caps fit pages at the PDF maximum page size", () => {
    const { pageWidth, pageHeight } = layoutPage(40_000, 20_000, { pageSize: "fit", margin: "none" });
    expect(pageWidth).toBeCloseTo(14_400);
    expect(pageHeight).toBeCloseTo(7_200);
  });

  it("centers images on fixed pages and turns landscape for wide images", () => {
    const portrait = layoutPage(1000, 2000, { pageSize: "letter", margin: "none" });
    expect([portrait.pageWidth, portrait.pageHeight]).toEqual([612, 792]);
    expect(portrait.box).toEqual({ x: 108, y: 0, width: 396, height: 792 });

    const landscape = layoutPage(4000, 3000, { pageSize: "a4", margin: "small" });
    expect([landscape.pageWidth, landscape.pageHeight]).toEqual([841.89, 595.28]);
    expect(landscape.box.height).toBeCloseTo(595.28 - 36);
    expect(landscape.box.x + landscape.box.width / 2).toBeCloseTo(841.89 / 2);
  });
});
