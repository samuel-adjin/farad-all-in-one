"use client";

import { useId } from "react";
import { Minus, Plus, Type } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TEXT_SIZES, type FillSignController } from "../hooks/use-fill-sign";

/** Turns click-to-type on and off and sets the size of new text. */
export function TextControls({ fill }: { fill: FillSignController }) {
  const id = useId();
  const { textSize, setTextSize } = fill;

  return (
    <section aria-labelledby={`${id}-title`} className="grid gap-3 rounded-md border border-border bg-background p-3 md:p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id={`${id}-title`} className="m-0 text-label font-semibold">
          Type on the page
        </h2>
        <Button
          variant={fill.textMode ? "default" : "outline"}
          size="sm"
          aria-pressed={fill.textMode}
          onClick={() => fill.setTextMode(!fill.textMode)}
        >
          <Type aria-hidden="true" strokeWidth={1.75} />
          Add text
        </Button>
      </div>
      <p className="m-0 text-body-sm text-muted-foreground">
        {fill.textMode
          ? "Click anywhere on the page, type, then press Enter. Double-click text to change it."
          : "Turn on Add text, then click where you want to type."}
      </p>
      <div className="flex items-center gap-2" role="group" aria-label="Text size">
        <span className="flex-1 text-body-sm">
          Text size <span className="font-mono">{textSize}</span> pt
        </span>
        <Button
          variant="outline"
          size="icon"
          className="size-8"
          aria-label="Smaller text"
          disabled={textSize <= TEXT_SIZES.min}
          onClick={() => setTextSize(Math.max(TEXT_SIZES.min, textSize - TEXT_SIZES.step))}
        >
          <Minus aria-hidden="true" strokeWidth={1.75} />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="size-8"
          aria-label="Larger text"
          disabled={textSize >= TEXT_SIZES.max}
          onClick={() => setTextSize(Math.min(TEXT_SIZES.max, textSize + TEXT_SIZES.step))}
        >
          <Plus aria-hidden="true" strokeWidth={1.75} />
        </Button>
      </div>
    </section>
  );
}
