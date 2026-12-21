"use client";

import { CircleAlert, Info, Plus, Shrink, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { formatBytes, formatPages } from "@/features/pdf-tools/shared/utils/format";
import type { RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { useCompressPdf, type CompressController } from "../hooks/use-compress-pdf";
import { CompressProcessingCard } from "./compress-processing-card";
import { CompressSuccessCard } from "./compress-success-card";
import { LevelPicker } from "./level-picker";

const ACCEPT = "application/pdf,.pdf";

type CompressToolProps = {
  /** Compress to fit under this size instead of offering levels. */
  targetBytes?: number;
};

export function CompressTool({ targetBytes }: CompressToolProps = {}) {
  const compress = useCompressPdf({ targetBytes });

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="sr-only" role="status" aria-live="polite">
        {compress.announcement}
      </p>
      {compress.phase === "success" && compress.result ? (
        <CompressSuccessCard result={compress.result} onBack={compress.backToEditing} onRestart={compress.reset} />
      ) : compress.phase === "processing" ? (
        <CompressProcessingCard progress={compress.progress} onCancel={compress.cancel} />
      ) : compress.source ? (
        <EditorCard compress={compress} />
      ) : (
        <EmptyDropZone compress={compress} />
      )}
    </div>
  );
}

function rejectText(reason: RejectReason, size: number, limit: number) {
  if (reason === "too-large") return `${formatBytes(size)} — over the ${formatBytes(limit)} size limit.`;
  return "This isn’t a PDF file.";
}

function EmptyDropZone({ compress }: { compress: CompressController }) {
  return (
    <FileDropZone
      onFiles={compress.setFile}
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
            <span className="md:hidden">Choose the PDF to compress</span>
          </p>
          <p className="m-0 hidden text-body-sm text-muted-foreground md:block">or</p>
          <Button size="lg" onClick={openPicker}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            Choose file
          </Button>
          <p className="m-0 text-body-sm text-muted-foreground">One PDF · up to {formatBytes(compress.freeLimitBytes)}</p>
          {compress.rejected ? (
            <div role="alert" className="flex items-center gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>
                <b className="font-semibold">{compress.rejected.name}</b> wasn’t added.{" "}
                {rejectText(compress.rejected.reason, compress.rejected.size, compress.freeLimitBytes)}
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

function EditorCard({ compress }: { compress: CompressController }) {
  const source = compress.source;
  if (!source) return null;
  const problem = source.status === "encrypted" || source.status === "unreadable";

  return (
    <FileDropZone
      onFiles={compress.setFile}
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
                {source.status === "ready" ? formatPages(compress.pageCount) : "—"} · {formatBytes(source.file.size)}
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={openPicker}>
              Replace
            </Button>
            <Button variant="ghost" size="icon" onClick={compress.removeFile} aria-label={`Remove ${source.file.name}`}>
              <X aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 p-3 md:p-5">
            {problem || compress.failed ? (
              <div role="alert" className="flex gap-3 rounded-md bg-destructive-subtle px-4 py-3 text-label font-normal text-destructive">
                <CircleAlert className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                <div>
                  <b className="font-semibold">We couldn’t compress this file.</b>{" "}
                  {source.status === "encrypted"
                    ? `${source.file.name} is password-protected. Remove the password and try again.`
                    : source.status === "unreadable"
                      ? `${source.file.name} is damaged and can’t be read. Try another copy.`
                      : "Something went wrong while compressing. Try again, or choose another level."}
                </div>
              </div>
            ) : null}

            {source.status === "ready" && compress.targetBytes ? (
              <p className="m-0 flex items-start gap-2 rounded-md bg-accent px-4 py-3 text-body-sm text-accent-foreground">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                <span>
                  We’ll make it as small as needed to fit under{" "}
                  <b className="font-semibold">{formatBytes(compress.targetBytes)}</b>, keeping as much quality as we can.
                  {source.file.size <= compress.targetBytes ? " This file is already under that size." : ""}
                </span>
              </p>
            ) : source.status === "ready" ? (
              <LevelPicker value={compress.level} onChange={compress.setLevel} />
            ) : null}
          </div>

          <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-4 border-t border-border bg-background p-3 md:static md:px-5 md:py-4">
            {source.status === "checking" ? (
              <span className="inline-flex items-center gap-1.5 text-body-sm text-muted-foreground">
                <Info className="size-4" aria-hidden="true" strokeWidth={1.75} />
                Reading your PDF…
              </span>
            ) : (
              <PrivacyNote title="Processed in your browser.">Nothing is uploaded.</PrivacyNote>
            )}
            <Button size="lg" className="w-full md:w-auto" onClick={compress.compress} aria-disabled={!compress.canCompress}>
              <Shrink aria-hidden="true" strokeWidth={1.75} />
              {compress.targetBytes ? `Compress to ${formatBytes(compress.targetBytes)}` : "Compress PDF"}
            </Button>
          </div>
        </>
      )}
    </FileDropZone>
  );
}
