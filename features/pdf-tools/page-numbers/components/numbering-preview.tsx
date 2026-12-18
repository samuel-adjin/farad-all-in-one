"use client";

import { cn } from "@/lib/utils";
import { PageImage } from "@/features/pdf-tools/shared/components/page-image";
import type { PageThumbnails, PreviewFile } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { formatLabel, splitPosition, type NumberingOptions } from "../utils/numbering";

type NumberingPreviewProps = {
  file: PreviewFile;
  options: NumberingOptions;
  pageCount: number;
  thumbnails: PageThumbnails;
};

/** The first numbered page with its label laid over it. Placement is indicative; the PDF is the source of truth. */
export function NumberingPreview({ file, options, pageCount, thumbnails }: NumberingPreviewProps) {
  const pageIndex = Math.min(Math.max(1, Number.isInteger(options.firstPage) ? options.firstPage : 1), pageCount) - 1;
  const label = formatLabel(options, pageIndex);
  const [edge, align] = splitPosition(options.position);

  return (
    <figure className="m-0 grid justify-items-center gap-2">
      <div className="relative w-full max-w-[220px] overflow-hidden rounded-sm border border-border shadow-sm">
        <PageImage thumbnails={thumbnails} file={file} pageIndex={pageIndex} size="large" className="aspect-[3/4]" />
        {label ? (
          <span
            aria-hidden="true"
            className={cn(
              "absolute rounded-xs bg-background/80 px-1 font-mono text-[10px] leading-4 text-foreground",
              edge === "top" ? "top-[6%]" : "bottom-[6%]",
              align === "left" ? "left-[8%]" : align === "right" ? "right-[8%]" : "left-1/2 -translate-x-1/2",
            )}
          >
            {label}
          </span>
        ) : null}
      </div>
      <figcaption className="text-body-sm text-muted-foreground">
        Page {pageIndex + 1}: <span className="font-mono text-foreground">{label ?? "—"}</span>
      </figcaption>
    </figure>
  );
}
