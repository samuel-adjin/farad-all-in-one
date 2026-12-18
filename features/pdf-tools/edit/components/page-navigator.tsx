"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageImage } from "@/features/pdf-tools/shared/components/page-image";
import type { PageThumbnails, PreviewFile } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { cn } from "@/lib/utils";

type PageNavigatorProps = {
  file: PreviewFile;
  pageIndex: number;
  pageCount: number;
  editedPages: ReadonlySet<number>;
  thumbnails: PageThumbnails;
  onGoTo: (index: number) => void;
};

export function PageNavigator({ file, pageIndex, pageCount, editedPages, thumbnails, onGoTo }: PageNavigatorProps) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pages" className="grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" size="sm" onClick={() => onGoTo(pageIndex - 1)} disabled={pageIndex === 0}>
          <ChevronLeft aria-hidden="true" strokeWidth={1.75} />
          Previous
        </Button>
        <span className="text-body-sm text-muted-foreground">
          Page <span className="font-mono text-foreground">{pageIndex + 1}</span> of{" "}
          <span className="font-mono text-foreground">{pageCount}</span>
        </span>
        <Button variant="outline" size="sm" onClick={() => onGoTo(pageIndex + 1)} disabled={pageIndex >= pageCount - 1}>
          Next
          <ChevronRight aria-hidden="true" strokeWidth={1.75} />
        </Button>
      </div>
      <ol className="flex list-none gap-2 overflow-x-auto p-1">
        {Array.from({ length: pageCount }, (_, index) => {
          const current = index === pageIndex;
          const edited = editedPages.has(index);
          return (
            <li key={index} className="shrink-0">
              <button
                type="button"
                onClick={() => onGoTo(index)}
                aria-current={current ? "page" : undefined}
                aria-label={`Page ${index + 1}${edited ? ", edited" : ""}`}
                className={cn(
                  "relative grid w-16 gap-1 rounded-sm border border-border p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  current && "border-primary bg-accent",
                )}
              >
                <PageImage thumbnails={thumbnails} file={file} pageIndex={index} className="aspect-[3/4] w-full rounded-[2px]" />
                <span className="font-mono text-caption">{index + 1}</span>
                {edited ? <span className="absolute top-1 right-1 size-2 rounded-full bg-primary" aria-hidden="true" /> : null}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
