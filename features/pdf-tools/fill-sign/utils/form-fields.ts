/**
 * Reads a PDF's interactive (AcroForm) fields with pdf-lib into a plain list
 * the UI can lay over the page. Positions stay in PDF user space, like the
 * signing placements, so the same viewport maths positions both.
 */

import type { PDFDocument, PDFField, PDFWidgetAnnotation } from "pdf-lib";
import type { Rect } from "@/features/pdf-tools/shared/utils/coords";
import { loadPdfLib } from "@/features/pdf-tools/shared/utils/pdf-document";

export type FieldKind = "text" | "checkbox" | "radio" | "dropdown" | "list" | "signature";
/** One place a field shows on a page. Radio buttons have one widget per option. */
export type FieldWidget = { pageIndex: number; rect: Rect; option?: string };
export type FieldValue = string | boolean | readonly string[];
export type FormValues = Readonly<Record<string, FieldValue>>;

export type FormField = {
  /** Fully qualified field name; unique in the form. */
  name: string;
  /** What to call the field: its tooltip (/TU) when it has one, else a tidied name. */
  label: string;
  kind: FieldKind;
  widgets: FieldWidget[];
  options: string[];
  multiline: boolean;
  multiSelect: boolean;
  maxLength?: number;
  required: boolean;
};

export type FormReading = { fields: FormField[]; values: FormValues; hasXfa: boolean };

/** "first_name" or "firstName" → "First name". */
export function humanizeFieldName(name: string): string {
  const last = name.split(".").at(-1) ?? name;
  const words = last
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : name;
}

function normalizeRect({ x, y, width, height }: Rect): Rect {
  return {
    x: Math.min(x, x + width),
    y: Math.min(y, y + height),
    width: Math.abs(width),
    height: Math.abs(height),
  };
}

/** Top-to-bottom, then left-to-right, page by page: the order people fill a form in. */
export function compareFields(a: FormField, b: FormField): number {
  const [wa, wb] = [a.widgets[0], b.widgets[0]];
  if (!wa || !wb) return 0;
  if (wa.pageIndex !== wb.pageIndex) return wa.pageIndex - wb.pageIndex;
  const topA = wa.rect.y + wa.rect.height;
  const topB = wb.rect.y + wb.rect.height;
  // Fields within a couple of points of each other count as the same row.
  if (Math.abs(topA - topB) > 2) return topB - topA;
  return wa.rect.x - wb.rect.x;
}

export async function readFormFields(doc: PDFDocument): Promise<FormReading> {
  const lib = await loadPdfLib();
  const form = doc.getForm();
  const pages = doc.getPages();
  const pageIndexByRef = new Map(pages.map((page, index) => [page.ref.toString(), index]));

  // Widgets usually name their page (/P); when they don't, find the page that lists them.
  const pageOf = (widget: PDFWidgetAnnotation): number => {
    const named = widget.P();
    const index = named ? pageIndexByRef.get(named.toString()) : undefined;
    if (index !== undefined) return index;
    const ref = doc.context.getObjectRef(widget.dict)?.toString();
    if (!ref) return -1;
    return pages.findIndex((page) => page.node.Annots()?.asArray().some((annot) => annot.toString() === ref) ?? false);
  };

  const labelOf = (field: PDFField): string => {
    const tooltip = field.acroField.dict.lookup(lib.PDFName.of("TU"));
    const text = tooltip instanceof lib.PDFString || tooltip instanceof lib.PDFHexString ? tooltip.decodeText().trim() : "";
    return text || humanizeFieldName(field.getName());
  };

  const fields: FormField[] = [];
  const values: Record<string, FieldValue> = {};

  for (const field of form.getFields()) {
    // A malformed field is skipped rather than failing the whole form.
    try {
      if (field.isReadOnly()) continue;
      const name = field.getName();
      const base = { name, label: labelOf(field), options: [] as string[], multiline: false, multiSelect: false, required: field.isRequired() };
      let entry: FormField;

      if (field instanceof lib.PDFTextField) {
        entry = { ...base, kind: "text", widgets: [], multiline: field.isMultiline(), maxLength: field.getMaxLength() };
        values[name] = field.getText() ?? "";
      } else if (field instanceof lib.PDFCheckBox) {
        entry = { ...base, kind: "checkbox", widgets: [] };
        values[name] = field.isChecked();
      } else if (field instanceof lib.PDFRadioGroup) {
        entry = { ...base, kind: "radio", widgets: [], options: field.getOptions() };
        values[name] = field.getSelected() ?? "";
      } else if (field instanceof lib.PDFDropdown) {
        const selected = field.getSelected()[0] ?? "";
        const options = field.getOptions();
        entry = { ...base, kind: "dropdown", widgets: [], options: selected && !options.includes(selected) ? [selected, ...options] : options };
        values[name] = selected;
      } else if (field instanceof lib.PDFOptionList) {
        entry = { ...base, kind: "list", widgets: [], options: field.getOptions(), multiSelect: field.isMultiselect() };
        values[name] = field.getSelected();
      } else if (field instanceof lib.PDFSignature) {
        entry = { ...base, kind: "signature", widgets: [] };
      } else {
        // Push buttons run scripts; there's nothing to fill.
        continue;
      }

      const widgets = field.acroField.getWidgets();
      entry.widgets = widgets
        .map((widget, index) => ({
          pageIndex: pageOf(widget),
          rect: normalizeRect(widget.getRectangle()),
          // Radio widgets line up with the group's options, one each.
          option:
            entry.kind === "radio"
              ? (widgets.length === entry.options.length ? entry.options[index] : widget.getOnValue()?.decodeText())
              : undefined,
        }))
        .filter((widget) => widget.pageIndex >= 0 && widget.rect.width > 0 && widget.rect.height > 0);
      if (entry.kind === "radio") entry.options = [...new Set(entry.widgets.flatMap((w) => (w.option ? [w.option] : [])))];

      if (entry.widgets.length === 0) {
        delete values[name];
        continue;
      }
      fields.push(entry);
    } catch {
      delete values[field.getName()];
    }
  }

  return { fields: fields.sort(compareFields), values, hasXfa: form.hasXFA() };
}
