import { describe, expect, it } from "vitest";
import {
  cropRect,
  getPhotoSpec,
  parseCustomSpec,
  PHOTO_SPECS,
  printPixels,
  PRINT_SHEET_PX,
  sheetLayout,
  specPixels,
} from "./photo-specs";

describe("photo specs", () => {
  it("converts sizes to 300 dpi pixels", () => {
    expect(specPixels(getPhotoSpec("us"))).toEqual({ width: 600, height: 600 });
    expect(specPixels(getPhotoSpec("uk-eu"))).toEqual({ width: 413, height: 531 });
  });

  it("makes DV lottery photos 600 × 600 px with a 240 KB limit", () => {
    const spec = getPhotoSpec("dv-lottery");
    expect(specPixels(spec)).toEqual({ width: 600, height: 600 });
    expect(spec.maxKb).toBe(240);
  });

  it("has unique ids and sensible head geometry", () => {
    expect(new Set(PHOTO_SPECS.map((spec) => spec.id)).size).toBe(PHOTO_SPECS.length);
    for (const spec of PHOTO_SPECS) {
      expect(spec.headRatio[0]).toBeLessThan(spec.headRatio[1]);
      expect(spec.eyeLine[1]).toBeLessThan(1);
    }
  });

  it("falls back to the first spec for unknown ids", () => {
    expect(getPhotoSpec("nowhere").id).toBe("us");
  });
});

describe("parseCustomSpec", () => {
  it("accepts millimetres", () => {
    const result = parseCustomSpec({ width: "35", height: "45", unit: "mm", dpi: "300" });
    expect(result.ok && specPixels(result.spec)).toEqual({ width: 413, height: 531 });
  });

  it("accepts inches with a decimal comma", () => {
    const result = parseCustomSpec({ width: "2", height: "2,5", unit: "in", dpi: "300" });
    expect(result.ok && specPixels(result.spec)).toEqual({ width: 600, height: 750 });
  });

  it("keeps exact pixel sizes at any dpi, and prints at true size", () => {
    const result = parseCustomSpec({ width: "600", height: "800", unit: "px", dpi: "600" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(specPixels(result.spec)).toEqual({ width: 600, height: 800 });
    expect(printPixels(result.spec)).toEqual({ width: 300, height: 400 });
  });

  it("rejects out-of-range or missing values with a field", () => {
    expect(parseCustomSpec({ width: "5", height: "45", unit: "mm", dpi: "300" })).toMatchObject({ ok: false, field: "width" });
    expect(parseCustomSpec({ width: "35", height: "", unit: "mm", dpi: "300" })).toMatchObject({ ok: false, field: "height" });
    expect(parseCustomSpec({ width: "600", height: "600", unit: "px", dpi: "10" })).toMatchObject({ ok: false, field: "dpi" });
    expect(parseCustomSpec({ width: "abc", height: "600", unit: "px", dpi: "300" })).toMatchObject({ ok: false, field: "width" });
  });
});

describe("cropRect", () => {
  const image = { width: 2000, height: 1000 };

  it("covers the frame at zoom 1, centred", () => {
    const rect = cropRect(image, 1, { zoom: 1, offsetX: 0, offsetY: 0 });
    expect(rect).toMatchObject({ x: 500, y: 0, width: 1000, height: 1000 });
  });

  it("zooms in around the centre", () => {
    const rect = cropRect(image, 1, { zoom: 2, offsetX: 0, offsetY: 0 });
    expect(rect).toMatchObject({ x: 750, y: 250, width: 500, height: 500 });
  });

  it("clamps offsets so the frame stays inside the photo", () => {
    const rect = cropRect(image, 1, { zoom: 1, offsetX: 0.9, offsetY: -0.9 });
    expect(rect.x).toBe(1000);
    expect(rect.y).toBe(0);
    expect(rect.crop.offsetX).toBe(0.25);
  });
});

describe("sheetLayout", () => {
  it("fits 2 × 2 in photos on 4 × 6 in paper", () => {
    expect(sheetLayout({ width: 600, height: 600 }, PRINT_SHEET_PX, 0)).toEqual({ columns: 3, rows: 2, count: 6 });
  });
  it("fits 35 × 45 mm photos on 4 × 6 in paper", () => {
    expect(sheetLayout({ width: 413, height: 531 }, PRINT_SHEET_PX, 0).count).toBe(8);
  });
});
