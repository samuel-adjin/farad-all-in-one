import { cn } from "@/lib/utils";
import type { Margin, PageSize } from "../utils/page-layout";

const PAGE_SIZE_OPTIONS: readonly { value: PageSize; label: string; hint: string }[] = [
  { value: "fit", label: "Fit to image", hint: "Each page matches its photo" },
  { value: "a4", label: "A4", hint: "210 × 297 mm" },
  { value: "letter", label: "Letter", hint: "8.5 × 11 in" },
];

const MARGIN_OPTIONS: readonly { value: Margin; label: string }[] = [
  { value: "none", label: "No margin" },
  { value: "small", label: "Small margin" },
];

type LayoutOptionsProps = {
  pageSize: PageSize;
  margin: Margin;
  onPageSizeChange: (value: PageSize) => void;
  onMarginChange: (value: Margin) => void;
};

const optionClass = (selected: boolean) =>
  cn(
    "flex cursor-pointer items-start gap-2.5 rounded-md border border-input bg-card p-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
    selected && "border-primary bg-accent",
  );

/** Native radios so arrow keys, labels and screen readers work without extra code. */
export function LayoutOptions({ pageSize, margin, onPageSizeChange, onMarginChange }: LayoutOptionsProps) {
  return (
    <div className="grid gap-4">
      <fieldset className="m-0 grid gap-2 border-0 p-0">
        <legend className="mb-2 p-0 text-label font-medium">Page size</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {PAGE_SIZE_OPTIONS.map((option) => (
            <label key={option.value} className={optionClass(pageSize === option.value)}>
              <input
                type="radio"
                name="page-size"
                value={option.value}
                checked={pageSize === option.value}
                onChange={() => onPageSizeChange(option.value)}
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
        <legend className="mb-2 p-0 text-label font-medium">Margin</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {MARGIN_OPTIONS.map((option) => (
            <label key={option.value} className={optionClass(margin === option.value)}>
              <input
                type="radio"
                name="page-margin"
                value={option.value}
                checked={margin === option.value}
                onChange={() => onMarginChange(option.value)}
                className="mt-1 accent-primary"
              />
              <span className="text-label font-medium">{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
