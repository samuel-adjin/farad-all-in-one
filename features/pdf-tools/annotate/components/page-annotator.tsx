"use client";

import { useState } from "react";
import { Loader } from "lucide-react";
import { PageImage } from "@/features/pdf-tools/shared/components/page-image";
import { usePageObjects } from "@/features/pdf-tools/shared/hooks/use-page-objects";
import type { PageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { viewportOf } from "@/features/pdf-tools/shared/utils/coords";
import type { AnnotateController, AnnotateFile } from "../hooks/use-annotate-pdf";
import { describeAnnotation, type NoteAnnotation } from "../utils/annotations";
import { NOTE_SIZE } from "../utils/apply-annotations";
import { highlightArea, lineArea, rectBetween } from "../utils/highlight";
import { thinStroke } from "../utils/ink";
import { AnnotateToolbar } from "./annotate-toolbar";
import { AnnotationLayer } from "./annotation-layer";
import { AnnotationList, LinePicker } from "./annotation-list";
import { NoteEditor } from "./note-editor";

type PageAnnotatorProps = { annotate: AnnotateController; file: AnnotateFile; thumbnails: PageThumbnails };

/** Points closer than this (in PDF points) are merged when a stroke is saved. */
const STROKE_TOLERANCE = 0.75;

const HINTS = {
  highlight: "Drag over text to highlight it. On scanned pages, drag a box.",
  note: "Click where the comment should go, or press Enter on the page to add one in the middle.",
  draw: "Drag on the page to draw. Drawing needs a mouse, pen or touch.",
} as const;

export function PageAnnotator({ annotate, file, thumbnails }: PageAnnotatorProps) {
  const pageIndex = annotate.pageIndex;
  const state = usePageObjects(file, pageIndex);
  const [openNote, setOpenNote] = useState<{ id: string; page: number } | null>(null);

  const objects = state.status === "ready" ? state.objects : null;
  const viewport = objects ? viewportOf(objects.geometry) : null;
  const pageAnnotations = annotate.annotations.filter((a) => a.pageIndex === pageIndex);
  // A comment open on another page (or removed by undo) closes by itself.
  const editing = openNote?.page === pageIndex
    ? pageAnnotations.find((a): a is NoteAnnotation => a.kind === "note" && a.id === openNote.id)
    : undefined;

  const placeNote = (point: { x: number; y: number } | null) => {
    if (!objects) return;
    const [x0, y0, x1, y1] = objects.geometry.view;
    const at = point ?? { x: (x0 + x1) / 2 - NOTE_SIZE / 2, y: (y0 + y1) / 2 + NOTE_SIZE / 2 };
    const id = annotate.addNote(pageIndex, at, objects.geometry);
    setOpenNote({ id, page: pageIndex });
  };

  return (
    <div className="grid gap-3">
      <AnnotateToolbar annotate={annotate} />
      <p className="m-0 min-h-10 rounded-md border border-border bg-background px-3 py-2 text-body-sm text-muted-foreground">
        {HINTS[annotate.tool]}
      </p>

      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_260px]">
        <div className="grid place-items-center rounded-md bg-muted/40 p-2 md:p-4">
          <div
            className="relative w-full max-w-[640px] overflow-hidden bg-card shadow-md"
            style={viewport ? { aspectRatio: `${viewport.width} / ${viewport.height}` } : { aspectRatio: "3 / 4" }}
          >
            <PageImage thumbnails={thumbnails} file={file} pageIndex={pageIndex} size="large" className="absolute inset-0 size-full" />
            {objects && viewport ? (
              <AnnotationLayer
                viewport={viewport}
                annotations={pageAnnotations}
                tool={annotate.tool}
                highlightColor={annotate.highlightColor}
                penColor={annotate.penColor}
                penWidth={annotate.penWidth}
                selectedId={editing?.id ?? null}
                onHighlight={(start, end) => {
                  const area = highlightArea(rectBetween(start, end), objects.runs);
                  if (area) annotate.addHighlight(pageIndex, area);
                }}
                onStroke={(points) => annotate.addInk(pageIndex, thinStroke(points, STROKE_TOLERANCE))}
                onPlaceNote={placeNote}
                onSelectNote={(id) => setOpenNote({ id, page: pageIndex })}
                onNudgeNote={(note, dx, dy) =>
                  annotate.moveNote(note.id, { x: note.point.x + dx, y: note.point.y + dy }, objects.geometry)
                }
                onDeleteNote={(note) => {
                  annotate.remove(note.id, "Comment removed.");
                  setOpenNote(null);
                }}
              />
            ) : state.status === "error" ? (
              <p role="alert" className="absolute inset-x-4 top-4 m-0 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
                We couldn’t read this page, so it can’t be annotated. Try another page.
              </p>
            ) : (
              <span className="absolute inset-0 grid place-items-center" role="status">
                <Loader className="size-6 animate-spin text-muted-foreground" aria-hidden="true" strokeWidth={1.75} />
                <span className="sr-only">Reading page…</span>
              </span>
            )}
          </div>
        </div>

        <div className="grid content-start gap-4">
          {editing ? (
            <NoteEditor
              key={editing.id}
              note={editing}
              onSave={(text) => {
                annotate.editNote(editing.id, text);
                setOpenNote(null);
              }}
              onDelete={() => {
                annotate.remove(editing.id, "Comment removed.");
                setOpenNote(null);
              }}
              onClose={() => {
                // A comment closed before anything was typed isn't kept.
                if (!editing.text.trim()) annotate.remove(editing.id, "Empty comment removed.");
                setOpenNote(null);
              }}
            />
          ) : null}
          {annotate.tool === "highlight" && objects ? (
            <LinePicker runs={objects.runs} onPick={(run) => annotate.addHighlight(pageIndex, lineArea(run))} />
          ) : null}
          <AnnotationList
            annotations={pageAnnotations}
            onEditNote={(id) => setOpenNote({ id, page: pageIndex })}
            onRemove={(annotation) => {
              annotate.remove(annotation.id, `${describeAnnotation(annotation)} removed.`);
              if (annotation.id === openNote?.id) setOpenNote(null);
            }}
          />
        </div>
      </div>
    </div>
  );
}
