"use client";

import { useEffect, useRef } from "react";
import { FileX } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MergeFile } from "../hooks/use-merge-pdf";
import type { PageThumbnails, ThumbnailSize } from "../hooks/use-page-thumbnails";

type PageImageProps = {
  thumbnails: PageThumbnails;
  file: MergeFile;
  pageIndex: number;
  size?: ThumbnailSize;
  className?: string;
};

/** A rendered page that only starts rendering once it scrolls near the viewport. */
export function PageImage({ thumbnails, file, pageIndex, size = "thumb", className }: PageImageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { request, getUrl, hasFailed } = thumbnails;
  const url = getUrl(file.id, pageIndex, size);
  const failed = hasFailed(file.id, pageIndex, size);

  useEffect(() => {
    const element = ref.current;
    if (url || failed || !element) return;
    const start = () => request(file.id, file.file, pageIndex, size);
    if (typeof IntersectionObserver === "undefined") {
      start();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        start();
      },
      { rootMargin: "200px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [url, failed, request, file.id, file.file, pageIndex, size]);

  return (
    <div ref={ref} className={cn("relative grid place-items-center overflow-hidden bg-card", className)}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- local blob: URL; next/image cannot optimize it
        <img src={url} alt="" draggable={false} className="size-full object-contain" />
      ) : failed ? (
        <span className="grid justify-items-center gap-1 p-2 text-center text-caption text-muted-foreground">
          <FileX className="size-5" aria-hidden="true" strokeWidth={1.75} />
          No preview
        </span>
      ) : (
        <span className="size-full animate-pulse bg-muted" aria-hidden="true" />
      )}
    </div>
  );
}
