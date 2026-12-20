"use client";

import { useEffect, useId, useRef, type CSSProperties } from "react";
import { Signature } from "lucide-react";
import type { PageGeometry, Viewport } from "@/features/pdf-tools/shared/utils/coords";
import { placement as placementStyle } from "@/features/pdf-tools/shared/utils/overlay-style";
import { cn } from "@/lib/utils";
import type { FillSignController } from "../hooks/use-fill-sign";
import { widgetsOnPage, type PageWidget } from "../utils/form-values";

type FormOverlayProps = { fill: FillSignController; geometry: PageGeometry; viewport: Viewport };

// The page is always white paper, so field text is black in both themes.
const FIELD_CLASS =
  "size-full min-w-0 rounded-[2px] border border-primary/50 bg-primary/10 px-[0.3em] text-black outline-none hover:border-primary focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive aria-invalid:bg-destructive/10";
/** Text scales with the field's height (cqh), within readable limits. */
const LINE_TEXT: CSSProperties = { fontFamily: "Helvetica, Arial, sans-serif", fontSize: "clamp(6px, 62cqh, 15px)", lineHeight: 1.1 };
const BLOCK_TEXT: CSSProperties = { fontFamily: "Helvetica, Arial, sans-serif", fontSize: "11px", lineHeight: 1.25 };

/**
 * The form's fields as real inputs laid over the page image, so they can be
 * filled with the keyboard, screen readers and autofill like any web form.
 */
export function FormOverlay({ fill, geometry, viewport }: FormOverlayProps) {
  const groupId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const widgets = widgetsOnPage(fill.fields, fill.sign.pageIndex);
  const { focusTarget, clearFocusTarget } = fill;

  // Focus a field picked from the list once its page has rendered.
  useEffect(() => {
    if (!focusTarget) return;
    const target = Array.from(containerRef.current?.querySelectorAll<HTMLElement>("[data-field]") ?? []).find(
      (element) => element.dataset.field === focusTarget,
    );
    if (!target) return;
    target.focus();
    clearFocusTarget();
  }, [focusTarget, clearFocusTarget, widgets.length]);

  if (widgets.length === 0) return null;

  return (
    <div ref={containerRef} className="pointer-events-none absolute inset-0">
      {widgets.map((item) => (
        <div
          key={`${item.field.name}-${item.widgetIndex}`}
          className="pointer-events-auto absolute"
          style={{ ...placementStyle(item.widget.rect, viewport), containerType: "size" }}
        >
          <FieldInput item={item} fill={fill} geometry={geometry} radioName={`${groupId}-${item.field.name}`} />
        </div>
      ))}
    </div>
  );
}

type FieldInputProps = { item: PageWidget; fill: FillSignController; geometry: PageGeometry; radioName: string };

function FieldInput({ item, fill, geometry, radioName }: FieldInputProps) {
  const { field, widget, widgetIndex } = item;
  const value = fill.values[field.name];
  const problem = fill.problems.get(field.name);
  // Only the first widget is the focus target, so a field picked from the list lands in one place.
  const target = widgetIndex === 0 ? field.name : undefined;
  const common = {
    "data-field": target,
    "aria-required": field.required || undefined,
  };

  switch (field.kind) {
    case "text": {
      const text = typeof value === "string" ? value : "";
      const props = {
        ...common,
        "aria-label": field.label,
        "aria-invalid": problem ? true : undefined,
        title: problem ?? field.label,
        value: text,
        maxLength: field.maxLength,
        onChange: (event: { target: { value: string } }) => fill.setValue(field.name, event.target.value),
      };
      return field.multiline ? (
        <textarea {...props} className={cn(FIELD_CLASS, "resize-none py-[0.2em]")} style={BLOCK_TEXT} />
      ) : (
        <input {...props} type="text" autoComplete="off" className={FIELD_CLASS} style={LINE_TEXT} />
      );
    }
    case "checkbox":
      return (
        <input
          {...common}
          type="checkbox"
          aria-label={field.label}
          checked={value === true}
          onChange={(event) => fill.setValue(field.name, event.target.checked)}
          className="m-0 size-full cursor-pointer accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        />
      );
    case "radio":
      return (
        <input
          {...common}
          type="radio"
          name={radioName}
          aria-label={`${field.label}: ${widget.option ?? ""}`}
          checked={value === widget.option}
          onChange={() => fill.setValue(field.name, widget.option ?? "")}
          className="m-0 size-full cursor-pointer accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        />
      );
    case "dropdown":
      return (
        <select
          {...common}
          aria-label={field.label}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => fill.setValue(field.name, event.target.value)}
          className={cn(FIELD_CLASS, "cursor-pointer py-0")}
          style={LINE_TEXT}
        >
          <option value="">—</option>
          {field.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      );
    case "list":
      return (
        <select
          {...common}
          aria-label={field.label}
          multiple
          value={Array.isArray(value) ? [...value] : []}
          onChange={(event) => {
            const chosen = Array.from(event.target.selectedOptions, (option) => option.value);
            fill.setValue(field.name, field.multiSelect ? chosen : chosen.slice(-1));
          }}
          className={cn(FIELD_CLASS, "py-0")}
          style={BLOCK_TEXT}
        >
          {field.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      );
    case "signature": {
      const ready = fill.sign.signature !== null;
      return (
        <button
          {...common}
          type="button"
          aria-label={ready ? `Sign here: ${field.label}` : `${field.label}. Create your signature first, then sign here.`}
          aria-disabled={!ready}
          onClick={() => {
            if (ready) fill.signField(widget, geometry);
          }}
          className={cn(FIELD_CLASS, "flex cursor-pointer items-center justify-center gap-1 overflow-hidden font-sans font-medium text-primary aria-disabled:cursor-not-allowed")}
          style={LINE_TEXT}
        >
          <Signature className="size-[1.1em] shrink-0" aria-hidden="true" strokeWidth={1.75} />
          <span className="truncate">Sign here</span>
        </button>
      );
    }
  }
}
