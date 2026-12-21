"use client";

import { CircleAlert, Info, Plus, Split, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { usePageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { formatBytes, formatPages } from "@/features/pdf-tools/shared/utils/format";
import type { RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { useSplitPdf, type SplitController } from "../hooks/use-split-pdf";
import { ModeTabs } from "./mode-tabs";
import { PickPagesGrid } from "./pick-pages-grid";
import { RangesInput } from "./ranges-input";
import { SplitProcessingCard } from "./split-processing-card";
import { SplitSuccessCard } from "./split-success-card";

const ACCEPT = "application/pdf,.pdf";

export function SplitTool() {
  const split = useSplitPdf();
  const thumbnails = usePageThumbnails(split.source ? [split.source.id] : []);

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="sr-only" role="status" aria-live="polite">
        {split.announcement}
      </p>
      {split.phase === "success" ? (
        <SplitSuccessCard parts={split.parts} onBack={split.backToEditing} onRestart={split.reset} />
      ) : split.phase === "processing" ? (
        <SplitProcessingCard partCount={split.groups.length} progress={split.progress} onCancel={split.cancel} />
      ) : split.source ? (
        <EditorCard split={split} thumbnails={thumbnails} />
      ) : (
        <EmptyDropZone split={split} />
      )}
    </div>
  );
}

function rejectText(reason: RejectReason, size: number, limit: number) {
  if (reason === "too-large") return `${formatBytes(size)} — over the ${formatBytes(limit)} size limit.`;
  return "This isn’t a PDF file.";
}

function EmptyDropZone({ split }: { split: SplitController }) {
  return (
    <FileDropZone
      onFiles={split.setFile}
      accept={ACCEPT}
      multiple={false}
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
            <span className="hidden md:inline">Drop a PDF here</span>
            <span className="md:hidden">Choose the PDF to split</span>
          </p>
          <p className="m-0 hidden text-body-sm text-muted-foreground md:block">or</p>
          <Button size="lg" onClick={openPicker}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            Choose file
          </Button>
          <p className="m-0 text-body-sm text-muted-foreground">One PDF · up to {formatBytes(split.freeLimitBytes)}</p>
          {split.rejected ? (
            <div role="alert" className="flex items-center gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>
                <b className="font-semibold">{split.rejected.name}</b> wasn’t added.{" "}
                {rejectText(split.rejected.reason, split.rejected.size, split.freeLimitBytes)}
              </span>
            </div>
          ) : null}
          <PrivacyNote className="mt-2" title="Processed in your browser.">
            Files never leave your device.
          </PrivacyNote>
        </>
      )}
    </FileDropZone>
  );
}

type EditorCardProps = { split: SplitController; thumbnails: ReturnType<typeof usePageThumbnails> };

function EditorCard({ split, thumbnails }: EditorCardProps) {
  const source = split.source;
  if (!source) return null;
  const problem = source.status === "encrypted" || source.status === "unreadable";
  const partCount = split.groups.length;

  const hint =
    source.status === "checking"
      ? "Reading your PDF…"
      : split.mode === "ranges" && !split.rangesText.trim()
        ? "Enter the pages to extract"
        : split.mode === "ranges" && split.rangesError
          ? "Fix the page ranges"
          : split.mode === "pick" && split.picked.size === 0
            ? "Select at least 1 page"
            : null;

  return (
    <FileDropZone
      onFiles={split.setFile}
      accept={ACCEPT}
      multiple={false}
      className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl"
      overClassName="ring-2 ring-primary"
    >
      {({ openPicker }) => (
        <>
          <div className="flex items-center gap-3 border-b border-border p-3 md:px-5 md:py-4">
            <FileThumb />
            <div className="min-w-0 flex-1">
              <div className="truncate text-label font-medium">{source.file.name}</div>
              <div className="font-mono text-body-sm text-muted-foreground">
                {source.status === "ready" ? formatPages(split.pageCount) : "—"} · {formatBytes(source.file.size)}
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={openPicker}>
              Replace
            </Button>
            <Button variant="ghost" size="icon" onClick={split.removeFile} aria-label={`Remove ${source.file.name}`}>
              <X aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 p-3 md:p-5">
            {problem || split.splitFailed ? (
              <div role="alert" className="flex gap-3 rounded-md bg-destructive-subtle px-4 py-3 text-label font-normal text-destructive">
                <CircleAlert className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                <div>
                  <b className="font-semibold">We couldn’t split this file.</b>{" "}
                  {source.status === "encrypted"
                    ? `${source.file.name} is password-protected. Remove the password and try again.`
                    : source.status === "unreadable"
                      ? `${source.file.name} is damaged and can’t be read. Try another copy.`
                      : "Something went wrong while building the PDFs. Try again."}
                </div>
              </div>
            ) : null}

            {source.status === "ready" ? (
              <>
                <ModeTabs value={split.mode} onChange={split.setMode} />
                {split.mode === "ranges" ? (
                  <RangesInput
                    value={split.rangesText}
                    onChange={split.setRangesText}
                    pageCount={split.pageCount}
                    ranges={split.ranges}
                    error={split.rangesError}
                  />
                ) : split.mode === "every" ? (
                  <p className="m-0 flex gap-2 rounded-md bg-muted px-3 py-2 text-body-sm">
                    <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                    Each of the {split.pageCount} pages becomes its own PDF.
                  </p>
                ) : (
                  <PickPagesGrid
                    file={source}
                    pageCount={split.pageCount}
                    picked={split.picked}
                    thumbnails={thumbnails}
                    onToggle={split.togglePage}
                    onSelectAll={split.selectAll}
                    onClear={split.clearSelection}
                  />
                )}
              </>
            ) : null}
          </div>

          <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-4 border-t border-border bg-background p-3 md:static md:px-5 md:py-4">
            {hint && !problem ? (
              <span className="inline-flex items-center gap-1.5 text-body-sm text-muted-foreground">
                <Info className="size-4" aria-hidden="true" strokeWidth={1.75} />
                {hint}
              </span>
            ) : (
              <PrivacyNote title="Processed in your browser.">Nothing is uploaded.</PrivacyNote>
            )}
            <Button size="lg" className="w-full md:w-auto" onClick={split.split} aria-disabled={!split.canSplit}>
              <Split aria-hidden="true" strokeWidth={1.75} />
              {split.mode === "pick"
                ? `Extract ${formatPages(split.picked.size)}`
                : partCount > 0
                  ? `Split into ${partCount === 1 ? "1 file" : `${partCount} files`}`
                  : "Split PDF"}
            </Button>
          </div>
        </>
      )}
    </FileDropZone>
  );
}
