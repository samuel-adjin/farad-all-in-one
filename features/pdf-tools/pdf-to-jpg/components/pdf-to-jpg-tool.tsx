"use client";

import { CircleAlert, Image as ImageIcon, Info, Plus, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { formatBytes, formatPages } from "@/features/pdf-tools/shared/utils/format";
import type { RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { usePdfToJpg, type PdfToJpgController } from "../hooks/use-pdf-to-jpg";
import { PdfToJpgProcessingCard } from "./pdf-to-jpg-processing-card";
import { PdfToJpgSuccessCard } from "./pdf-to-jpg-success-card";
import { QualityPicker } from "./quality-picker";

const ACCEPT = "application/pdf,.pdf";

export function PdfToJpgTool() {
  const tool = usePdfToJpg();

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="sr-only" role="status" aria-live="polite">
        {tool.announcement}
      </p>
      {tool.phase === "success" && tool.images.length ? (
        <PdfToJpgSuccessCard images={tool.images} onBack={tool.backToEditing} onRestart={tool.reset} />
      ) : tool.phase === "processing" ? (
        <PdfToJpgProcessingCard progress={tool.progress} onCancel={tool.cancel} />
      ) : tool.source ? (
        <EditorCard tool={tool} />
      ) : (
        <EmptyDropZone tool={tool} />
      )}
    </div>
  );
}

function rejectText(reason: RejectReason, size: number, limit: number) {
  if (reason === "too-large") return `${formatBytes(size)} — over the ${formatBytes(limit)} free limit.`;
  return "This isn’t a PDF file.";
}

function EmptyDropZone({ tool }: { tool: PdfToJpgController }) {
  return (
    <FileDropZone
      onFiles={tool.setFile}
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
            <span className="md:hidden">Choose the PDF to convert</span>
          </p>
          <p className="m-0 hidden text-body-sm text-muted-foreground md:block">or</p>
          <Button size="lg" onClick={openPicker}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            Choose file
          </Button>
          <p className="m-0 text-body-sm text-muted-foreground">One PDF · up to {formatBytes(tool.freeLimitBytes)}</p>
          {tool.rejected ? (
            <div role="alert" className="flex items-center gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>
                <b className="font-semibold">{tool.rejected.name}</b> wasn’t added.{" "}
                {rejectText(tool.rejected.reason, tool.rejected.size, tool.freeLimitBytes)}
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

function EditorCard({ tool }: { tool: PdfToJpgController }) {
  const source = tool.source;
  if (!source) return null;
  const problem = source.status === "encrypted" || source.status === "unreadable";

  return (
    <FileDropZone
      onFiles={tool.setFile}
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
                {source.status === "ready" ? formatPages(tool.pageCount) : "—"} · {formatBytes(source.file.size)}
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={openPicker}>
              Replace
            </Button>
            <Button variant="ghost" size="icon" onClick={tool.removeFile} aria-label={`Remove ${source.file.name}`}>
              <X aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </div>

          <div className="grid gap-4 p-3 md:p-5">
            {problem || tool.convertFailed ? (
              <div role="alert" className="flex gap-3 rounded-md bg-destructive-subtle px-4 py-3 text-label font-normal text-destructive">
                <CircleAlert className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                <div>
                  <b className="font-semibold">We couldn’t convert this file.</b>{" "}
                  {source.status === "encrypted"
                    ? `${source.file.name} is password-protected. Remove the password and try again.`
                    : source.status === "unreadable"
                      ? `${source.file.name} is damaged and can’t be read. Try another copy.`
                      : "Something went wrong while drawing the pages. Try again, or choose Standard quality."}
                </div>
              </div>
            ) : null}
            {source.status === "ready" ? <QualityPicker value={tool.quality} onChange={tool.setQuality} /> : null}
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
            <Button size="lg" className="w-full md:w-auto" onClick={tool.convert} aria-disabled={!tool.canConvert}>
              <ImageIcon aria-hidden="true" strokeWidth={1.75} />
              Convert to JPG
            </Button>
          </div>
        </>
      )}
    </FileDropZone>
  );
}
