import { unsupportedChars } from "@/features/pdf-tools/shared/utils/font-match";
import type { FieldValue, FieldWidget, FormField, FormValues } from "./form-fields";

export function sameValue(a: FieldValue | undefined, b: FieldValue | undefined): boolean {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, index) => item === b[index]);
  return a === b;
}

/** Only fields the person changed are written, so untouched fields keep their original look. */
export function changedValues(fields: readonly FormField[], initial: FormValues, values: FormValues): FormValues {
  const changed: Record<string, FieldValue> = {};
  for (const field of fields) {
    const value = values[field.name];
    if (value !== undefined && !sameValue(value, initial[field.name])) changed[field.name] = value;
  }
  return changed;
}

export function isFilled(value: FieldValue | undefined): boolean {
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.length > 0;
  return value === true;
}

/** Signature fields are signed with a placement, so they aren't counted here. */
export function countFilled(fields: readonly FormField[], values: FormValues): { filled: number; total: number } {
  const fillable = fields.filter((field) => field.kind !== "signature");
  return { filled: fillable.filter((field) => isFilled(values[field.name])).length, total: fillable.length };
}

/** Why a typed value can't be written with standard PDF fonts, or null when it can. */
export function textProblem(value: FieldValue | undefined): string | null {
  if (typeof value !== "string") return null;
  const bad = unsupportedChars(value.replace(/\r?\n/g, ""));
  return bad.length ? `These characters can’t be added: ${bad.join(" ")}` : null;
}

export type PageWidget = { field: FormField; widget: FieldWidget; widgetIndex: number };

export function widgetsOnPage(fields: readonly FormField[], pageIndex: number): PageWidget[] {
  return fields.flatMap((field) =>
    field.widgets.flatMap((widget, widgetIndex) => (widget.pageIndex === pageIndex ? [{ field, widget, widgetIndex }] : [])),
  );
}

export function pagesWithFields(fields: readonly FormField[]): ReadonlySet<number> {
  return new Set(fields.flatMap((field) => field.widgets.map((widget) => widget.pageIndex)));
}

export function filledFileName(name: string): string {
  const base = name.replace(/\.pdf$/i, "") || "document";
  return `${base}-filled.pdf`;
}
