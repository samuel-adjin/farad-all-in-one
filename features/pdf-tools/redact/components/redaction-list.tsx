"use client";

import { Search, Square, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { describeRedaction, type Redaction } from "../utils/redactions";

type RedactionListProps = {
  redactions: readonly Redaction[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRemove: (redaction: Redaction) => void;
};

/** The page's redactions as a list: the keyboard and screen-reader way to review and remove them. */
export function RedactionList({ redactions, selectedId, onSelect, onRemove }: RedactionListProps) {
  return (
    <section aria-label="Redactions on this page" className="grid gap-2">
      <h3 className="m-0 text-label font-medium">On this page</h3>
      {redactions.length === 0 ? (
        <p className="m-0 text-body-sm text-muted-foreground">Nothing marked on this page yet.</p>
      ) : (
        <ul className="m-0 grid max-h-72 list-none gap-1 overflow-y-auto p-0">
          {redactions.map((redaction, index) => {
            const Icon = redaction.kind === "box" ? Square : Search;
            const description = redaction.kind === "box" ? `Box ${boxNumber(redactions, index)}` : describeRedaction(redaction);
            return (
              <li
                key={redaction.id}
                className={cn("flex items-center gap-2 rounded-md px-2 py-1 hover:bg-muted/50", selectedId === redaction.id && "bg-muted")}
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-sm bg-foreground text-background" aria-hidden="true">
                  <Icon className="size-3.5" strokeWidth={2} />
                </span>
                {redaction.kind === "box" ? (
                  <button
                    type="button"
                    onClick={() => onSelect(redaction.id)}
                    className="min-w-0 flex-1 truncate rounded-sm text-left text-body-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {description}
                  </button>
                ) : (
                  <span className="min-w-0 flex-1 truncate text-body-sm">{description}</span>
                )}
                <Button variant="ghost" size="icon" onClick={() => onRemove(redaction)} aria-label={`Remove ${description}`}>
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

/** Boxes are numbered in the order they appear among this page's boxes, matching the page overlay. */
function boxNumber(redactions: readonly Redaction[], index: number) {
  return redactions.slice(0, index + 1).filter((r) => r.kind === "box").length;
}
