import { cn } from "@/lib/utils";
import { JPG_PRESETS, JPG_QUALITIES, type JpgQuality } from "../utils/jpg-options";

type QualityPickerProps = { value: JpgQuality; onChange: (quality: JpgQuality) => void };

/** Native radios so arrow keys, labels and screen readers work without extra code. */
export function QualityPicker({ value, onChange }: QualityPickerProps) {
  return (
    <fieldset className="m-0 grid gap-2 border-0 p-0">
      <legend className="mb-2 p-0 text-label font-medium">Image quality</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {JPG_QUALITIES.map((quality) => {
          const preset = JPG_PRESETS[quality];
          return (
            <label
              key={quality}
              className={cn(
                "flex cursor-pointer items-start gap-2.5 rounded-md border border-input bg-card p-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                value === quality && "border-primary bg-accent",
              )}
            >
              <input
                type="radio"
                name="jpg-quality"
                value={quality}
                checked={value === quality}
                onChange={() => onChange(quality)}
                className="mt-1 accent-primary"
              />
              <span className="grid">
                <span className="text-label font-medium">{preset.label}</span>
                <span className="text-body-sm text-muted-foreground">{preset.detail}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
