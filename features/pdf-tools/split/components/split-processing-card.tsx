import { Loader } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrivacyNote } from "@/components/shared/privacy-note";
import type { SplitProgress } from "../utils/split-pdf";

type SplitProcessingCardProps = {
  partCount: number;
  progress: SplitProgress | null;
  onCancel: () => void;
};

export function SplitProcessingCard({ partCount, progress, onCancel }: SplitProcessingCardProps) {
  const done = progress?.pagesDone ?? 0;
  const total = progress?.pagesTotal ?? 0;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const part = Math.min((progress?.partIndex ?? 0) + 1, partCount);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl" aria-busy="true">
      <div className="grid gap-4 px-4 py-7 md:px-8 md:py-10">
        <div className="flex items-center gap-3">
          <Loader className="size-6 animate-spin text-primary" aria-hidden="true" strokeWidth={1.75} />
          <h2 className="m-0 text-h3 font-semibold">Splitting into {partCount === 1 ? "1 file" : `${partCount} files`}…</h2>
        </div>
        <div className="grid gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-body-sm text-muted-foreground">
              File <span className="font-mono text-foreground">{part}</span> of{" "}
              <span className="font-mono text-foreground">{partCount}</span>
            </span>
            <span className="font-mono text-body-sm">{percent}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Split progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${percent}%` }} />
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-background p-3 md:px-5 md:py-4">
        <PrivacyNote title="Working in your browser.">Keep this tab open.</PrivacyNote>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
