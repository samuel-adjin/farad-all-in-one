"use client";

import { useState, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageImage } from "@/features/pdf-tools/shared/components/page-image";
import type { PageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { cn } from "@/lib/utils";
import type { ReorderFile } from "../hooks/use-reorder-pdf";
import type { PageOrder } from "../utils/page-order";

type ReorderPagesGridProps = {
  file: ReorderFile;
  order: PageOrder;
  thumbnails: PageThumbnails;
  onMove: (from: number, to: number) => void;
  /** Id of the element describing the keyboard controls. */
  helpId: string;
};

const KEY_TARGET: Record<string, (position: number, last: number) => number> = {
  ArrowLeft: (p) => p - 1,
  ArrowUp: (p) => p - 1,
  ArrowRight: (p) => p + 1,
  ArrowDown: (p) => p + 1,
  Home: () => 0,
  End: (_, last) => last,
};

export function ReorderPagesGrid({ file, order, thumbnails, onMove, helpId }: ReorderPagesGridProps) {
  const [dragPosition, setDragPosition] = useState<number | null>(null);
  const [overPosition, setOverPosition] = useState<number | null>(null);
  const last = order.length - 1;

  const move = (page: number, from: number, to: number) => {
    if (to < 0 || to > last || to === from) return;
    onMove(from, to);
    // Keep focus on the moved page's handle after React re-renders the grid.
    requestAnimationFrame(() => {
      document.querySelector<HTMLButtonElement>(`[data-reorder-grip="${page}"]`)?.focus();
    });
  };

  const onGripKeyDown = (event: KeyboardEvent<HTMLButtonElement>, page: number, position: number) => {
    const target = KEY_TARGET[event.key];
    if (!target) return;
    event.preventDefault();
    move(page, position, target(position, last));
  };

  const endDrag = () => {
    setDragPosition(null);
    setOverPosition(null);
  };

  return (
    <ol
      aria-label={`Pages of ${file.file.name}, in output order`}
      className="grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 md:grid-cols-4"
    >
      {order.map((page, position) => {
        const moved = page !== position;
        const label = `page ${page + 1}`;
        return (
          <li
            key={page}
            draggable
            onDragStart={(event) => {
              setDragPosition(position);
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", String(page));
            }}
            onDragOver={(event) => {
              if (dragPosition === null) return;
              event.preventDefault();
              setOverPosition(position);
            }}
            onDrop={(event) => {
              event.preventDefault();
              if (dragPosition !== null) onMove(dragPosition, position);
              endDrag();
            }}
            onDragEnd={endDrag}
            className={cn(
              "relative grid cursor-grab gap-1.5 rounded-md border border-border bg-card p-1.5 shadow-sm active:cursor-grabbing",
              moved && "border-primary bg-accent",
              dragPosition === position && "opacity-60 shadow-md",
              overPosition === position && dragPosition !== position && "ring-2 ring-primary",
            )}
          >
            <PageImage
              thumbnails={thumbnails}
              file={file}
              pageIndex={page}
              className="pointer-events-none aspect-[3/4] w-full rounded-sm border border-border"
            />
            <span
              aria-hidden="true"
              className="absolute top-2.5 right-2.5 rounded-sm bg-foreground/80 px-1.5 py-0.5 font-mono text-[11px] leading-4 font-medium text-background tabular-nums"
            >
              {position + 1}
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                data-reorder-grip={page}
                aria-label={`Move ${label}, position ${position + 1} of ${order.length}`}
                aria-describedby={helpId}
                onKeyDown={(event) => onGripKeyDown(event, page, position)}
                className="grid h-8 w-5 cursor-grab place-items-center rounded-sm text-muted-foreground"
              >
                <GripVertical className="size-4" aria-hidden="true" strokeWidth={1.75} />
              </button>
              <span className="min-w-0 flex-1 truncate text-caption text-muted-foreground">
                {moved ? `was p${page + 1}` : `p${page + 1}`}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={() => move(page, position, position - 1)}
                disabled={position === 0}
                aria-label={`Move ${label} earlier`}
              >
                <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={() => move(page, position, position + 1)}
                disabled={position === last}
                aria-label={`Move ${label} later`}
              >
                <ArrowRight aria-hidden="true" strokeWidth={1.75} />
              </Button>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
