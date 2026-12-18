import { cn } from "@/lib/utils";
import type { SplitMode } from "../hooks/use-split-pdf";

const OPTIONS: { value: SplitMode; label: string; hint: string }[] = [
  { value: "ranges", label: "By ranges", hint: "One file per range" },
  { value: "every", label: "Every page", hint: "One file per page" },
  { value: "pick", label: "Pick pages", hint: "Selected pages as one file" },
];

/** Native radios so arrow keys, labels and screen readers work without extra code. */
export function ModeTabs({ value, onChange }: { value: SplitMode; onChange: (mode: SplitMode) => void }) {
  return (
    <fieldset className="m-0 grid gap-2 border-0 p-0">
      <legend className="mb-2 p-0 text-label font-medium">How do you want to split it?</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex cursor-pointer items-start gap-2.5 rounded-md border border-input bg-card p-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
              value === option.value && "border-primary bg-accent",
            )}
          >
            <input
              type="radio"
              name="split-mode"
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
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
  );
}
