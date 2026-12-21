"use client";

import { CircleAlert, Droplet, Info, Plus, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { usePageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { formatBytes, formatPages } from "@/features/pdf-tools/shared/utils/format";
import type { RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { useWatermark, type WatermarkController } from "../hooks/use-watermark";
import { WatermarkOptionsForm } from "./watermark-options";
import { WatermarkPreview } from "./watermark-preview";
import { WatermarkProcessingCard } from "./watermark-processing-card";
import { WatermarkSuccessCard } from "./watermark-success-card";

const ACCEPT = "application/pdf,.pdf";

export function WatermarkTool() {
  const watermark = useWatermark();
  const thumbnails = usePageThumbnails(watermark.source ? [watermark.source.id] : []);

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="sr-only" role="status" aria-live="polite">
        {watermark.announcement}
      </p>
      {watermark.phase === "success" && watermark.result ? (
        <WatermarkSuccessCard result={watermark.result} onBack={watermark.backToEditing} onRestart={watermark.reset} />
      ) : watermark.phase === "processing" ? (
        <WatermarkProcessingCard progress={watermark.progress} onCancel={watermark.cancel} />
      ) : watermark.source ? (
        <EditorCard watermark={watermark} thumbnails={thumbnails} />
      ) : (
        <EmptyDropZone watermark={watermark} />
      )}
    </div>
  );
}

function rejectText(reason: RejectReason, size: number, limit: number) {
  if (reason === "too-large") return `${formatBytes(size)} — over the ${formatBytes(limit)} size limit.`;
  return "This isn’t a PDF file.";
}

function EmptyDropZone({ watermark }: { watermark: WatermarkController }) {
  return (
    <FileDropZone
      onFiles={watermark.setFile}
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
            <span className="md:hidden">Choose the PDF to watermark</span>
          </p>
          <p className="m-0 hidden text-body-sm text-muted-foreground md:block">or</p>
          <Button size="lg" onClick={openPicker}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            Choose file
          </Button>
          <p className="m-0 text-body-sm text-muted-foreground">One PDF · up to {formatBytes(watermark.freeLimitBytes)}</p>
          {watermark.rejected ? (
            <div role="alert" className="flex items-center gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>
                <b className="font-semibold">{watermark.rejected.name}</b> wasn’t added.{" "}
                {rejectText(watermark.rejected.reason, watermark.rejected.size, watermark.freeLimitBytes)}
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

type EditorCardProps = { watermark: WatermarkController; thumbnails: ReturnType<typeof usePageThumbnails> };

function EditorCard({ watermark, thumbnails }: EditorCardProps) {
  const source = watermark.source;
  if (!source) return null;
  const problem = source.status === "encrypted" || source.status === "unreadable";
  const hint =
    source.status === "checking" ? "Reading your PDF…" : !watermark.canSave && !problem ? "Fix the highlighted settings" : null;

  return (
    <FileDropZone
      onFiles={watermark.setFile}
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
                {source.status === "ready" ? formatPages(watermark.pageCount) : "—"} · {formatBytes(source.file.size)}
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={openPicker}>
              Replace
            </Button>
            <Button variant="ghost" size="icon" onClick={watermark.removeFile} aria-label={`Remove ${source.file.name}`}>
              <X aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-3 md:p-5">
            {problem || watermark.saveError ? (
              <div role="alert" className="flex gap-3 rounded-md bg-destructive-subtle px-4 py-3 text-label font-normal text-destructive">
                <CircleAlert className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                <div>
                  <b className="font-semibold">We couldn’t watermark this file.</b>{" "}
                  {source.status === "encrypted"
                    ? `${source.file.name} is password-protected. Remove the password and try again.`
                    : source.status === "unreadable"
                      ? `${source.file.name} is damaged and can’t be read. Try another copy.`
                      : watermark.saveError === "bad-image"
                        ? "Your logo couldn’t be read. Try a different PNG or JPG."
                        : "Something went wrong while saving the PDF. Try again."}
                </div>
              </div>
            ) : null}

            {source.status === "ready" ? (
              <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_220px]">
                <WatermarkOptionsForm
                  options={watermark.options}
                  errors={watermark.errors}
                  pageCount={watermark.pageCount}
                  logo={watermark.logo}
                  logoError={watermark.logoError}
                  onChange={watermark.updateOptions}
                  onKindChange={watermark.setKind}
                  onLogoFile={watermark.setLogoFile}
                  onRemoveLogo={watermark.removeLogo}
                />
                <WatermarkPreview
                  file={source}
                  options={watermark.options}
                  pageCount={watermark.pageCount}
                  logo={watermark.logo}
                  thumbnails={thumbnails}
                />
              </div>
            ) : null}
          </div>

          <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-4 border-t border-border bg-background p-3 md:static md:px-5 md:py-4">
            {hint ? (
              <span className="inline-flex items-center gap-1.5 text-body-sm text-muted-foreground">
                <Info className="size-4" aria-hidden="true" strokeWidth={1.75} />
                {hint}
              </span>
            ) : (
              <PrivacyNote title="Processed in your browser.">Nothing is uploaded.</PrivacyNote>
            )}
            <Button size="lg" className="w-full md:w-auto" onClick={watermark.save} aria-disabled={!watermark.canSave}>
              <Droplet aria-hidden="true" strokeWidth={1.75} />
              Add watermark
            </Button>
          </div>
        </>
      )}
    </FileDropZone>
  );
}
