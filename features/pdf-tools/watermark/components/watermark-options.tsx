"use client";

import { useId, useRef, type ReactNode } from "react";
import { ImageUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";
import type { WatermarkLogoFile } from "../hooks/use-watermark";
import {
  COLORS,
  LIMITS,
  ROTATIONS,
  type OptionErrors,
  type WatermarkColor,
  type WatermarkKind,
  type WatermarkLayout,
  type WatermarkOptions,
} from "../utils/watermark";

type WatermarkOptionsFormProps = {
  options: WatermarkOptions;
  errors: OptionErrors;
  pageCount: number;
  logo: WatermarkLogoFile | null;
  logoError: string | null;
  onChange: (patch: Partial<WatermarkOptions>) => void;
  onKindChange: (kind: WatermarkKind) => void;
  onLogoFile: (file: File | undefined) => void;
  onRemoveLogo: () => void;
};

const KINDS: readonly { value: WatermarkKind; label: string; hint: string }[] = [
  { value: "text", label: "Text", hint: "e.g. CONFIDENTIAL or DRAFT" },
  { value: "logo", label: "Logo", hint: "A PNG or JPG image" },
];

const LAYOUTS: readonly { value: WatermarkLayout; label: string }[] = [
  { value: "center", label: "Once, centred" },
  { value: "tiled", label: "Repeated pattern" },
];

const COLOR_KEYS: readonly WatermarkColor[] = ["gray", "red", "blue", "black"];

const inputClass =
  "h-9 w-full rounded-md border border-input bg-card px-3 text-body text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

/** Empty input becomes NaN, which validation reports instead of silently using 0. */
const toNumber = (value: string) => (value.trim() === "" ? Number.NaN : Number(value));
const fromNumber = (value: number) => (Number.isNaN(value) ? "" : String(value));

export function WatermarkOptionsForm(props: WatermarkOptionsFormProps) {
  const { options, errors, pageCount, onChange, onKindChange } = props;
  return (
    <div className="grid gap-5">
      <ChoiceGroup legend="Watermark" name="watermark-kind" value={options.kind} choices={KINDS} onChange={onKindChange} />

      {options.kind === "text" ? (
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_120px]">
          <Field label="Text" error={errors.text}>
            {(id, errorId) => (
              <input
                id={id}
                type="text"
                autoComplete="off"
                maxLength={LIMITS.textLength + 5}
                value={options.text}
                aria-invalid={Boolean(errors.text) || undefined}
                aria-describedby={errorId}
                onChange={(event) => onChange({ text: event.target.value })}
                className={inputClass}
              />
            )}
          </Field>
          <NumberField
            label="Text size (pt)"
            value={options.fontSize}
            error={errors.fontSize}
            min={LIMITS.fontSize.min}
            max={LIMITS.fontSize.max}
            onChange={(fontSize) => onChange({ fontSize })}
          />
          <ColorPicker value={options.color} onChange={(color) => onChange({ color })} />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_120px]">
          <LogoPicker {...props} />
          <NumberField
            label="Width (% of page)"
            value={options.logoScale}
            error={errors.logoScale}
            min={LIMITS.logoScale.min}
            max={LIMITS.logoScale.max}
            onChange={(logoScale) => onChange({ logoScale })}
          />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Opacity: ${Number.isNaN(options.opacity) ? "—" : options.opacity}%`} error={errors.opacity}>
          {(id, errorId) => (
            <input
              id={id}
              type="range"
              min={LIMITS.opacity.min}
              max={LIMITS.opacity.max}
              step={5}
              value={fromNumber(options.opacity)}
              aria-describedby={errorId}
              aria-valuetext={`${options.opacity}%`}
              onChange={(event) => onChange({ opacity: toNumber(event.target.value) })}
              className="h-9 w-full accent-primary"
            />
          )}
        </Field>
        <Field label="Angle">
          {(id) => (
            <select
              id={id}
              className={inputClass}
              value={options.rotation}
              onChange={(event) => {
                const rotation = ROTATIONS.find((r) => String(r.value) === event.target.value);
                if (rotation) onChange({ rotation: rotation.value });
              }}
            >
              {ROTATIONS.map((rotation) => (
                <option key={rotation.value} value={rotation.value}>
                  {rotation.label}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>

      <ChoiceGroup
        legend="Layout"
        name="watermark-layout"
        value={options.layout}
        choices={LAYOUTS}
        onChange={(layout) => onChange({ layout })}
      />

      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-2 text-label font-medium">Pages to watermark</legend>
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
    </div>
  );
}

type ChoiceGroupProps<T extends string> = {
  legend: string;
  name: string;
  value: T;
  choices: readonly { value: T; label: string; hint?: string }[];
  onChange: (value: T) => void;
};

function ChoiceGroup<T extends string>({ legend, name, value, choices, onChange }: ChoiceGroupProps<T>) {
  return (
    <fieldset className="m-0 grid gap-2 border-0 p-0">
      <legend className="mb-2 text-label font-medium">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {choices.map((choice) => (
          <label
            key={choice.value}
            className={cn(
              "flex cursor-pointer gap-3 rounded-md border p-3 has-focus-visible:ring-2 has-focus-visible:ring-ring",
              value === choice.value ? "border-primary bg-accent" : "border-border bg-card",
            )}
          >
            <input
              type="radio"
              name={name}
              value={choice.value}
              checked={value === choice.value}
              onChange={() => onChange(choice.value)}
              className="mt-1 accent-primary"
            />
            <span className="grid">
              <span className="text-label font-medium">{choice.label}</span>
              {choice.hint ? <span className="text-body-sm text-muted-foreground">{choice.hint}</span> : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ColorPicker({ value, onChange }: { value: WatermarkColor; onChange: (color: WatermarkColor) => void }) {
  const name = useId();
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="mb-2 text-body-sm font-medium">Colour</legend>
      <div className="flex gap-2">
        {COLOR_KEYS.map((key) => {
          const [r, g, b] = COLORS[key].rgb;
          return (
            <label
              key={key}
              title={COLORS[key].label}
              className="grid size-9 cursor-pointer place-items-center rounded-full border border-border has-checked:ring-2 has-checked:ring-primary has-focus-visible:ring-2 has-focus-visible:ring-ring"
            >
              <input
                type="radio"
                name={name}
                value={key}
                checked={value === key}
                onChange={() => onChange(key)}
                aria-label={COLORS[key].label}
                className="sr-only"
              />
              {/* The swatch shows the exact ink colour written into the PDF, so it is data rather than a theme colour. */}
              <span
                aria-hidden="true"
                className="size-6 rounded-full"
                style={{ backgroundColor: `rgb(${r * 255} ${g * 255} ${b * 255})` }}
              />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function LogoPicker({ logo, logoError, errors, onLogoFile, onRemoveLogo }: WatermarkOptionsFormProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const error = logoError ?? errors.logo;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-body-sm font-medium">
        Logo image
      </label>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/png,image/jpeg,.png,.jpg,.jpeg"
        className="sr-only"
        aria-describedby={errorId}
        onChange={(event) => {
          onLogoFile(event.target.files?.[0]);
          // Clear so choosing the same file again still fires a change.
          event.target.value = "";
        }}
      />
      {logo ? (
        <div className="flex items-center gap-3 rounded-md border border-border bg-card p-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- a local object URL; next/image can't optimise it. */}
          <img src={logo.url} alt="" className="size-10 rounded-sm bg-muted object-contain" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-body-sm font-medium">{logo.file.name}</div>
            <div className="font-mono text-caption text-muted-foreground">
              {logo.format.toUpperCase()} · {formatBytes(logo.file.size)}
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onRemoveLogo} aria-label={`Remove logo ${logo.file.name}`}>
            <X aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </div>
      ) : (
        <Button variant="outline" className="justify-self-start" onClick={() => inputRef.current?.click()}>
          <ImageUp aria-hidden="true" strokeWidth={1.75} />
          Choose logo
        </Button>
      )}
      <p className="m-0 text-body-sm text-muted-foreground">PNG or JPG, up to {formatBytes(LIMITS.logoBytes)}.</p>
      {error ? (
        <p id={errorId} role="alert" className="m-0 text-body-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: (id: string, errorId?: string) => ReactNode }) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className="grid content-start gap-1.5">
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
