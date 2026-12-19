"use client";

import { Highlighter, MessageSquare, PenLine, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { TextRun } from "@/features/pdf-tools/shared/utils/page-objects";
import { describeAnnotation, type Annotation } from "../utils/annotations";

const ICONS = { highlight: Highlighter, note: MessageSquare, ink: PenLine } as const;

type AnnotationListProps = {
  annotations: readonly Annotation[];
  onEditNote: (id: string) => void;
  onRemove: (annotation: Annotation) => void;
};

/** The page's annotations as a list: the keyboard and screen-reader way to review and remove them. */
export function AnnotationList({ annotations, onEditNote, onRemove }: AnnotationListProps) {
  return (
    <section aria-label="Annotations on this page" className="grid gap-2">
      <h3 className="m-0 text-label font-medium">On this page</h3>
      {annotations.length === 0 ? (
        <p className="m-0 text-body-sm text-muted-foreground">No annotations on this page yet.</p>
      ) : (
        <ul className="m-0 grid list-none gap-1 p-0">
          {annotations.map((annotation) => {
            const Icon = ICONS[annotation.kind];
            const description = describeAnnotation(annotation);
            return (
              <li key={annotation.id} className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-muted/50">
                <span
                  className="grid size-6 shrink-0 place-items-center rounded-sm"
                  style={{ backgroundColor: annotation.color, color: "#1a1a1a" }}
                  aria-hidden="true"
                >
                  <Icon className="size-3.5" strokeWidth={2} />
                </span>
                <span className="min-w-0 flex-1 truncate text-body-sm">{description}</span>
                {annotation.kind === "note" ? (
                  <Button variant="ghost" size="sm" onClick={() => onEditNote(annotation.id)} aria-label={`Edit ${description}`}>
                    Edit
                  </Button>
                ) : null}
                <Button variant="ghost" size="icon" onClick={() => onRemove(annotation)} aria-label={`Remove ${description}`}>
                  <Trash2 aria-hidden="true" strokeWidth={1.75} />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

type LinePickerProps = { runs: readonly TextRun[]; onPick: (run: TextRun) => void };

/** Highlights a whole line without dragging. */
export function LinePicker({ runs, onPick }: LinePickerProps) {
  if (runs.length === 0) return null;
  return (
    <details className="rounded-md border border-border">
      <summary className="cursor-pointer px-3 py-2 text-body-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Highlight a line without dragging
      </summary>
      <ul className="m-0 grid max-h-56 list-none gap-0.5 overflow-y-auto p-2">
        {runs.map((run) => (
          <li key={run.id}>
            <button
              type="button"
              onClick={() => onPick(run)}
              className="w-full truncate rounded-sm px-2 py-1 text-left text-body-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
            >
              {run.text}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
