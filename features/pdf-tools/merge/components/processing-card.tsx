import { CircleCheck, Clock, Loader } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrivacyNote } from "@/components/shared/privacy-note";
import type { MergeFile } from "../hooks/use-merge-pdf";
import type { MergeProgress } from "../utils/merge-pdfs";
import { pluralFiles } from "@/features/pdf-tools/shared/utils/format";

type ProcessingCardProps = {
  files: readonly MergeFile[];
  /** File id of each output page, in merge order. */
  order: readonly string[];
  progress: MergeProgress | null;
  onCancel: () => void;
};

export function ProcessingCard({ files, order, progress, onCancel }: ProcessingCardProps) {
  const done = progress?.pagesDone ?? 0;
  const total = progress?.pagesTotal || order.length;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const copiedOrder = order.slice(0, done);
  const activeFileId = order[done];

  const rows = files.map((file) => {
    const pages = order.filter((id) => id === file.id).length;
    const copied = copiedOrder.filter((id) => id === file.id).length;
    const state = copied === pages ? "done" : copied > 0 || file.id === activeFileId ? "active" : "waiting";
    return { file, pages, copied, state };
  });

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl" aria-busy="true">
      <div className="grid gap-4 px-4 py-7 md:px-8 md:py-10">
        <div className="flex items-center gap-3">
          <Loader className="size-6 animate-spin text-primary" aria-hidden="true" strokeWidth={1.75} />
          <h2 className="m-0 text-h3 font-semibold">Merging {pluralFiles(files.length)}…</h2>
        </div>
        <div className="grid gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-body-sm text-muted-foreground">
              Adding page <span className="font-mono text-foreground">{done}</span> of{" "}
              <span className="font-mono text-foreground">{total}</span>
            </span>
            <span className="font-mono text-body-sm">{percent}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Merge progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${percent}%` }} />
          </div>
        </div>
        <ul className="mt-1 grid list-none gap-2.5 p-0">
          {rows.map(({ file, pages, copied, state }) => (
            <li key={file.id} className="flex items-center gap-2.5 text-label font-normal">
              {state === "done" ? (
                <CircleCheck className="size-4 shrink-0 text-success" aria-label="Done" strokeWidth={1.75} />
              ) : state === "active" ? (
                <Loader className="size-4 shrink-0 animate-spin text-primary" aria-label="In progress" strokeWidth={1.75} />
              ) : (
                <Clock className="size-4 shrink-0 text-muted-foreground" aria-label="Waiting" strokeWidth={1.75} />
              )}
              <span className="min-w-0 flex-1 truncate">{file.file.name}</span>
              <span className="font-mono text-caption text-muted-foreground">
                {state === "waiting" ? "waiting" : `${copied} / ${pages}`}
              </span>
            </li>
          ))}
        </ul>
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
