import { describe, expect, it } from "vitest";
import { detectLogoFormat } from "./image-signature";
import { defaultOptions, hasErrors, rotatedBounds, tilePositions, validateOptions, type WatermarkOptions } from "./watermark";

const opts = (patch: Partial<WatermarkOptions> = {}): WatermarkOptions => ({ ...defaultOptions(3), ...patch });

describe("validateOptions", () => {
  it("accepts the defaults", () => {
    expect(hasErrors(validateOptions(opts(), 3, false))).toBe(false);
  });

  it("reports empty, long and non-Latin text", () => {
    expect(validateOptions(opts({ text: "  " }), 3, false).text).toMatch(/Enter/);
    expect(validateOptions(opts({ text: "x".repeat(61) }), 3, false).text).toMatch(/60 characters/);
    expect(validateOptions(opts({ text: "機密" }), 3, false).text).toMatch(/basic punctuation/);
  });

  it("requires a logo only in logo mode", () => {
    expect(validateOptions(opts({ kind: "logo" }), 3, false).logo).toBeDefined();
    expect(hasErrors(validateOptions(opts({ kind: "logo", text: "" }), 3, true))).toBe(false);
  });

  it("checks opacity, size and page range", () => {
    const errors = validateOptions(opts({ opacity: 5, fontSize: Number.NaN, firstPage: 3, lastPage: 2 }), 3, false);
    expect(Object.keys(errors).sort()).toEqual(["fontSize", "opacity", "range"]);
    expect(validateOptions(opts({ lastPage: 4 }), 3, false).range).toMatch(/between 1 and 3/);
  });
});

describe("layout", () => {
  it("measures a rotated box", () => {
    expect(rotatedBounds(100, 20, 0)).toEqual({ width: 100, height: 20 });
    const turned = rotatedBounds(100, 20, 90);
    expect(turned.width).toBeCloseTo(20);
    expect(turned.height).toBeCloseTo(100);
  });

  it("covers the whole page with tiles", () => {
    const tiles = tilePositions(300, 400, 100, 50, 20);
    expect(tiles.length).toBeGreaterThan(6);
    expect(Math.min(...tiles.map((t) => t.y))).toBeLessThanOrEqual(50);
    expect(Math.max(...tiles.map((t) => t.y + 25))).toBeGreaterThanOrEqual(400);
    expect(Math.max(...tiles.map((t) => t.x + 50))).toBeGreaterThanOrEqual(300);
    // Every tile at least touches the page.
    for (const t of tiles) {
      expect(t.x + 50).toBeGreaterThan(0);
      expect(t.x - 50).toBeLessThan(300);
    }
  });
});

describe("detectLogoFormat", () => {
  it("reads magic bytes, not names", () => {
    expect(detectLogoFormat(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
    expect(detectLogoFormat(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpg");
    expect(detectLogoFormat(new TextEncoder().encode("GIF89a"))).toBeNull();
    expect(detectLogoFormat(new Uint8Array())).toBeNull();
  });
});
