"use client";

import { useId } from "react";
import { Minus, Plus, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

const MIN_SIZE = 4;
const MAX_SIZE = 144;

export const clampFontSize = (size: number) => Math.min(MAX_SIZE, Math.max(MIN_SIZE, size));

type FontSizeControlProps = { fontSize: number; onChange: (fontSize: number) => void };

export function FontSizeControl({ fontSize, onChange }: FontSizeControlProps) {
  const size = Math.round(fontSize * 10) / 10;
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Font size">
      <Button
        variant="outline"
        size="icon-sm"
        onClick={() => onChange(clampFontSize(fontSize - 1))}
        disabled={fontSize <= MIN_SIZE}
        aria-label="Smaller text"
      >
        <Minus aria-hidden="true" strokeWidth={1.75} />
      </Button>
      <span className="min-w-[5ch] text-center font-mono text-body-sm" aria-live="polite">
        {size} pt
      </span>
      <Button
        variant="outline"
        size="icon-sm"
        onClick={() => onChange(clampFontSize(fontSize + 1))}
        disabled={fontSize >= MAX_SIZE}
        aria-label="Larger text"
      >
        <Plus aria-hidden="true" strokeWidth={1.75} />
      </Button>
    </div>
  );
}

type ColorControlProps = { color: string; onChange: (color: string) => void };

export function ColorControl({ color, onChange }: ColorControlProps) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex items-center gap-1.5 text-body-sm">
      Colour
      <input
        id={id}
        type="color"
        value={color}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 w-10 cursor-pointer rounded-sm border border-input bg-card p-0.5"
      />
    </label>
  );
}

export function UnsupportedCharsAlert({ chars }: { chars: readonly string[] }) {
  if (chars.length === 0) return null;
  return (
    <p role="alert" className="m-0 flex items-center gap-1.5 text-body-sm text-destructive">
      <TriangleAlert className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
      These characters can’t be used with standard PDF fonts: {chars.join(" ")}
    </p>
  );
}
