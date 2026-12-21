"use client";

import { CircleAlert, Info, Plus, RotateCcw, RotateCw, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { usePageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { formatBytes, formatPages } from "@/features/pdf-tools/shared/utils/format";
import type { RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { useRotatePdf, type RotateController } from "../hooks/use-rotate-pdf";
import { RotatePagesGrid } from "./rotate-pages-grid";
import { RotateProcessingCard } from "./rotate-processing-card";
import { RotateSuccessCard } from "./rotate-success-card";

const ACCEPT = "application/pdf,.pdf";

export function RotateTool() {
  const rotate = useRotatePdf();
  const thumbnails = usePageThumbnails(rotate.source ? [rotate.source.id] : []);

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="sr-only" role="status" aria-live="polite">
        {rotate.announcement}
      </p>
      {rotate.phase === "success" && rotate.result ? (
        <RotateSuccessCard result={rotate.result} onBack={rotate.backToEditing} onRestart={rotate.reset} />
      ) : rotate.phase === "processing" ? (
        <RotateProcessingCard progress={rotate.progress} onCancel={rotate.cancel} />
      ) : rotate.source ? (
        <EditorCard rotate={rotate} thumbnails={thumbnails} />
      ) : (
        <EmptyDropZone rotate={rotate} />
      )}
    </div>
  );
}

function rejectText(reason: RejectReason, size: number, limit: number) {
  if (reason === "too-large") return `${formatBytes(size)} — over the ${formatBytes(limit)} size limit.`;
  return "This isn’t a PDF file.";
}

function EmptyDropZone({ rotate }: { rotate: RotateController }) {
  return (
    <FileDropZone
      onFiles={rotate.setFile}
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
            <span className="md:hidden">Choose the PDF to rotate</span>
          </p>
          <p className="m-0 hidden text-body-sm text-muted-foreground md:block">or</p>
          <Button size="lg" onClick={openPicker}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            Choose file
          </Button>
          <p className="m-0 text-body-sm text-muted-foreground">One PDF · up to {formatBytes(rotate.freeLimitBytes)}</p>
          {rotate.rejected ? (
            <div role="alert" className="flex items-center gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>
                <b className="font-semibold">{rotate.rejected.name}</b> wasn’t added.{" "}
                {rejectText(rotate.rejected.reason, rotate.rejected.size, rotate.freeLimitBytes)}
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

type EditorCardProps = { rotate: RotateController; thumbnails: ReturnType<typeof usePageThumbnails> };

function EditorCard({ rotate, thumbnails }: EditorCardProps) {
  const source = rotate.source;
  if (!source) return null;
  const problem = source.status === "encrypted" || source.status === "unreadable";
  const hint =
    source.status === "checking" ? "Reading your PDF…" : rotate.changed === 0 ? "Rotate at least 1 page" : null;

  return (
    <FileDropZone
      onFiles={rotate.setFile}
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
                {source.status === "ready" ? formatPages(rotate.pageCount) : "—"} · {formatBytes(source.file.size)}
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={openPicker}>
              Replace
            </Button>
            <Button variant="ghost" size="icon" onClick={rotate.removeFile} aria-label={`Remove ${source.file.name}`}>
              <X aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-3 md:p-5">
            {problem || rotate.saveFailed ? (
              <div role="alert" className="flex gap-3 rounded-md bg-destructive-subtle px-4 py-3 text-label font-normal text-destructive">
                <CircleAlert className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                <div>
                  <b className="font-semibold">We couldn’t rotate this file.</b>{" "}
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
                  <span className="text-body-sm text-muted-foreground">
                    <span className="font-mono text-foreground">{rotate.changed}</span> of{" "}
                    <span className="font-mono text-foreground">{rotate.pageCount}</span> pages rotated
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => rotate.rotateEveryPage(-90)}>
                      <RotateCcw aria-hidden="true" strokeWidth={1.75} />
                      All left
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => rotate.rotateEveryPage(90)}>
                      <RotateCw aria-hidden="true" strokeWidth={1.75} />
                      All right
                    </Button>
                    <Button variant="ghost" size="sm" onClick={rotate.resetRotations} disabled={rotate.changed === 0}>
                      Reset
                    </Button>
                  </div>
                </div>
                <RotatePagesGrid
                  file={source}
                  pageCount={rotate.pageCount}
                  rotations={rotate.rotations}
                  thumbnails={thumbnails}
                  onRotate={rotate.rotatePage}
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
            <Button size="lg" className="w-full md:w-auto" onClick={rotate.save} aria-disabled={!rotate.canSave}>
              <RotateCw aria-hidden="true" strokeWidth={1.75} />
              Save rotated PDF
            </Button>
          </div>
        </>
      )}
    </FileDropZone>
  );
}
