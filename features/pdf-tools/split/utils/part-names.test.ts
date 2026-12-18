import { describe, expect, it } from "vitest";
import { partFileName } from "./part-names";

describe("partFileName", () => {
  it("names single pages, runs and scattered selections", () => {
    expect(partFileName("report.pdf", [4])).toBe("report-page-5.pdf");
    expect(partFileName("report.PDF", [0, 1, 2])).toBe("report-pages-1-3.pdf");
    expect(partFileName("report.pdf", [0, 3, 7])).toBe("report-3-pages.pdf");
  });

  it("strips characters browsers reject", () => {
    expect(partFileName('a:b*"c.pdf', [0])).toBe("abc-page-1.pdf");
  });
});
