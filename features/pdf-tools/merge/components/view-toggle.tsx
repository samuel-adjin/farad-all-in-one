import { Files, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";

export type MergeView = "files" | "pages";

const OPTIONS = [
  { value: "files", label: "Files", icon: Files },
  { value: "pages", label: "Pages", icon: LayoutGrid },
] as const;

export function ViewToggle({ value, onChange }: { value: MergeView; onChange: (view: MergeView) => void }) {
  return (
    <div role="group" aria-label="View" className="inline-flex rounded-md border border-input bg-muted p-0.5">
      {OPTIONS.map(({ value: option, label, icon: Icon }) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-sm px-2.5 text-[13px] font-medium text-muted-foreground transition-colors",
            value === option && "bg-card text-foreground shadow-sm",
          )}
        >
          <Icon className="size-3.5" aria-hidden="true" strokeWidth={1.75} />
          {label}
        </button>
      ))}
    </div>
  );
}
