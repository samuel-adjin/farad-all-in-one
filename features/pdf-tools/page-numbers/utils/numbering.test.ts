import { describe, expect, it } from "vitest";
import { defaultOptions, formatLabel, hasErrors, validateOptions, type NumberingOptions } from "./numbering";

const opts = (patch: Partial<NumberingOptions> = {}): NumberingOptions => ({ ...defaultOptions(5), ...patch });

describe("formatLabel", () => {
  it("formats simple styles with totals based on the numbered range", () => {
    expect(formatLabel(opts(), 0)).toBe("1");
    expect(formatLabel(opts({ format: "page-n" }), 2)).toBe("Page 3");
    expect(formatLabel(opts({ format: "page-n-of-total" }), 4)).toBe("Page 5 of 5");
    expect(formatLabel(opts({ format: "n-slash-total", firstPage: 2, start: 1 }), 1)).toBe("1 / 4");
  });

  it("pads Bates numbers and adds prefix and suffix", () => {
    const bates = opts({ mode: "bates", prefix: "ACME", suffix: "-C", digits: 6, start: 42 });
    expect(formatLabel(bates, 0)).toBe("ACME000042-C");
    expect(formatLabel(bates, 1)).toBe("ACME000043-C");
    expect(formatLabel(opts({ mode: "bates", digits: 2, start: 1234 }), 0)).toBe("1234");
  });

  it("skips pages outside the range", () => {
    const ranged = opts({ firstPage: 2, lastPage: 3, start: 10 });
    expect(formatLabel(ranged, 0)).toBeNull();
    expect(formatLabel(ranged, 1)).toBe("10");
    expect(formatLabel(ranged, 2)).toBe("11");
    expect(formatLabel(ranged, 3)).toBeNull();
  });
});

describe("validateOptions", () => {
  it("accepts the defaults", () => {
    expect(hasErrors(validateOptions(opts(), 5))).toBe(false);
  });

  it("reports bad numbers, ranges and characters", () => {
    expect(validateOptions(opts({ start: Number.NaN }), 5).start).toBeDefined();
    expect(validateOptions(opts({ start: -1 }), 5).start).toBeDefined();
    expect(validateOptions(opts({ fontSize: 40 }), 5).fontSize).toBeDefined();
    expect(validateOptions(opts({ firstPage: 4, lastPage: 2 }), 5).range).toBeDefined();
    expect(validateOptions(opts({ lastPage: 6 }), 5).range).toBeDefined();
    const bates = validateOptions(opts({ mode: "bates", digits: 11, prefix: "Café", suffix: "x".repeat(21) }), 5);
    expect(Object.keys(bates).sort()).toEqual(["digits", "prefix", "suffix"]);
  });

  it("ignores Bates fields in simple mode", () => {
    expect(hasErrors(validateOptions(opts({ prefix: "Café", digits: 0 }), 5))).toBe(false);
  });
});
