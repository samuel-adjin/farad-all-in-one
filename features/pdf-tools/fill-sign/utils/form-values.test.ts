import { describe, expect, it } from "vitest";
import type { FormField } from "./form-fields";
import { changedValues, countFilled, filledFileName, sameValue, textProblem, widgetsOnPage } from "./form-values";

const field = (name: string, kind: FormField["kind"], pageIndex = 0): FormField => ({
  name,
  label: name,
  kind,
  widgets: [{ pageIndex, rect: { x: 0, y: 0, width: 10, height: 10 } }],
  options: [],
  multiline: false,
  multiSelect: false,
  required: false,
});

const fields = [field("name", "text"), field("agree", "checkbox"), field("tags", "list", 1), field("sig", "signature", 1)];

describe("form values", () => {
  it("compares list values by content", () => {
    expect(sameValue(["a", "b"], ["a", "b"])).toBe(true);
    expect(sameValue(["a"], ["b"])).toBe(false);
    expect(sameValue("a", "a")).toBe(true);
  });

  it("keeps only the fields that changed", () => {
    const initial = { name: "", agree: false, tags: ["x"] };
    expect(changedValues(fields, initial, { name: "Ada", agree: false, tags: ["x"] })).toEqual({ name: "Ada" });
    expect(changedValues(fields, initial, initial)).toEqual({});
  });

  it("counts filled fields, leaving out signature fields", () => {
    expect(countFilled(fields, { name: "  ", agree: true, tags: ["x"] })).toEqual({ filled: 2, total: 3 });
  });

  it("flags characters standard fonts can't show, but allows line breaks", () => {
    expect(textProblem("Line one\nLine two")).toBeNull();
    expect(textProblem("名前")).toMatch(/can’t be added/);
    expect(textProblem(true)).toBeNull();
  });

  it("lists the widgets on a page", () => {
    expect(widgetsOnPage(fields, 1).map((w) => w.field.name)).toEqual(["tags", "sig"]);
  });

  it("names the output after the original", () => {
    expect(filledFileName("Lease.PDF")).toBe("Lease-filled.pdf");
    expect(filledFileName(".pdf")).toBe("document-filled.pdf");
  });
});
