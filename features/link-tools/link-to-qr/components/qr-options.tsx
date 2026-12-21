"use client";

import { cn } from "@/lib/utils";
import type { ErrorCorrection } from "../utils/generate-qr";

const SIZE_OPTIONS = [
  { value: 256, label: "Small", hint: "256 px" },
  { value: 512, label: "Medium", hint: "512 px" },
  { value: 1024, label: "Large", hint: "1024 px, for print" },
] as const;

const ERROR_CORRECTION_OPTIONS: readonly { value: ErrorCorrection; label: string; hint: string }[] = [
  { value: "M", label: "Standard", hint: "Best for screens" },
  { value: "Q", label: "Sturdy", hint: "Survives smudges" },
  { value: "H", label: "Maximum", hint: "For damage or a logo on top" },
];

const optionClass = (selected: boolean) =>
  cn(
    "flex cursor-pointer items-start gap-2.5 rounded-md border border-input bg-card p-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
    selected && "border-primary bg-accent",
  );

type QrOptionsProps = {
  size: number;
  errorCorrection: ErrorCorrection;
  onSizeChange: (size: number) => void;
  onErrorCorrectionChange: (value: ErrorCorrection) => void;
};

/** Size and error-correction choices shared by every QR tool. */
export function QrOptions({ size, errorCorrection, onSizeChange, onErrorCorrectionChange }: QrOptionsProps) {
  return (
    <>
      <fieldset className="m-0 grid gap-2 border-0 p-0">
        <legend className="mb-2 p-0 text-label font-medium">Size</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {SIZE_OPTIONS.map((option) => (
            <label key={option.value} className={optionClass(size === option.value)}>
              <input
                type="radio"
                name="qr-size"
                value={option.value}
                checked={size === option.value}
                onChange={() => onSizeChange(option.value)}
                className="mt-1 accent-primary"
              />
              <span className="grid">
                <span className="text-label font-medium">{option.label}</span>
                <span className="text-body-sm text-muted-foreground">{option.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="m-0 grid gap-2 border-0 p-0">
        <legend className="mb-2 p-0 text-label font-medium">Error correction</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {ERROR_CORRECTION_OPTIONS.map((option) => (
            <label key={option.value} className={optionClass(errorCorrection === option.value)}>
              <input
                type="radio"
                name="qr-error-correction"
                value={option.value}
                checked={errorCorrection === option.value}
                onChange={() => onErrorCorrectionChange(option.value)}
                className="mt-1 accent-primary"
              />
              <span className="grid">
                <span className="text-label font-medium">{option.label}</span>
                <span className="text-body-sm text-muted-foreground">{option.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
