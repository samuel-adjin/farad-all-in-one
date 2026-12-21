"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

type Choice<T extends string | number> = { value: T; label: string };

type ChoiceChipsProps<T extends string | number> = {
  legend: string;
  choices: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

/** A compact radio group styled as chips. Native radios keep arrow-key navigation. */
export function ChoiceChips<T extends string | number>({ legend, choices, value, onChange, className }: ChoiceChipsProps<T>) {
  const name = useId();
  return (
    <fieldset className={cn("m-0 grid gap-2 border-0 p-0", className)}>
      <legend className="mb-2 p-0 text-label font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {choices.map((choice) => (
          <label
            key={String(choice.value)}
            className={cn(
              "inline-flex h-9 cursor-pointer items-center rounded-full border border-input bg-card px-3.5 text-label font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
              value === choice.value && "border-primary bg-accent text-accent-foreground",
            )}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === choice.value}
              onChange={() => onChange(choice.value)}
            />
            {choice.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
