"use client";

import { Dialog } from "radix-ui";
import { ChevronLeft, ChevronRight, Eye, EyeOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MergeFile } from "../hooks/use-merge-pdf";
import type { PageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import type { PageRef } from "../utils/page-order";
import { FileTag } from "./file-tag";
import { PageImage } from "@/features/pdf-tools/shared/components/page-image";

type PagePreviewDialogProps = {
  /** Full-order index of the page shown, or null when closed. */
  index: number | null;
  pages: readonly PageRef[];
  files: readonly MergeFile[];
  thumbnails: PageThumbnails;
  onIndexChange: (index: number | null) => void;
  onToggle: (id: string) => void;
};

export function PagePreviewDialog({ index, pages, files, thumbnails, onIndexChange, onToggle }: PagePreviewDialogProps) {
  const page = index === null ? undefined : pages[index];
  const file = page && files.find((f) => f.id === page.fileId);
  const open = Boolean(page && file);
  const outputPosition =
    page && index !== null && page.included ? pages.slice(0, index + 1).filter((p) => p.included).length : null;
  const includedTotal = pages.filter((p) => p.included).length;

  const go = (delta: number) => {
    if (index === null) return;
    const next = index + delta;
    if (next >= 0 && next < pages.length) onIndexChange(next);
  };

  return (
    <Dialog.Root open={open} onOpenChange={(next) => (next ? undefined : onIndexChange(null))}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-overlay" />
        <Dialog.Content
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") go(-1);
            if (event.key === "ArrowRight") go(1);
          }}
          className="fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-[640px] -translate-x-1/2 -translate-y-1/2 grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-xl border border-border bg-card shadow-lg"
        >
          {page && file && index !== null ? (
            <>
              <div className="flex items-start justify-between gap-3 border-b border-border p-4">
                <div className="min-w-0">
                  <Dialog.Title className="m-0 flex items-center gap-2 text-base leading-6 font-semibold">
                    <FileTag tag={file.tag} />
                    Page {page.pageIndex + 1} of {file.pageCount ?? "?"}
                  </Dialog.Title>
                  <Dialog.Description className="m-0 truncate text-body-sm text-muted-foreground">
                    {file.file.name} ·{" "}
                    {outputPosition ? `page ${outputPosition} of ${includedTotal} in the merged PDF` : "excluded from the merged PDF"}
                  </Dialog.Description>
                </div>
                <Dialog.Close asChild>
                  <Button variant="ghost" size="icon-sm" aria-label="Close preview">
                    <X aria-hidden="true" strokeWidth={1.75} />
                  </Button>
                </Dialog.Close>
              </div>

              <div className="overflow-auto bg-muted p-4">
                <PageImage
                  key={page.id}
                  thumbnails={thumbnails}
                  file={file}
                  pageIndex={page.pageIndex}
                  size="large"
                  className="mx-auto aspect-[3/4] w-full max-w-[520px] rounded-sm border border-border shadow-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-3">
                <div className="flex gap-1">
                  <Button variant="outline" size="icon-sm" aria-label="Previous page" disabled={index === 0} onClick={() => go(-1)}>
                    <ChevronLeft aria-hidden="true" strokeWidth={1.75} />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label="Next page"
                    disabled={index === pages.length - 1}
                    onClick={() => go(1)}
                  >
                    <ChevronRight aria-hidden="true" strokeWidth={1.75} />
                  </Button>
                </div>
                <Button variant={page.included ? "outline" : "default"} size="sm" onClick={() => onToggle(page.id)}>
                  {page.included ? (
                    <EyeOff aria-hidden="true" strokeWidth={1.75} />
                  ) : (
                    <Eye aria-hidden="true" strokeWidth={1.75} />
                  )}
                  {page.included ? "Exclude this page" : "Include this page"}
                </Button>
              </div>
            </>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
