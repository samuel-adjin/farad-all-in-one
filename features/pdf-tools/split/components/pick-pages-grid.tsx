"use client";

import { Button } from "@/components/ui/button";
import { PageImage } from "@/features/pdf-tools/shared/components/page-image";
import type { PageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { cn } from "@/lib/utils";
import type { SplitFile } from "../hooks/use-split-pdf";

type PickPagesGridProps = {
  file: SplitFile;
  pageCount: number;
  picked: ReadonlySet<number>;
  thumbnails: PageThumbnails;
  onToggle: (index: number) => void;
  onSelectAll: () => void;
  onClear: () => void;
};

export function PickPagesGrid({ file, pageCount, picked, thumbnails, onToggle, onSelectAll, onClear }: PickPagesGridProps) {
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-body-sm text-muted-foreground">
          <span className="font-mono text-foreground">{picked.size}</span> of{" "}
          <span className="font-mono text-foreground">{pageCount}</span> selected
        </span>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={onSelectAll} disabled={picked.size === pageCount}>
            Select all
          </Button>
          <Button variant="ghost" size="sm" onClick={onClear} disabled={picked.size === 0}>
            Clear
          </Button>
        </div>
      </div>
      <ol aria-label={`Pages of ${file.file.name}`} className="grid list-none grid-cols-3 gap-3 p-0 sm:grid-cols-4 md:grid-cols-5">
        {Array.from({ length: pageCount }, (_, index) => {
          const checked = picked.has(index);
          return (
            <li key={index}>
              <label
                className={cn(
                  "grid cursor-pointer gap-1.5 rounded-md border border-border p-1.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                  checked && "border-primary bg-accent",
                )}
              >
                <PageImage thumbnails={thumbnails} file={file} pageIndex={index} className="aspect-[3/4] rounded-sm" />
                <span className="flex items-center gap-1.5 text-body-sm">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggle(index)}
                    aria-label={`Select page ${index + 1}`}
                    className="accent-primary"
                  />
                  <span className="font-mono">{index + 1}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
