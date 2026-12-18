import { describe, expect, it } from "vitest";
import { formatBytes, formatPages, pluralFiles, toPdfFileName } from "./format";

describe("format helpers", () => {
  it("formats sizes", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(184 * 1024)).toBe("184 KB");
    expect(formatBytes(25 * 1024 * 1024)).toBe("25 MB");
    expect(formatBytes(1.94 * 1024 * 1024)).toBe("1.9 MB");
  });
  it("pluralizes", () => {
    expect(formatPages(1)).toBe("1 page");
    expect(pluralFiles(4)).toBe("4 files");
  });
  it("makes safe .pdf file names", () => {
    expect(toPdfFileName("Q3 pack")).toBe("Q3 pack.pdf");
    expect(toPdfFileName("a/b:c.PDF")).toBe("abc.PDF");
    expect(toPdfFileName("   ")).toBe("merged.pdf");
  });
});
