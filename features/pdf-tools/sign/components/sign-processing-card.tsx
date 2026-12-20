import { Loader } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrivacyNote } from "@/components/shared/privacy-note";
import type { SignProgress } from "../utils/apply-signatures";

type SignProcessingCardProps = {
  progress: SignProgress | null;
  onCancel: () => void;
  title?: string;
};

export function SignProcessingCard({ progress, onCancel, title = "Saving your signed PDF…" }: SignProcessingCardProps) {
  const done = progress?.done ?? 0;
  const total = progress?.total ?? 0;
  const percent = total ? Math.round((done / total) * 100) : 0;

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl" aria-busy="true">
      <div className="grid gap-4 px-4 py-7 md:px-8 md:py-10">
        <div className="flex items-center gap-3">
          <Loader className="size-6 animate-spin text-primary" aria-hidden="true" strokeWidth={1.75} />
          <h2 className="m-0 text-h3 font-semibold">{title}</h2>
        </div>
        {/* With nothing to stamp (only form fields), there are no items to count. */}
        {total > 0 ? (
        <div className="grid gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-body-sm text-muted-foreground">
              Item <span className="font-mono text-foreground">{done}</span> of{" "}
              <span className="font-mono text-foreground">{total}</span>
            </span>
            <span className="font-mono text-body-sm">{percent}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Save progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${percent}%` }} />
          </div>
        </div>
        ) : null}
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
