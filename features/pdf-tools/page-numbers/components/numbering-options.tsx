"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  LIMITS,
  POSITIONS,
  SIMPLE_FORMATS,
  type LabelPosition,
  type NumberingMode,
  type NumberingOptions,
  type OptionErrors,
} from "../utils/numbering";

type NumberingOptionsFormProps = {
  options: NumberingOptions;
  errors: OptionErrors;
  pageCount: number;
  onChange: (patch: Partial<NumberingOptions>) => void;
  onModeChange: (mode: NumberingMode) => void;
};

const MODES: readonly { value: NumberingMode; label: string; hint: string }[] = [
  { value: "simple", label: "Simple", hint: "1, 2, 3 or Page 1 of 9" },
  { value: "bates", label: "Bates", hint: "Prefix + padded number, e.g. ACME000001" },
];

const POSITION_LABELS: Record<LabelPosition, string> = {
  "top-left": "Top left",
  "top-center": "Top centre",
  "top-right": "Top right",
  "bottom-left": "Bottom left",
  "bottom-center": "Bottom centre",
  "bottom-right": "Bottom right",
};

const inputClass =
  "h-9 w-full rounded-md border border-input bg-card px-3 text-body text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

/** Empty input becomes NaN, which validation reports instead of silently using 0. */
const toNumber = (value: string) => (value.trim() === "" ? Number.NaN : Number(value));
const fromNumber = (value: number) => (Number.isNaN(value) ? "" : String(value));

export function NumberingOptionsForm({ options, errors, pageCount, onChange, onModeChange }: NumberingOptionsFormProps) {
  return (
    <div className="grid gap-5">
      <fieldset className="m-0 grid gap-2 border-0 p-0">
        <legend className="mb-2 text-label font-medium">Numbering style</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {MODES.map((mode) => (
            <label
              key={mode.value}
              className={cn(
                "flex cursor-pointer gap-3 rounded-md border p-3 has-focus-visible:ring-2 has-focus-visible:ring-ring",
                options.mode === mode.value ? "border-primary bg-accent" : "border-border bg-card",
              )}
            >
              <input
                type="radio"
                name="numbering-mode"
                value={mode.value}
                checked={options.mode === mode.value}
                onChange={() => onModeChange(mode.value)}
                className="mt-1 accent-primary"
              />
              <span className="grid">
                <span className="text-label font-medium">{mode.label}</span>
                <span className="text-body-sm text-muted-foreground">{mode.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {options.mode === "simple" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Format">
            {(id) => (
              <select
                id={id}
                className={inputClass}
                value={options.format}
                onChange={(event) => {
                  const format = SIMPLE_FORMATS.find((f) => f.value === event.target.value);
                  if (format) onChange({ format: format.value });
                }}
              >
                {SIMPLE_FORMATS.map((format) => (
                  <option key={format.value} value={format.value}>
                    {format.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <NumberField label="Start at" value={options.start} error={errors.start} min={0} onChange={(start) => onChange({ start })} />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Prefix" placeholder="ACME" value={options.prefix} error={errors.prefix} onChange={(prefix) => onChange({ prefix })} />
          <TextField label="Suffix (optional)" value={options.suffix} error={errors.suffix} onChange={(suffix) => onChange({ suffix })} />
          <NumberField label="Start at" value={options.start} error={errors.start} min={0} onChange={(start) => onChange({ start })} />
          <NumberField
            label="Digits"
            value={options.digits}
            error={errors.digits}
            min={LIMITS.digits.min}
            max={LIMITS.digits.max}
            onChange={(digits) => onChange({ digits })}
          />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
        <PositionPicker value={options.position} onChange={(position) => onChange({ position })} />
        <div className="grid content-start gap-4">
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-2 text-label font-medium">Pages to number</legend>
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label="From page"
                value={options.firstPage}
                min={1}
                max={pageCount}
                invalid={Boolean(errors.range)}
                onChange={(firstPage) => onChange({ firstPage })}
              />
              <NumberField
                label="To page"
                value={options.lastPage}
                min={1}
                max={pageCount}
                invalid={Boolean(errors.range)}
                onChange={(lastPage) => onChange({ lastPage })}
              />
            </div>
            {errors.range ? (
              <p role="alert" className="mt-1.5 mb-0 text-body-sm text-destructive">
                {errors.range}
              </p>
            ) : null}
          </fieldset>
          <NumberField
            label="Text size (pt)"
            value={options.fontSize}
            error={errors.fontSize}
            min={LIMITS.fontSize.min}
            max={LIMITS.fontSize.max}
            onChange={(fontSize) => onChange({ fontSize })}
          />
        </div>
      </div>
    </div>
  );
}

function PositionPicker({ value, onChange }: { value: LabelPosition; onChange: (position: LabelPosition) => void }) {
  const name = useId();
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="mb-2 text-label font-medium">Position</legend>
      {/* A tiny page: three spots along the top edge and three along the bottom. */}
      <div className="grid h-[136px] w-[104px] grid-cols-3 content-between rounded-md border border-border bg-card p-1.5 shadow-sm">
        {POSITIONS.map((position) => (
          <label
            key={position}
            title={POSITION_LABELS[position]}
            className="grid size-8 cursor-pointer place-items-center rounded-sm has-checked:bg-primary has-focus-visible:ring-2 has-focus-visible:ring-ring hover:bg-accent has-checked:hover:bg-primary"
          >
            <input
              type="radio"
              name={name}
              value={position}
              checked={value === position}
              onChange={() => onChange(position)}
              aria-label={POSITION_LABELS[position]}
              className="peer sr-only"
            />
            <span aria-hidden="true" className="h-1 w-4 rounded-full bg-muted-foreground peer-checked:bg-primary-foreground" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: (id: string, errorId?: string) => ReactNode }) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-body-sm font-medium">
        {label}
      </label>
      {children(id, errorId)}
      {error ? (
        <p id={errorId} className="m-0 text-body-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type NumberFieldProps = {
  label: string;
  value: number;
  error?: string;
  invalid?: boolean;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
};

function NumberField({ label, value, error, invalid, min, max, onChange }: NumberFieldProps) {
  return (
    <Field label={label} error={error}>
      {(id, errorId) => (
        <input
          id={id}
          type="number"
          inputMode="numeric"
          step={1}
          min={min}
          max={max}
          value={fromNumber(value)}
          aria-invalid={Boolean(error) || invalid || undefined}
          aria-describedby={errorId}
          onChange={(event) => onChange(toNumber(event.target.value))}
          className={cn(inputClass, "font-mono")}
        />
      )}
    </Field>
  );
}

type TextFieldProps = { label: string; value: string; placeholder?: string; error?: string; onChange: (value: string) => void };

function TextField({ label, value, placeholder, error, onChange }: TextFieldProps) {
  return (
    <Field label={label} error={error}>
      {(id, errorId) => (
        <input
          id={id}
          type="text"
          autoComplete="off"
          spellCheck={false}
          maxLength={LIMITS.affixLength + 5}
          placeholder={placeholder}
          value={value}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={errorId}
          onChange={(event) => onChange(event.target.value)}
          className={cn(inputClass, "font-mono")}
        />
      )}
    </Field>
  );
}
