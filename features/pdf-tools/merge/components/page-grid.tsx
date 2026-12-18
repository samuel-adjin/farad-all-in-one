"use client";

import { useState, type KeyboardEvent } from "react";
import { DropdownMenu } from "radix-ui";
import { ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpToLine, Eye, EyeOff, GripVertical, MoreHorizontal, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { MergeFile } from "../hooks/use-merge-pdf";
import type { PageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import type { PageRef } from "../utils/page-order";
import { FileTag } from "./file-tag";
import { PageImage } from "@/features/pdf-tools/shared/components/page-image";

type PageGridProps = {
  pages: readonly PageRef[];
  files: readonly MergeFile[];
  /** Show only this file's pages; moves still apply to the full order. */
  filterFileId: string | null;
  thumbnails: PageThumbnails;
  onToggle: (id: string) => void;
  onMove: (from: number, to: number) => void;
  onPreview: (index: number) => void;
};

type Entry = { page: PageRef; index: number; file: MergeFile; outputPosition: number | null };

export function PageGrid({ pages, files, filterFileId, thumbnails, onToggle, onMove, onPreview }: PageGridProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const fileById = new Map(files.map((f) => [f.id, f]));
  const includedTotal = pages.filter((p) => p.included).length;
  let position = 0;
  const entries: Entry[] = [];
  for (const [index, page] of pages.entries()) {
    const file = fileById.get(page.fileId);
    const outputPosition = page.included ? ++position : null;
    if (!file || (filterFileId && page.fileId !== filterFileId)) continue;
    entries.push({ page, index, file, outputPosition });
  }

  /** Full-order index a page moves to when stepping past its visible neighbour. */
  const targetFor = (visibleIndex: number, action: "earlier" | "later" | "start" | "end") => {
    if (action === "start") return 0;
    if (action === "end") return pages.length - 1;
    const neighbour = entries[visibleIndex + (action === "earlier" ? -1 : 1)];
    return neighbour ? neighbour.index : null;
  };

  const move = (entry: Entry, visibleIndex: number, action: "earlier" | "later" | "start" | "end") => {
    const target = targetFor(visibleIndex, action);
    if (target === null || target === entry.index) return;
    onMove(entry.index, target);
    // Keep focus on the moved page's handle after React re-renders the grid.
    requestAnimationFrame(() => {
      document.querySelector<HTMLButtonElement>(`[data-page-grip="${entry.page.id}"]`)?.focus();
    });
  };

  const onGripKeyDown = (event: KeyboardEvent<HTMLButtonElement>, entry: Entry, visibleIndex: number) => {
    const action =
      event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? "earlier"
        : event.key === "ArrowRight" || event.key === "ArrowDown"
          ? "later"
          : event.key === "Home"
            ? "start"
            : event.key === "End"
              ? "end"
              : null;
    if (!action) return;
    event.preventDefault();
    move(entry, visibleIndex, action);
  };

  const endDrag = () => {
    setDragIndex(null);
    setOverIndex(null);
  };

  return (
    <ol
      aria-label="Pages in the merged PDF, in order"
      className="grid list-none grid-cols-3 gap-2.5 p-0 sm:grid-cols-4 md:grid-cols-5"
    >
      {entries.map((entry, visibleIndex) => {
        const { page, index, file, outputPosition } = entry;
        const pageLabel = `${file.tag} page ${page.pageIndex + 1}`;
        const fullLabel = `page ${page.pageIndex + 1} of ${file.file.name}`;
        return (
          <li
            key={page.id}
            draggable
            onDragStart={(event) => {
              setDragIndex(index);
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", page.id);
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
              "relative grid gap-1.5 rounded-md border border-border bg-card p-1.5 shadow-sm",
              !page.included && "border-dashed bg-muted shadow-none",
              dragIndex === index && "border-primary shadow-md",
              overIndex === index && dragIndex !== index && "ring-2 ring-primary",
            )}
          >
            <button
              type="button"
              onClick={() => onPreview(index)}
              aria-label={`Preview ${fullLabel}`}
              className="block cursor-zoom-in rounded-sm"
            >
              <PageImage
                thumbnails={thumbnails}
                file={file}
                pageIndex={page.pageIndex}
                className={cn(
                  "aspect-[3/4] w-full rounded-sm border border-border",
                  !page.included && "opacity-40 grayscale",
                )}
              />
            </button>

            <label className="absolute top-2.5 left-2.5 grid size-7 cursor-pointer place-items-center rounded-sm border border-border bg-card shadow-sm">
              <input
                type="checkbox"
                checked={page.included}
                onChange={() => onToggle(page.id)}
                aria-label={`Include ${fullLabel}`}
                className="size-4 cursor-pointer accent-primary"
              />
            </label>

            <span
              aria-hidden="true"
              className={cn(
                "absolute top-2.5 right-2.5 rounded-sm px-1.5 py-0.5 font-mono text-[11px] leading-4 font-medium tabular-nums",
                page.included ? "bg-foreground/80 text-background" : "bg-card text-muted-foreground",
              )}
            >
              {outputPosition ?? "Excluded"}
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                data-page-grip={page.id}
                aria-label={`Move ${pageLabel}, ${
                  outputPosition ? `output page ${outputPosition} of ${includedTotal}` : "excluded"
                }`}
                aria-describedby="merge-pages-help"
                onKeyDown={(event) => onGripKeyDown(event, entry, visibleIndex)}
                className="hidden h-8 w-5 cursor-grab place-items-center rounded-sm text-muted-foreground sm:grid"
              >
                <GripVertical className="size-4" aria-hidden="true" strokeWidth={1.75} />
              </button>
              <span className="flex min-w-0 flex-1 items-center gap-1 text-caption text-muted-foreground" title={file.file.name}>
                <FileTag tag={file.tag} />
                <span className="truncate">p{page.pageIndex + 1}</span>
              </span>
              <PageMenu
                label={pageLabel}
                included={page.included}
                canMoveEarlier={index > 0}
                canMoveLater={index < pages.length - 1}
                onPreview={() => onPreview(index)}
                onToggle={() => onToggle(page.id)}
                onMove={(action) => move(entry, visibleIndex, action)}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

type PageMenuProps = {
  label: string;
  included: boolean;
  canMoveEarlier: boolean;
  canMoveLater: boolean;
  onPreview: () => void;
  onToggle: () => void;
  onMove: (action: "earlier" | "later" | "start" | "end") => void;
};

const ITEM =
  "flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-label font-normal outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-muted";

/** Button alternative to drag-and-drop, usable by touch and screen-reader users. */
function PageMenu({ label, included, canMoveEarlier, canMoveLater, onPreview, onToggle, onMove }: PageMenuProps) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${label}`} className="size-8">
          <MoreHorizontal aria-hidden="true" strokeWidth={1.75} />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className="z-50 min-w-44 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md"
        >
          <DropdownMenu.Item className={ITEM} onSelect={onPreview}>
            <ZoomIn className="size-4" aria-hidden="true" strokeWidth={1.75} />
            Preview page
          </DropdownMenu.Item>
          <DropdownMenu.Item className={ITEM} onSelect={onToggle}>
            {included ? (
              <EyeOff className="size-4" aria-hidden="true" strokeWidth={1.75} />
            ) : (
              <Eye className="size-4" aria-hidden="true" strokeWidth={1.75} />
            )}
            {included ? "Exclude page" : "Include page"}
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item className={ITEM} disabled={!canMoveEarlier} onSelect={() => onMove("start")}>
            <ArrowUpToLine className="size-4" aria-hidden="true" strokeWidth={1.75} />
            Move to start
          </DropdownMenu.Item>
          <DropdownMenu.Item className={ITEM} disabled={!canMoveEarlier} onSelect={() => onMove("earlier")}>
            <ArrowLeft className="size-4" aria-hidden="true" strokeWidth={1.75} />
            Move earlier
          </DropdownMenu.Item>
          <DropdownMenu.Item className={ITEM} disabled={!canMoveLater} onSelect={() => onMove("later")}>
            <ArrowRight className="size-4" aria-hidden="true" strokeWidth={1.75} />
            Move later
          </DropdownMenu.Item>
          <DropdownMenu.Item className={ITEM} disabled={!canMoveLater} onSelect={() => onMove("end")}>
            <ArrowDownToLine className="size-4" aria-hidden="true" strokeWidth={1.75} />
            Move to end
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
