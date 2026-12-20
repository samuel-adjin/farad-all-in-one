/**
 * Writes form values into a copy of the PDF with pdf-lib. Signatures and
 * other placements are stamped afterwards by the signing step.
 */

import { SignError } from "@/features/pdf-tools/sign";
import { loadDocument, loadPdfLib } from "@/features/pdf-tools/shared/utils/pdf-document";
import type { FormField, FormValues } from "./form-fields";
import { textProblem } from "./form-values";

type FillOptions = { flatten?: boolean; signal?: AbortSignal };

/** `values` holds only the fields to change; see `changedValues`. */
export async function fillForm(
  source: ArrayBuffer,
  fields: readonly FormField[],
  values: FormValues,
  { flatten = false, signal }: FillOptions = {},
): Promise<Uint8Array> {
  const { StandardFonts, PDFName, PDFCheckBox, PDFDropdown, PDFOptionList, PDFRadioGroup, PDFTextField } = await loadPdfLib();
  const throwIfAborted = () => {
    if (signal?.aborted) throw new SignError("aborted");
  };
  throwIfAborted();

  const loaded = await loadDocument(source);
  if (loaded.status !== "ready") throw new SignError(loaded.status);
  const { doc } = loaded;
  const form = doc.getForm();

  for (const field of fields) {
    const value = values[field.name];
    if (value === undefined) continue;
    const target = form.getFieldMaybe(field.name);
    if (!target) continue;

    if (target instanceof PDFTextField && typeof value === "string") {
      if (textProblem(value)) throw new SignError("unsupported-text");
      const max = target.getMaxLength();
      const text = max === undefined ? value : value.slice(0, max);
      target.setText(text === "" ? undefined : text);
    } else if (target instanceof PDFCheckBox && typeof value === "boolean") {
      if (value) target.check();
      else target.uncheck();
    } else if ((target instanceof PDFRadioGroup || target instanceof PDFDropdown) && typeof value === "string") {
      if (value) target.select(value);
      else target.clear();
    } else if (target instanceof PDFOptionList && Array.isArray(value)) {
      if (value.length) target.select([...value]);
      else target.clear();
    }
  }
  throwIfAborted();

  // XFA data would override the AcroForm values in readers that support it, hiding what was typed.
  if (form.hasXFA()) form.deleteXFA();
  form.updateFieldAppearances(await doc.embedFont(StandardFonts.Helvetica));
  if (flatten) {
    // A field with no appearance (typically an unsigned signature field) has nothing to flatten
    // and makes pdf-lib's flatten() and removeField() throw, so it is unlinked by hand.
    // Placed signatures are stamped afterwards, so nothing visible is lost.
    for (const field of form.getFields()) {
      const widgets = field.acroField.getWidgets();
      if (widgets.every((widget) => widget.AP()?.has(PDFName.of("N")) ?? false)) continue;
      for (const widget of widgets) {
        const ref = doc.context.getObjectRef(widget.dict);
        if (ref) for (const page of doc.getPages()) page.node.removeAnnot(ref);
      }
      form.acroForm.removeField(field.acroField);
    }
    form.flatten();
  }

  throwIfAborted();
  const output = await doc.save();
  throwIfAborted();
  return output;
}
