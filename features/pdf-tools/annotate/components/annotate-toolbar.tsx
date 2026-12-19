"use client";

import { Highlighter, MessageSquarePlus, PenLine, Redo2, Undo2, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PEN_WIDTHS, type AnnotateController, type AnnotateTool } from "../hooks/use-annotate-pdf";
import { HIGHLIGHT_COLORS, PEN_COLORS } from "../utils/annotations";

const TOOLS: { id: AnnotateTool; label: string; icon: LucideIcon }[] = [
  { id: "highlight", label: "Highlight", icon: Highlighter },
  { id: "note", label: "Comment", icon: MessageSquarePlus },
  { id: "draw", label: "Draw", icon: PenLine },
];

type SwatchesProps = {
  label: string;
  colors: readonly { name: string; value: string }[];
  value: string;
  onChange: (value: string) => void;
};

function Swatches({ label, colors, value, onChange }: SwatchesProps) {
  return (
    <div role="radiogroup" aria-label={label} className="flex items-center gap-1">
      {colors.map((color) => (
        <button
          key={color.value}
          type="button"
          role="radio"
          aria-checked={value === color.value}
          aria-label={color.name}
          title={color.name}
          onClick={() => onChange(color.value)}
          className={cn(
            "size-7 rounded-full border-2 border-transparent outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            value === color.value && "border-foreground",
          )}
        >
          <span className="block size-full rounded-full border border-border" style={{ backgroundColor: color.value }} />
        </button>
      ))}
    </div>
  );
}

export function AnnotateToolbar({ annotate }: { annotate: AnnotateController }) {
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Annotation tools">
        {TOOLS.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            variant="outline"
            size="sm"
            aria-pressed={annotate.tool === id}
            className="aria-pressed:bg-accent aria-pressed:text-accent-foreground"
            onClick={() => annotate.setTool(id)}
          >
            <Icon aria-hidden="true" strokeWidth={1.75} />
            {label}
          </Button>
        ))}
        <div className="ms-auto flex gap-1">
          <Button variant="ghost" size="sm" onClick={annotate.undo} disabled={!annotate.canUndo}>
            <Undo2 aria-hidden="true" strokeWidth={1.75} />
            Undo
          </Button>
          <Button variant="ghost" size="sm" onClick={annotate.redo} disabled={!annotate.canRedo}>
            <Redo2 aria-hidden="true" strokeWidth={1.75} />
            Redo
          </Button>
          <Button variant="ghost" size="sm" onClick={annotate.clearAll} disabled={annotate.annotations.length === 0}>
            Clear all
          </Button>
        </div>
      </div>

      {annotate.tool === "highlight" ? (
        <Swatches label="Highlight colour" colors={HIGHLIGHT_COLORS} value={annotate.highlightColor} onChange={annotate.setHighlightColor} />
      ) : annotate.tool === "draw" ? (
        <div className="flex flex-wrap items-center gap-4">
          <Swatches label="Pen colour" colors={PEN_COLORS} value={annotate.penColor} onChange={annotate.setPenColor} />
          <div role="radiogroup" aria-label="Pen thickness" className="flex items-center gap-1">
            {PEN_WIDTHS.map((width) => (
              <Button
                key={width}
                variant="ghost"
                size="sm"
                role="radio"
                aria-checked={annotate.penWidth === width}
                aria-label={`${width} point line`}
                className="aria-checked:bg-accent aria-checked:text-accent-foreground"
                onClick={() => annotate.setPenWidth(width)}
              >
                <span className="block w-5 rounded-full bg-current" style={{ height: width + 1 }} aria-hidden="true" />
              </Button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
