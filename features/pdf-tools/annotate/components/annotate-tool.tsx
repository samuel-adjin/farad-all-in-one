"use client";

import { CircleAlert, Highlighter, Info, Plus, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { PageNavigator } from "@/features/pdf-tools/shared/components/page-navigator";
import { usePageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { formatBytes, formatPages } from "@/features/pdf-tools/shared/utils/format";
import type { RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { useAnnotatePdf, type AnnotateController } from "../hooks/use-annotate-pdf";
import { pagesWithAnnotations } from "../utils/annotations";
import { AnnotateProcessingCard } from "./annotate-processing-card";
import { AnnotateSuccessCard } from "./annotate-success-card";
import { PageAnnotator } from "./page-annotator";

const ACCEPT = "application/pdf,.pdf";

export function AnnotateTool() {
  const annotate = useAnnotatePdf();
  const thumbnails = usePageThumbnails(annotate.source ? [annotate.source.id] : []);

  return (
    <div className="mx-auto max-w-[1040px]">
      <p className="sr-only" role="status" aria-live="polite">
        {annotate.announcement}
      </p>
      {annotate.phase === "success" && annotate.result ? (
        <AnnotateSuccessCard result={annotate.result} onBack={annotate.backToEditing} onRestart={annotate.reset} />
      ) : annotate.phase === "processing" ? (
        <AnnotateProcessingCard progress={annotate.progress} onCancel={annotate.cancel} />
      ) : annotate.source ? (
        <AnnotatorCard annotate={annotate} thumbnails={thumbnails} />
      ) : (
        <EmptyDropZone annotate={annotate} />
      )}
    </div>
  );
}

function rejectText(reason: RejectReason, size: number, limit: number) {
  if (reason === "too-large") return `${formatBytes(size)} — over the ${formatBytes(limit)} free limit.`;
  return "This isn’t a PDF file.";
}

function EmptyDropZone({ annotate }: { annotate: AnnotateController }) {
  return (
    <FileDropZone
      onFiles={annotate.setFile}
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
            <span className="md:hidden">Choose the PDF to annotate</span>
          </p>
          <p className="m-0 hidden text-body-sm text-muted-foreground md:block">or</p>
          <Button size="lg" onClick={openPicker}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            Choose file
          </Button>
          <p className="m-0 text-body-sm text-muted-foreground">One PDF · up to {formatBytes(annotate.freeLimitBytes)}</p>
          {annotate.rejected ? (
            <div role="alert" className="flex items-center gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>
                <b className="font-semibold">{annotate.rejected.name}</b> wasn’t added.{" "}
                {rejectText(annotate.rejected.reason, annotate.rejected.size, annotate.freeLimitBytes)}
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

type AnnotatorCardProps = { annotate: AnnotateController; thumbnails: ReturnType<typeof usePageThumbnails> };

function AnnotatorCard({ annotate, thumbnails }: AnnotatorCardProps) {
  const source = annotate.source;
  if (!source) return null;
  const problem = source.status === "encrypted" || source.status === "unreadable";
  const count = annotate.annotations.length;
  const hint = source.status === "checking" ? "Reading your PDF…" : count === 0 ? "Add at least 1 annotation" : null;

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl">
      <FileDropZone
        onFiles={annotate.setFile}
        accept={ACCEPT}
        multiple={false}
        className="flex items-center gap-3 border-b border-border p-3 md:px-5 md:py-4"
        overClassName="ring-2 ring-primary ring-inset"
      >
        {({ openPicker }) => (
          <>
            <FileThumb />
            <div className="min-w-0 flex-1">
              <div className="truncate text-label font-medium">{source.file.name}</div>
              <div className="font-mono text-body-sm text-muted-foreground">
                {source.status === "ready" ? formatPages(annotate.pageCount) : "—"} · {formatBytes(source.file.size)}
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={openPicker}>
              Replace
            </Button>
            <Button variant="ghost" size="icon" onClick={annotate.removeFile} aria-label={`Remove ${source.file.name}`}>
              <X aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </>
        )}
      </FileDropZone>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-3 md:p-5">
        {problem || annotate.saveFailed ? (
          <div role="alert" className="flex gap-3 rounded-md bg-destructive-subtle px-4 py-3 text-label font-normal text-destructive">
            <CircleAlert className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
            <div>
              <b className="font-semibold">{problem ? "We couldn’t open this file." : "We couldn’t save your annotations."}</b>{" "}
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
            <PageAnnotator annotate={annotate} file={source} thumbnails={thumbnails} />
            <PageNavigator
              file={source}
              pageIndex={annotate.pageIndex}
              pageCount={annotate.pageCount}
              editedPages={pagesWithAnnotations(annotate.annotations)}
              thumbnails={thumbnails}
              onGoTo={annotate.goToPage}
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
          <span className="text-body-sm text-muted-foreground">
            <span className="font-mono text-foreground">{count}</span> {count === 1 ? "annotation" : "annotations"} ·{" "}
            <PrivacyNote title="Processed in your browser." className="inline-flex">
              Nothing is uploaded.
            </PrivacyNote>
          </span>
        )}
        <Button size="lg" className="w-full md:w-auto" onClick={annotate.save} aria-disabled={!annotate.canSave}>
          <Highlighter aria-hidden="true" strokeWidth={1.75} />
          Save annotated PDF
        </Button>
      </div>
    </div>
  );
}
