import { afterEach, describe, expect, it } from "vitest";
import { matchesAccept, setSharedFile, takeSharedFile } from "./shared-file-handoff";

const pdf = new File(["%PDF-"], "Report.PDF", { type: "application/pdf" });
const photo = new File(["x"], "photo.jpg", { type: "image/jpeg" });

afterEach(() => setSharedFile(null));

describe("matchesAccept", () => {
  it("matches extensions, exact types and wildcards", () => {
    expect(matchesAccept(pdf, "application/pdf,.pdf")).toBe(true);
    expect(matchesAccept({ name: "a.pdf", type: "" }, ".pdf")).toBe(true);
    expect(matchesAccept(photo, "image/*")).toBe(true);
    expect(matchesAccept(photo, "application/pdf,.pdf")).toBe(false);
    expect(matchesAccept(photo, undefined)).toBe(true);
  });
});

describe("takeSharedFile", () => {
  it("hands the file over once, only to a picker that accepts it", () => {
    setSharedFile(pdf);
    expect(takeSharedFile("image/*")).toBeNull();
    expect(takeSharedFile(".pdf")).toBe(pdf);
    expect(takeSharedFile(".pdf")).toBeNull();
  });
});
