import { TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { COMPRESSION_LEVELS, LEVEL_ORDER, type CompressionLevel } from "../utils/compression-levels";

type LevelPickerProps = { value: CompressionLevel; onChange: (level: CompressionLevel) => void };

/** Native radios so arrow keys, labels and screen readers work without extra code. */
export function LevelPicker({ value, onChange }: LevelPickerProps) {
  const keepsText = COMPRESSION_LEVELS[value].keepsText;

  return (
    <fieldset className="m-0 grid gap-2 border-0 p-0">
      <legend className="mb-2 p-0 text-label font-medium">How much should we compress it?</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {LEVEL_ORDER.map((level) => {
          const spec = COMPRESSION_LEVELS[level];
          return (
            <label
              key={level}
              className={cn(
                "flex cursor-pointer items-start gap-2.5 rounded-md border border-input bg-card p-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                value === level && "border-primary bg-accent",
              )}
            >
              <input
                type="radio"
                name="compression-level"
                value={level}
                checked={value === level}
                onChange={() => onChange(level)}
                aria-describedby={spec.keepsText ? undefined : "compress-raster-note"}
                className="mt-1 accent-primary"
              />
              <span className="grid">
                <span className="text-label font-medium">{spec.label}</span>
                <span className="text-body-sm text-muted-foreground">{spec.hint}</span>
              </span>
            </label>
          );
        })}
      </div>
      {keepsText ? null : (
        <p id="compress-raster-note" className="m-0 mt-1 flex gap-2 rounded-md bg-muted px-3 py-2 text-body-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
          <span>
            Pages are saved as images, so text can’t be selected or searched and links and form fields stop working.
            Choose <b className="font-semibold">Basic</b> to keep them.
          </span>
        </p>
      )}
    </fieldset>
  );
}
