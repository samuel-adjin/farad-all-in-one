"use client";

import { RotateCcw, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageImage } from "@/features/pdf-tools/shared/components/page-image";
import type { PageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { cn } from "@/lib/utils";
import type { RotateFile } from "../hooks/use-rotate-pdf";
import { rotationOf, type Rotations } from "../utils/rotation";

type RotatePagesGridProps = {
  file: RotateFile;
  pageCount: number;
  rotations: Rotations;
  thumbnails: PageThumbnails;
  onRotate: (index: number, delta: number) => void;
};

export function RotatePagesGrid({ file, pageCount, rotations, thumbnails, onRotate }: RotatePagesGridProps) {
  return (
    <ol aria-label={`Pages of ${file.file.name}`} className="grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 md:grid-cols-4">
      {Array.from({ length: pageCount }, (_, index) => {
        const angle = rotationOf(rotations, index);
        const page = index + 1;
        return (
          <li
            key={index}
            className={cn("grid gap-1.5 rounded-md border border-border p-1.5", angle !== 0 && "border-primary bg-accent")}
          >
            {/* Square cell so 90° turns fit without shifting the grid. Previews already include the page's own rotation. */}
            <div className="relative grid aspect-square place-items-center overflow-hidden rounded-sm bg-muted/40">
              <div
                className="size-[78%] transition-transform duration-200 motion-reduce:transition-none"
                style={{ transform: `rotate(${angle}deg)` }}
              >
                <PageImage thumbnails={thumbnails} file={file} pageIndex={index} className="size-full rounded-sm shadow-sm" />
              </div>
              {angle !== 0 ? (
                <span className="absolute top-1 right-1 rounded-sm bg-primary px-1.5 font-mono text-caption text-primary-foreground">
                  {angle}°
                </span>
              ) : null}
            </div>
            <div className="flex items-center justify-between gap-1">
              <Button variant="ghost" size="icon" onClick={() => onRotate(index, -90)} aria-label={`Rotate page ${page} left`}>
                <RotateCcw aria-hidden="true" strokeWidth={1.75} />
              </Button>
              <span className="font-mono text-body-sm">{page}</span>
              <Button variant="ghost" size="icon" onClick={() => onRotate(index, 90)} aria-label={`Rotate page ${page} right`}>
                <RotateCw aria-hidden="true" strokeWidth={1.75} />
              </Button>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
