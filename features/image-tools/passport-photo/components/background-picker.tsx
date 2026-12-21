"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import { BACKGROUND_COLORS, isHexColor, KEEP_BACKGROUND } from "../utils/background";

type BackgroundPickerProps = {
  value: string;
  onChange: (value: string) => void;
  /** 0..1, how firmly leftover wall colour is cut from the edges. */
  strength: number;
  onStrengthChange: (value: number) => void;
  /** False while the person mask is not ready or analysis failed. */
  available: boolean;
};

const chip =
  "inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-border px-3 text-body-sm has-[:checked]:border-primary has-[:checked]:bg-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring";

/** Keep the original background or replace it with a flat colour. */
export function BackgroundPicker({ value, onChange, strength, onStrengthChange, available }: BackgroundPickerProps) {
  const name = useId();
  const sliderId = useId();
  const isPreset = value === KEEP_BACKGROUND || BACKGROUND_COLORS.some((color) => color.value === value);
  const options = [{ value: KEEP_BACKGROUND, label: "Original" }, ...BACKGROUND_COLORS];
  return (
    <fieldset disabled={!available} className="grid gap-2 disabled:opacity-60">
      <legend className="mb-2 text-label font-medium">Background</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className={chip}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.value === KEEP_BACKGROUND ? null : (
              <span aria-hidden="true" className="size-4 rounded-full border border-border" style={{ background: option.value }} />
            )}
            {option.label}
          </label>
        ))}
        <label className={cn(chip, !isPreset && "border-primary bg-accent")}>
          <input
            type="color"
            value={isHexColor(value) ? value : "#ffffff"}
            onChange={(event) => onChange(event.target.value)}
            className="size-5 cursor-pointer rounded-full border-0 bg-transparent p-0"
            aria-label="Custom background colour"
          />
          Custom
        </label>
      </div>
      {value === KEEP_BACKGROUND ? null : (
        <label htmlFor={sliderId} className="mt-2 grid gap-1">
          <span className="flex justify-between text-body-sm font-medium">
            Clean edges <span className="font-mono text-muted-foreground">{Math.round(strength * 100)}%</span>
          </span>
          <input
            id={sliderId}
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={strength}
            onChange={(event) => onStrengthChange(Number(event.target.value))}
            aria-label="Clean edges"
            aria-valuetext={`${Math.round(strength * 100)}%`}
            className="w-full accent-primary"
          />
          <span className="text-caption text-muted-foreground">
            Still see bits of the old background around your hair? Drag right.
          </span>
        </label>
      )}
    </fieldset>
  );
}
