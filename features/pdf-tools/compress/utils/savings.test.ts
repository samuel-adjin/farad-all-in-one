import { describe, expect, it } from "vitest";
import { compareSizes, compressedFileName } from "./savings";

describe("compareSizes", () => {
  it("reports the saving when the output is smaller", () => {
    expect(compareSizes(1000, 400)).toEqual({ keptOriginal: false, finalSize: 400, savedBytes: 600, savedPercent: 60 });
  });

  it("never rounds a saving up", () => {
    expect(compareSizes(1000, 999).savedPercent).toBe(0);
    expect(compareSizes(1000, 991).savedPercent).toBe(0);
    expect(compareSizes(1000, 989).savedPercent).toBe(1);
  });

  it("keeps the original when the output is not smaller", () => {
    expect(compareSizes(1000, 1000)).toEqual({ keptOriginal: true, finalSize: 1000, savedBytes: 0, savedPercent: 0 });
    expect(compareSizes(1000, 1500).keptOriginal).toBe(true);
  });
});

describe("compressedFileName", () => {
  it("adds a suffix and keeps the .pdf extension", () => {
    expect(compressedFileName("Report.PDF")).toBe("Report-compressed.pdf");
    expect(compressedFileName("a:b.pdf")).toBe("ab-compressed.pdf");
    expect(compressedFileName(".pdf")).toBe("document-compressed.pdf");
  });
});
