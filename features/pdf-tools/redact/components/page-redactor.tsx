"use client";

import { useRef, useState } from "react";
import { Eraser, Loader, Redo2, SquarePlus, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageImage } from "@/features/pdf-tools/shared/components/page-image";
import { usePageObjects } from "@/features/pdf-tools/shared/hooks/use-page-objects";
import type { PageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { pointToPdf, rectToViewport, viewportOf, type Rect } from "@/features/pdf-tools/shared/utils/coords";
import { centredBox, type RedactController, type RedactFile } from "../hooks/use-redact-pdf";
import type { BoxRedaction } from "../utils/redactions";
import { RedactionLayer } from "./redaction-layer";
import { RedactionList } from "./redaction-list";
import { RedactionSearch } from "./redaction-search";

type PageRedactorProps = { redact: RedactController; file: RedactFile; thumbnails: PageThumbnails };

/** Boxes can't be shrunk below this, in screen units. */
const MIN_SIDE = 4;

export function PageRedactor({ redact, file, thumbnails }: PageRedactorProps) {
  const pageIndex = redact.pageIndex;
  const state = usePageObjects(file, pageIndex);
  const [selected, setSelected] = useState<{ id: string; page: number } | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  const objects = state.status === "ready" ? state.objects : null;
  const viewport = objects ? viewportOf(objects.geometry) : null;
  const pageRedactions = redact.redactions.filter((r) => r.pageIndex === pageIndex);
  const pagePending = redact.pendingMatches.filter((m) => m.pageIndex === pageIndex);
  // A selection on another page, or one removed by undo, simply lapses.
  const selectedId = selected?.page === pageIndex && pageRedactions.some((r) => r.id === selected.id) ? selected.id : null;

  const focusBox = (id: string) => {
    // The new box renders on the next paint.
    requestAnimationFrame(() => pageRef.current?.querySelector<HTMLElement>(`[data-box-id="${id}"]`)?.focus());
  };

  const select = (id: string | null) => setSelected(id ? { id, page: pageIndex } : null);

  const addCentredBox = () => {
    if (!objects) return;
    const id = redact.addBox(pageIndex, centredBox(objects.geometry), objects.geometry);
    select(id);
    focusBox(id);
  };

  const adjustBox = (box: BoxRedaction, change: { dx: number; dy: number; dw: number; dh: number }) => {
    if (!objects || !viewport) return;
    const v = rectToViewport(box.rect, viewport.transform);
    const next = {
      x: v.x + change.dx,
      y: v.y + change.dy,
      width: Math.max(MIN_SIDE, v.width + change.dw),
      height: Math.max(MIN_SIDE, v.height + change.dh),
    };
    const a = pointToPdf(next.x, next.y, viewport.transform);
    const b = pointToPdf(next.x + next.width, next.y + next.height, viewport.transform);
    const rect: Rect = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
    redact.changeBox(box.id, rect, objects.geometry, change.dw || change.dh ? "Box resized." : "Box moved.");
  };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Redaction tools">
        <Button variant="outline" size="sm" onClick={addCentredBox} aria-disabled={!objects}>
          <SquarePlus aria-hidden="true" strokeWidth={1.75} />
          Add box
        </Button>
        <span className="mx-1 h-6 w-px bg-border" aria-hidden="true" />
        <Button variant="ghost" size="icon" onClick={redact.undo} disabled={!redact.canUndo} aria-label="Undo">
          <Undo2 aria-hidden="true" strokeWidth={1.75} />
        </Button>
        <Button variant="ghost" size="icon" onClick={redact.redo} disabled={!redact.canRedo} aria-label="Redo">
          <Redo2 aria-hidden="true" strokeWidth={1.75} />
        </Button>
        <Button variant="ghost" size="sm" onClick={redact.clearAll} disabled={redact.redactions.length === 0}>
          <Eraser aria-hidden="true" strokeWidth={1.75} />
          Clear all
        </Button>
      </div>
      <p className="m-0 min-h-10 rounded-md border border-border bg-background px-3 py-2 text-body-sm text-muted-foreground">
        Drag over anything you want removed, or use Add box and move it with the arrow keys.
      </p>

      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_280px]">
        <div className="grid place-items-center rounded-md bg-muted/40 p-2 md:p-4">
          <div
            ref={pageRef}
            role="group"
            aria-label={`Page ${pageIndex + 1}. Drag to mark an area for redaction.`}
            className="relative w-full max-w-[640px] overflow-hidden bg-card shadow-md"
            style={viewport ? { aspectRatio: `${viewport.width} / ${viewport.height}` } : { aspectRatio: "3 / 4" }}
          >
            <PageImage thumbnails={thumbnails} file={file} pageIndex={pageIndex} size="large" className="absolute inset-0 size-full" />
            {objects && viewport ? (
              <RedactionLayer
                viewport={viewport}
                redactions={pageRedactions}
                pendingMatches={pagePending}
                selectedId={selectedId}
                onDrawBox={(rect) => select(redact.addBox(pageIndex, rect, objects.geometry))}
                onSelect={select}
                onAdjustBox={adjustBox}
                onDeleteBox={(box) => {
                  redact.remove(box);
                  select(null);
                }}
              />
            ) : state.status === "error" ? (
              <p role="alert" className="absolute inset-x-4 top-4 m-0 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
                We couldn’t read this page, so it can’t be marked. Try another page.
              </p>
            ) : (
              <span className="absolute inset-0 grid place-items-center" role="status">
                <Loader className="size-6 animate-spin text-muted-foreground" aria-hidden="true" strokeWidth={1.75} />
                <span className="sr-only">Reading page…</span>
              </span>
            )}
          </div>
        </div>

        <div className="grid min-w-0 content-start gap-4">
          <RedactionSearch
            search={redact.search}
            pendingCount={redact.pendingMatches.length}
            onSearch={(query, options) => void redact.runSearch(query, options)}
            onRedactAll={redact.redactMatches}
          />
          <RedactionList
            redactions={pageRedactions}
            selectedId={selectedId}
            onSelect={(id) => {
              select(id);
              focusBox(id);
            }}
            onRemove={(redaction) => {
              redact.remove(redaction);
              if (redaction.id === selectedId) select(null);
            }}
          />
        </div>
      </div>
    </div>
  );
}
