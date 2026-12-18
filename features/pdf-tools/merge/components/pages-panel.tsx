"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { MergeController } from "../hooks/use-merge-pdf";
import type { PageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { FileTag } from "./file-tag";
import { PageGrid } from "./page-grid";
import { PagePreviewDialog } from "./page-preview-dialog";

type PagesPanelProps = {
  merge: MergeController;
  thumbnails: PageThumbnails;
  filterFileId: string | null;
  onFilterChange: (fileId: string | null) => void;
};

const CHIP = "inline-flex h-8 max-w-48 items-center gap-1.5 rounded-full border border-input bg-card px-2.5 text-[13px] font-medium";

export function PagesPanel({ merge, thumbnails, filterFileId, onFilterChange }: PagesPanelProps) {
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const { pages, readyFiles, includedPages } = merge;
  // A removed file can leave a stale filter behind; fall back to all pages.
  const filter = readyFiles.some((f) => f.id === filterFileId) ? filterFileId : null;
  const excluded = pages.length - includedPages.length;

  if (readyFiles.length === 0) {
    return <p className="m-0 text-body-sm text-muted-foreground">Pages appear here once your files have been read.</p>;
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Show pages from">
        <button
          type="button"
          aria-pressed={filter === null}
          onClick={() => onFilterChange(null)}
          className={cn(CHIP, filter === null && "border-primary bg-accent text-accent-foreground")}
        >
          All files
        </button>
        {readyFiles.map((file) => (
          <button
            key={file.id}
            type="button"
            aria-pressed={filter === file.id}
            aria-label={`Only ${file.file.name}`}
            onClick={() => onFilterChange(file.id)}
            className={cn(CHIP, filter === file.id && "border-primary bg-accent text-accent-foreground")}
          >
            <FileTag tag={file.tag} className="bg-transparent px-0" />
            <span className="truncate">{file.file.name}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id="merge-pages-help" className="m-0 text-body-sm text-muted-foreground">
          Untick a page to leave it out. Drag pages to reorder, or use{" "}
          <span className="hidden sm:inline">a handle with the arrow keys or </span>the ⋯ menu.
        </p>
        <div className="flex items-center gap-2">
          <span className="font-mono text-body-sm text-muted-foreground tabular-nums">
            {includedPages.length} of {pages.length} pages
            {excluded > 0 ? ` · ${excluded} excluded` : ""}
          </span>
          <Button variant="ghost" size="sm" onClick={merge.resetPages} disabled={!merge.pagesCustomized}>
            <RotateCcw aria-hidden="true" strokeWidth={1.75} />
            Reset
          </Button>
        </div>
      </div>

      <PageGrid
        pages={pages}
        files={readyFiles}
        filterFileId={filter}
        thumbnails={thumbnails}
        onToggle={merge.togglePage}
        onMove={merge.movePage}
        onPreview={setPreviewIndex}
      />

      {includedPages.length === 0 ? (
        <p role="alert" className="m-0 text-body-sm text-destructive">
          Every page is excluded. Tick at least one page to create a PDF.
        </p>
      ) : null}

      <PagePreviewDialog
        index={previewIndex}
        pages={pages}
        files={readyFiles}
        thumbnails={thumbnails}
        onIndexChange={setPreviewIndex}
        onToggle={merge.togglePage}
      />
    </div>
  );
}
