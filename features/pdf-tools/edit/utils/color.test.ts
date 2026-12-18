import { describe, expect, it } from "vitest";
import { dominantColor, hexToRgb01, rgbToHex, sampleCoverColor } from "./color";

describe("colour helpers", () => {
  it("converts between hex and channels", () => {
    expect(rgbToHex(255, 128, 0)).toBe("#ff8000");
    expect(hexToRgb01("#ff0000")).toEqual({ r: 1, g: 0, b: 0 });
    expect(hexToRgb01("red")).toEqual({ r: 0, g: 0, b: 0 });
  });

  it("picks the most common colour and ignores transparent pixels", () => {
    const px = (r: number, g: number, b: number, a = 255) => [r, g, b, a];
    const data = [...px(250, 250, 240), ...px(251, 249, 241), ...px(0, 0, 0), ...px(10, 10, 10, 0), ...px(10, 10, 10, 0)];
    expect(dominantColor(data)).toBe(rgbToHex(250.5, 249.5, 240.5));
    expect(dominantColor([])).toBe("#ffffff");
  });

  it("falls back to white without a rendered preview", () => {
    expect(sampleCoverColor(null, { x: 0, y: 0, width: 10, height: 10 }, 100)).toBe("#ffffff");
  });
});
