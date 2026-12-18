"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { Eye, GripVertical, Loader, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileThumb } from "@/components/shared/file-thumb";
import { cn } from "@/lib/utils";
import type { MergeFile } from "../hooks/use-merge-pdf";
import type { PageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import type { PageRef } from "../utils/page-order";
import { FileTag } from "./file-tag";
import { formatBytes, formatPages } from "@/features/pdf-tools/shared/utils/format";

type FileListProps = {
  files: readonly MergeFile[];
  onMove: (from: number, to: number) => void;
  onRemove: (id: string) => void;
  pages: readonly PageRef[];
  thumbnails: PageThumbnails;
  onPreviewPages: (id: string) => void;
};

const PROBLEM_TEXT: Partial<Record<MergeFile["status"], string>> = {
  encrypted: "Password-protected — unlock it first",
  unreadable: "This PDF is damaged and can’t be read",
};

export function FileList({ files, onMove, onRemove, pages, thumbnails, onPreviewPages }: FileListProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const onGripKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const delta = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
    if (!delta) return;
    event.preventDefault();
    const target = index + delta;
    if (target < 0 || target >= files.length) return;
    onMove(index, target);
    // Keep focus on the moved item's handle after React re-renders the list.
    requestAnimationFrame(() => {
      document.querySelector<HTMLButtonElement>(`[data-grip-id="${files[index].id}"]`)?.focus();
    });
  };

  const endDrag = () => {
    setDragIndex(null);
    setOverIndex(null);
  };

  return (
    <ol className="grid list-none grid-cols-[minmax(0,1fr)] gap-2 p-0" aria-label="Files to merge, in order">
      {files.map((entry, index) => {
        const problem = PROBLEM_TEXT[entry.status];
        const name = entry.file.name;
        const included = pages.filter((p) => p.fileId === entry.id && p.included).length;
        const pageSummary =
          entry.pageCount && included < entry.pageCount
            ? `${included} of ${formatPages(entry.pageCount)}`
            : formatPages(entry.pageCount ?? 0);
        return (
          <li
            key={entry.id}
            draggable
            onDragStart={(event) => {
              setDragIndex(index);
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", entry.id);
            }}
            onDragOver={(event) => {
              if (dragIndex === null) return;
              event.preventDefault();
              setOverIndex(index);
            }}
            onDrop={(event) => {
              event.preventDefault();
              if (dragIndex !== null) onMove(dragIndex, index);
              endDrag();
            }}
            onDragEnd={endDrag}
            className={cn(
              "flex items-center gap-3 rounded-md border border-border bg-card p-3 shadow-sm",
              problem && "flex-wrap border-destructive bg-destructive-subtle sm:flex-nowrap",
              dragIndex === index && "rotate-[-0.6deg] border-primary shadow-md",
              overIndex === index && dragIndex !== index && "ring-2 ring-primary",
            )}
          >
            <span className="hidden w-5 text-right font-mono text-caption text-muted-foreground tabular-nums md:inline">
              {index + 1}
            </span>
            <button
              type="button"
              data-grip-id={entry.id}
              aria-label={`Reorder ${name}, position ${index + 1} of ${files.length}`}
              aria-describedby="merge-reorder-help"
              onKeyDown={(event) => onGripKeyDown(event, index)}
              className="grid h-10 w-6 cursor-grab place-items-center rounded-sm text-muted-foreground"
            >
              <GripVertical className="size-4" aria-hidden="true" strokeWidth={1.75} />
            </button>
            <RowThumb entry={entry} thumbnails={thumbnails} />
            <div className="min-w-0 flex-1 basis-40">
              <div className="flex items-center gap-1.5">
                <FileTag tag={entry.tag} />
                <span className="truncate text-label font-medium">{name}</span>
              </div>
              {problem ? (
                <div className="text-caption text-destructive">{problem}</div>
              ) : (
                <div className="font-mono text-caption leading-[18px] text-muted-foreground tabular-nums">
                  {entry.status === "checking" ? (
                    <span className="inline-flex items-center gap-1">
                      <Loader className="size-3 animate-spin" aria-hidden="true" />
                      Reading… · {formatBytes(entry.file.size)}
                    </span>
                  ) : (
                    `${pageSummary} · ${formatBytes(entry.file.size)}`
                  )}
                </div>
              )}
            </div>
            {entry.status === "ready" ? (
              <Button variant="ghost" size="sm" aria-label={`Preview pages of ${name}`} onClick={() => onPreviewPages(entry.id)}>
                <Eye aria-hidden="true" strokeWidth={1.75} />
                <span className="hidden sm:inline">Pages</span>
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove ${name}`}
              onClick={() => onRemove(entry.id)}
            >
              <X aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </li>
        );
      })}
    </ol>
  );
}

/** First-page preview, falling back to the generic glyph while it renders. */
function RowThumb({ entry, thumbnails }: { entry: MergeFile; thumbnails: PageThumbnails }) {
  const { request, getUrl } = thumbnails;
  const ready = entry.status === "ready";
  useEffect(() => {
    if (ready) request(entry.id, entry.file, 0);
  }, [ready, request, entry.id, entry.file]);
  return <FileThumb src={ready ? getUrl(entry.id, 0) : undefined} />;
}
