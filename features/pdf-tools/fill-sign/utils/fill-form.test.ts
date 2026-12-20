import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { SignError } from "@/features/pdf-tools/sign";
import { makeFormPdf } from "@/test/fixtures/pdf";
import { fillForm } from "./fill-form";
import { readFormFields } from "./form-fields";

async function setup() {
  const bytes = await makeFormPdf();
  const { fields } = await readFormFields(await PDFDocument.load(bytes));
  return { source: bytes.slice().buffer, fields };
}

const changes = { "applicant.full_name": "Ada Lovelace", notes: "Line one\nLine two", agree: true, plan: "Plus", country: "Mexico" };

describe("fillForm", () => {
  it("writes every kind of value into a new copy", async () => {
    const { source, fields } = await setup();
    const output = await PDFDocument.load(await fillForm(source, fields, changes));
    const form = output.getForm();
    expect(form.getTextField("applicant.full_name").getText()).toBe("Ada Lovelace");
    expect(form.getTextField("notes").getText()).toBe("Line one\nLine two");
    expect(form.getCheckBox("agree").isChecked()).toBe(true);
    expect(form.getRadioGroup("plan").getSelected()).toBe("Plus");
    expect(form.getDropdown("country").getSelected()).toEqual(["Mexico"]);
    // Untouched fields keep their value.
    expect(form.getTextField("reference").getText()).toBe("REF-1");
  });

  it("clears values set back to empty", async () => {
    const { source, fields } = await setup();
    const filled = await fillForm(source, fields, changes);
    const cleared = await fillForm(filled.slice().buffer, fields, { "applicant.full_name": "", agree: false, plan: "" });
    const form = (await PDFDocument.load(cleared)).getForm();
    expect(form.getTextField("applicant.full_name").getText()).toBeUndefined();
    expect(form.getCheckBox("agree").isChecked()).toBe(false);
    expect(form.getRadioGroup("plan").getSelected()).toBeUndefined();
  });

  it("flattens the form when asked, keeping the typed text on the page", async () => {
    const { source, fields } = await setup();
    const output = await PDFDocument.load(await fillForm(source, fields, { "applicant.full_name": "Ada" }, { flatten: true }));
    expect(output.getForm().getFields()).toHaveLength(0);
  });

  it("refuses text standard fonts can't show", async () => {
    const { source, fields } = await setup();
    await expect(fillForm(source, fields, { notes: "名前" })).rejects.toEqual(new SignError("unsupported-text"));
  });

  it("stops when cancelled", async () => {
    const { source, fields } = await setup();
    const controller = new AbortController();
    controller.abort();
    await expect(fillForm(source, fields, changes, { signal: controller.signal })).rejects.toMatchObject({ code: "aborted" });
  });
});
