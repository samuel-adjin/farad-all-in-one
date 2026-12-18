"use client";

import { useState } from "react";
import { ArrowDownAZ, CircleAlert, Info, Merge, Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { useMergePdf, type MergeController } from "../hooks/use-merge-pdf";
import { usePageThumbnails, type PageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { formatBytes, formatPages, pluralFiles } from "@/features/pdf-tools/shared/utils/format";
import { FileList } from "./file-list";
import { LargeFileUpsell } from "./large-file-upsell";
import { PagesPanel } from "./pages-panel";
import { ProcessingCard } from "./processing-card";
import { RejectedFiles } from "./rejected-files";
import { SuccessCard } from "./success-card";
import { ViewToggle, type MergeView } from "./view-toggle";

const ACCEPT = "application/pdf,.pdf";

export function MergeTool() {
  const merge = useMergePdf();
  const thumbnails = usePageThumbnails(merge.files.map((f) => f.id));
  const [view, setView] = useState<MergeView>("files");
  const [filterFileId, setFilterFileId] = useState<string | null>(null);
  const isEmpty = merge.files.length === 0 && merge.rejected.length === 0;

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="sr-only" role="status" aria-live="polite">
        {merge.announcement}
      </p>
      {merge.phase === "success" && merge.result ? (
        <SuccessCard result={merge.result} onRestart={merge.reset} />
      ) : merge.phase === "processing" ? (
        <ProcessingCard
          files={merge.contributingFiles}
          order={merge.includedPages.map((p) => p.fileId)}
          progress={merge.progress}
          onCancel={merge.cancel}
        />
      ) : isEmpty ? (
        <EmptyDropZone onFiles={merge.addFiles} limitBytes={merge.freeLimitBytes} />
      ) : (
        <EditorCard
          merge={merge}
          thumbnails={thumbnails}
          view={view}
          onViewChange={setView}
          filterFileId={filterFileId}
          onFilterChange={setFilterFileId}
        />
      )}
    </div>
  );
}

function EmptyDropZone({ onFiles, limitBytes }: { onFiles: (files: File[]) => void; limitBytes: number }) {
  return (
    <FileDropZone
      onFiles={onFiles}
      accept={ACCEPT}
      className="grid justify-items-center gap-3 rounded-xl border-[1.5px] border-dashed border-input bg-card px-4 py-7 text-center md:px-6 md:py-16"
      overClassName="border-solid border-primary bg-accent"
    >
      {({ openPicker, isOver }) => (
        <>
          <div
            className={
              isOver
                ? "grid size-12 place-items-center rounded-lg bg-primary text-primary-foreground"
                : "grid size-12 place-items-center rounded-lg bg-accent text-accent-foreground"
            }
          >
            <Upload className="size-6" aria-hidden="true" strokeWidth={1.75} />
          </div>
          <p className="m-0 text-[17px] leading-6 font-semibold">
            <span className="hidden md:inline">Drop PDFs here</span>
            <span className="md:hidden">Choose the PDFs to merge</span>
          </p>
          <p className="m-0 hidden text-body-sm text-muted-foreground md:block">or</p>
          <Button size="lg" onClick={openPicker}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            Choose files
          </Button>
          <p className="m-0 text-body-sm text-muted-foreground">
            Add 2 or more PDFs · up to {formatBytes(limitBytes)} each
          </p>
          <PrivacyNote className="mt-2" title="Processed in your browser.">
            Files never leave your device.
          </PrivacyNote>
        </>
      )}
    </FileDropZone>
  );
}

type EditorCardProps = {
  merge: MergeController;
  thumbnails: PageThumbnails;
  view: MergeView;
  onViewChange: (view: MergeView) => void;
  filterFileId: string | null;
  onFilterChange: (fileId: string | null) => void;
};

function EditorCard({ merge, thumbnails, view, onViewChange, filterFileId, onFilterChange }: EditorCardProps) {
  const { files, readyFiles, problemFiles, rejected } = merge;
  const totalPages = merge.includedPages.length;
  const totalBytes = files.reduce((sum, f) => sum + f.file.size, 0);
  const hasTooLarge = rejected.some((r) => r.reason === "too-large");
  const showError = problemFiles.length > 0 || merge.mergeFailed;
  const firstProblem = problemFiles[0];
  const needsMore = readyFiles.length < 2 && !merge.pagesCustomized && !merge.isChecking && problemFiles.length === 0;
  const noPages = readyFiles.length > 0 && totalPages === 0;
  const previewPages = (fileId: string) => {
    onFilterChange(fileId);
    onViewChange("pages");
  };

  return (
    <FileDropZone
      onFiles={merge.addFiles}
      accept={ACCEPT}
      className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl"
      overClassName="ring-2 ring-primary"
    >
      {({ openPicker }) => (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-3 md:px-5 md:py-4">
            <div>
              <span className="text-label font-medium">{pluralFiles(files.length)}</span>{" "}
              <span className="font-mono text-body-sm text-muted-foreground">
                · {showError ? "—" : totalPages} pages · {formatBytes(totalBytes)}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <ViewToggle value={view} onChange={onViewChange} />
              {view === "files" ? (
                <Button variant="ghost" size="sm" onClick={merge.sortByName} disabled={files.length < 2}>
                  <ArrowDownAZ aria-hidden="true" strokeWidth={1.75} />
                  Sort A–Z
                </Button>
              ) : null}
              <Button variant="outline" size="sm" onClick={openPicker}>
                <Plus aria-hidden="true" strokeWidth={1.75} />
                Add files
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 p-3 md:p-5">
            {showError ? (
              <div role="alert" className="flex gap-3 rounded-md bg-destructive-subtle px-4 py-3 text-label font-normal text-destructive">
                <CircleAlert className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                <div>
                  <b className="font-semibold">We couldn’t merge these files.</b>{" "}
                  {firstProblem
                    ? firstProblem.status === "encrypted"
                      ? `${firstProblem.file.name} is password-protected. Remove it and merge the rest.`
                      : `${firstProblem.file.name} is damaged and can’t be read. Remove it and merge the rest.`
                    : "Something went wrong while building the PDF. Try again, or remove files one at a time to find the problem."}
                </div>
              </div>
            ) : view === "files" && merge.pagesInterleaved ? (
              <p className="m-0 flex gap-2 rounded-md bg-warning-subtle px-3 py-2 text-body-sm">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                You’ve mixed pages from different files. Moving a file here groups its pages back together. Excluded
                pages stay excluded.
              </p>
            ) : view === "files" && files.length > 0 ? (
              <p id="merge-reorder-help" className="m-0 text-body-sm text-muted-foreground">
                <span className="hidden md:inline">Drag to reorder, or focus a handle and use ↑ ↓.</span>
                <span className="md:hidden">Use the handle and ↑ ↓, or drag. Page 1 starts with the top file.</span>
              </p>
            ) : null}

            {view === "pages" ? (
              <PagesPanel merge={merge} thumbnails={thumbnails} filterFileId={filterFileId} onFilterChange={onFilterChange} />
            ) : files.length > 0 ? (
              <FileList
                files={files}
                pages={merge.pages}
                thumbnails={thumbnails}
                onMove={merge.moveFile}
                onRemove={merge.removeFile}
                onPreviewPages={previewPages}
              />
            ) : null}

            <RejectedFiles files={rejected} limitBytes={merge.freeLimitBytes} onDismiss={merge.dismissRejected} />
            {hasTooLarge ? <LargeFileUpsell /> : null}

            {!hasTooLarge ? (
              <button
                type="button"
                onClick={openPicker}
                className="flex items-center justify-center gap-2 rounded-lg border-[1.5px] border-dashed border-input bg-card p-5 hover:bg-muted"
              >
                <Plus className="size-4" aria-hidden="true" strokeWidth={1.75} />
                <span className="text-label font-medium">Add more PDFs</span>
                <span className="hidden text-body-sm text-muted-foreground md:inline">or drop them here</span>
              </button>
            ) : null}

            {readyFiles.length > 0 ? (
              <div className="mt-2 grid gap-1.5">
                <label htmlFor="merge-output-name" className="text-label font-medium">
                  File name
                </label>
                <input
                  id="merge-output-name"
                  className="h-10 w-full rounded-md border border-input bg-card px-3 text-body text-foreground"
                  value={merge.outputName}
                  onChange={(event) => merge.setOutputName(event.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
            ) : null}
          </div>

          <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-4 border-t border-border bg-background p-3 md:static md:px-5 md:py-4">
            {showError ? (
              <span className="inline-flex items-center gap-1.5 text-body-sm text-muted-foreground">
                <Info className="size-4" aria-hidden="true" strokeWidth={1.75} />
                {pluralFiles(problemFiles.length || 1)} {problemFiles.length > 1 ? "need" : "needs"} attention
              </span>
            ) : needsMore ? (
              <span className="inline-flex items-center gap-1.5 text-body-sm text-muted-foreground">
                <Info className="size-4" aria-hidden="true" strokeWidth={1.75} />
                {view === "pages" && readyFiles.length === 1
                  ? "Add another PDF, or untick pages to keep only some"
                  : "Add at least 2 PDFs to merge"}
              </span>
            ) : noPages ? (
              <span className="inline-flex items-center gap-1.5 text-body-sm text-muted-foreground">
                <Info className="size-4" aria-hidden="true" strokeWidth={1.75} />
                Include at least 1 page
              </span>
            ) : (
              <PrivacyNote title="Processed in your browser.">Nothing is uploaded.</PrivacyNote>
            )}
            <Button
              size="lg"
              variant={hasTooLarge ? "outline" : "default"}
              className="w-full md:w-auto"
              onClick={merge.merge}
              aria-disabled={!merge.canMerge}
            >
              {hasTooLarge ? null : <Merge aria-hidden="true" strokeWidth={1.75} />}
              {hasTooLarge
                ? `Merge the other ${pluralFiles(readyFiles.length)}`
                : merge.pagesCustomized
                  ? `Merge ${formatPages(totalPages)}`
                  : `Merge ${pluralFiles(readyFiles.length)}`}
            </Button>
          </div>
        </>
      )}
    </FileDropZone>
  );
}
