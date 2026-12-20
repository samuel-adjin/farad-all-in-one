import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makeFormPdf, makePdf } from "@/test/fixtures/pdf";
import { humanizeFieldName, readFormFields } from "./form-fields";

describe("humanizeFieldName", () => {
  it("tidies snake, kebab and camel case and drops the parent path", () => {
    expect(humanizeFieldName("applicant.first_name")).toBe("First name");
    expect(humanizeFieldName("dateOfBirth")).toBe("Date of birth");
    expect(humanizeFieldName("zip-code")).toBe("Zip code");
  });
});

describe("readFormFields", () => {
  it("returns no fields for a PDF without a form", async () => {
    const reading = await readFormFields(await PDFDocument.load(await makePdf(1)));
    expect(reading).toEqual({ fields: [], values: {}, hasXfa: false });
  });

  it("reads each fillable field with its page, position, label and value, in reading order", async () => {
    const { fields, values, hasXfa } = await readFormFields(await PDFDocument.load(await makeFormPdf()));
    expect(hasXfa).toBe(false);
    expect(fields.map((f) => [f.name, f.kind])).toEqual([
      ["applicant.full_name", "text"],
      ["notes", "text"],
      ["agree", "checkbox"],
      ["plan", "radio"],
      ["country", "dropdown"],
      ["signature", "signature"],
    ]);

    const name = fields[0];
    expect(name).toMatchObject({ label: "Full name", required: true, maxLength: 40, multiline: false });
    expect(name?.widgets).toEqual([{ pageIndex: 0, rect: { x: 19.5, y: 339.5, width: 201, height: 21 }, option: undefined }]);
    expect(fields[1]).toMatchObject({ label: "Notes", multiline: true });
    expect(fields[3]?.widgets.map((w) => w.option)).toEqual(["Basic", "Plus"]);
    expect(fields[4]?.options).toEqual(["Canada", "Mexico"]);
    expect(fields[5]?.widgets[0]).toMatchObject({ pageIndex: 1, rect: { x: 20, y: 40, width: 200, height: 40 } });

    // Read-only fields are left alone; signature fields have no value.
    expect(values).toEqual({ "applicant.full_name": "", notes: "", agree: false, plan: "", country: "" });
  });
});
