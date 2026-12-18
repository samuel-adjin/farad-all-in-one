"use client";

import { ArrowDownUp, CircleAlert, Info, Layers, Plus, RotateCcw, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { usePageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { formatBytes, formatPages } from "@/features/pdf-tools/shared/utils/format";
import type { RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { useReorderPdf, type ReorderController } from "../hooks/use-reorder-pdf";
import { ReorderPagesGrid } from "./reorder-pages-grid";
import { ReorderProcessingCard } from "./reorder-processing-card";
import { ReorderSuccessCard } from "./reorder-success-card";

const ACCEPT = "application/pdf,.pdf";

export function ReorderTool() {
  const reorder = useReorderPdf();
  const thumbnails = usePageThumbnails(reorder.source ? [reorder.source.id] : []);

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="sr-only" role="status" aria-live="polite">
        {reorder.announcement}
      </p>
      {reorder.phase === "success" && reorder.result ? (
        <ReorderSuccessCard result={reorder.result} onBack={reorder.backToEditing} onRestart={reorder.reset} />
      ) : reorder.phase === "processing" ? (
        <ReorderProcessingCard progress={reorder.progress} onCancel={reorder.cancel} />
      ) : reorder.source ? (
        <EditorCard reorder={reorder} thumbnails={thumbnails} />
      ) : (
        <EmptyDropZone reorder={reorder} />
      )}
    </div>
  );
}

function rejectText(reason: RejectReason, size: number, limit: number) {
  if (reason === "too-large") return `${formatBytes(size)} — over the ${formatBytes(limit)} free limit.`;
  return "This isn’t a PDF file.";
}

function EmptyDropZone({ reorder }: { reorder: ReorderController }) {
  return (
    <FileDropZone
      onFiles={reorder.setFile}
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
            <span className="md:hidden">Choose the PDF to reorder</span>
          </p>
          <p className="m-0 hidden text-body-sm text-muted-foreground md:block">or</p>
          <Button size="lg" onClick={openPicker}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            Choose file
          </Button>
          <p className="m-0 text-body-sm text-muted-foreground">One PDF · up to {formatBytes(reorder.freeLimitBytes)}</p>
          {reorder.rejected ? (
            <div role="alert" className="flex items-center gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>
                <b className="font-semibold">{reorder.rejected.name}</b> wasn’t added.{" "}
                {rejectText(reorder.rejected.reason, reorder.rejected.size, reorder.freeLimitBytes)}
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

type EditorCardProps = { reorder: ReorderController; thumbnails: ReturnType<typeof usePageThumbnails> };

function EditorCard({ reorder, thumbnails }: EditorCardProps) {
  const source = reorder.source;
  if (!source) return null;
  const problem = source.status === "encrypted" || source.status === "unreadable";
  const hint =
    source.status === "checking" ? "Reading your PDF…" : !reorder.reordered ? "Move at least 1 page" : null;

  return (
    <FileDropZone
      onFiles={reorder.setFile}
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
                {source.status === "ready" ? formatPages(reorder.pageCount) : "—"} · {formatBytes(source.file.size)}
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={openPicker}>
              Replace
            </Button>
            <Button variant="ghost" size="icon" onClick={reorder.removeFile} aria-label={`Remove ${source.file.name}`}>
              <X aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-3 md:p-5">
            {problem || reorder.saveFailed ? (
              <div role="alert" className="flex gap-3 rounded-md bg-destructive-subtle px-4 py-3 text-label font-normal text-destructive">
                <CircleAlert className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                <div>
                  <b className="font-semibold">We couldn’t reorder this file.</b>{" "}
                  {source.status === "encrypted"
                    ? `${source.file.name} is password-protected. Remove the password and try again.`
                    : source.status === "unreadable"
                      ? `${source.file.name} is damaged and can’t be read. Try another copy.`
                      : "Something went wrong while saving the PDF. Try again."}
                </div>
              </div>
            ) : null}

            {source.status === "ready" ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p id="reorder-pages-help" className="m-0 text-body-sm text-muted-foreground">
                    <span className="hidden md:inline">Drag pages into place, or focus a handle and use the arrow keys.</span>
                    <span className="md:hidden">Use the arrows to move pages.</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={reorder.reversePages}>
                      <ArrowDownUp aria-hidden="true" strokeWidth={1.75} />
                      Reverse
                    </Button>
                    <Button variant="ghost" size="sm" onClick={reorder.resetOrder} disabled={!reorder.reordered}>
                      <RotateCcw aria-hidden="true" strokeWidth={1.75} />
                      Reset
                    </Button>
                  </div>
                </div>
                <ReorderPagesGrid
                  file={source}
                  order={reorder.order}
                  thumbnails={thumbnails}
                  onMove={reorder.movePage}
                  helpId="reorder-pages-help"
                />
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
            <Button size="lg" className="w-full md:w-auto" onClick={reorder.save} aria-disabled={!reorder.canSave}>
              <Layers aria-hidden="true" strokeWidth={1.75} />
              Save reordered PDF
            </Button>
          </div>
        </>
      )}
    </FileDropZone>
  );
}
