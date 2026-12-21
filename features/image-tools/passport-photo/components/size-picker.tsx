"use client";

import { useId } from "react";
import {
  CUSTOM_SPEC_ID,
  PHOTO_SPECS,
  SPEC_GROUPS,
  specPixels,
  type CustomSizeInput,
  type CustomSizeResult,
  type PhotoSpec,
  type SizeUnit,
} from "../utils/photo-specs";

type SizePickerProps = {
  specId: string;
  spec: PhotoSpec;
  customSize: CustomSizeInput;
  customError: Extract<CustomSizeResult, { ok: false }> | null;
  onSpecChange: (id: string) => void;
  onCustomChange: (size: CustomSizeInput) => void;
};

const UNITS: readonly { value: SizeUnit; label: string }[] = [
  { value: "mm", label: "mm" },
  { value: "in", label: "inches" },
  { value: "px", label: "pixels" },
];

const fieldClass =
  "h-10 w-full rounded-md border border-input bg-card px-3 text-body outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

/** Preset sizes grouped by use, plus a custom width × height. */
export function SizePicker({ specId, spec, customSize, customError, onSpecChange, onCustomChange }: SizePickerProps) {
  const selectId = useId();
  const pixels = specPixels(spec);
  return (
    <div className="grid gap-3">
      <label htmlFor={selectId} className="grid gap-2">
        <span className="text-label font-medium">Photo size</span>
        <select id={selectId} value={specId} onChange={(event) => onSpecChange(event.target.value)} className={fieldClass}>
          {SPEC_GROUPS.map((group) => (
            <optgroup key={group} label={group}>
              {PHOTO_SPECS.filter((option) => option.group === group).map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          ))}
          <optgroup label="Other">
            <option value={CUSTOM_SPEC_ID}>Custom size…</option>
          </optgroup>
        </select>
      </label>
      {specId === CUSTOM_SPEC_ID ? (
        <CustomSizeFields value={customSize} error={customError} onChange={onCustomChange} />
      ) : null}
      <span className="font-mono text-body-sm text-muted-foreground">
        {pixels.width} × {pixels.height} px at {spec.dpi ?? 300} dpi
      </span>
    </div>
  );
}

type CustomSizeFieldsProps = {
  value: CustomSizeInput;
  error: Extract<CustomSizeResult, { ok: false }> | null;
  onChange: (size: CustomSizeInput) => void;
};

export function CustomSizeFields({ value, error, onChange }: CustomSizeFieldsProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const field = (name: "width" | "height" | "dpi", label: string) => (
    <label className="grid gap-1">
      <span className="text-body-sm font-medium">{label}</span>
      <input
        inputMode="decimal"
        value={value[name]}
        onChange={(event) => onChange({ ...value, [name]: event.target.value })}
        aria-invalid={error?.field === name || undefined}
        aria-describedby={error?.field === name ? errorId : undefined}
        className={fieldClass}
      />
    </label>
  );
  return (
    <fieldset className="grid gap-3 rounded-md border border-border p-3">
      <legend className="px-1 text-body-sm font-medium">Custom size</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {field("width", "Width")}
        {field("height", "Height")}
        <label className="grid gap-1">
          <span className="text-body-sm font-medium">Unit</span>
          <select
            value={value.unit}
            onChange={(event) => {
              const unit = UNITS.find((option) => option.value === event.target.value)?.value;
              if (unit) onChange({ ...value, unit });
            }}
            className={fieldClass}
          >
            {UNITS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        {field("dpi", "Resolution (dpi)")}
      </div>
      {error ? (
        <p id={errorId} role="alert" className="m-0 text-body-sm text-destructive">
          {error.message}
        </p>
      ) : null}
    </fieldset>
  );
}
