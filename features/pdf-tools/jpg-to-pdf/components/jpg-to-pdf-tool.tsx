"use client";

import { CircleAlert, FileOutput, Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";
import { useJpgToPdf, type ImageRejectReason, type JpgToPdfController, type RejectedImage } from "../hooks/use-jpg-to-pdf";
import { IMAGE_ACCEPT } from "../utils/limits";
import { ImageList } from "./image-list";
import { JpgToPdfProcessingCard } from "./jpg-to-pdf-processing-card";
import { JpgToPdfSuccessCard } from "./jpg-to-pdf-success-card";
import { LayoutOptions } from "./layout-options";

export function JpgToPdfTool() {
  const tool = useJpgToPdf();

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="sr-only" role="status" aria-live="polite">
        {tool.announcement}
      </p>
      {tool.phase === "success" && tool.result ? (
        <JpgToPdfSuccessCard result={tool.result} onBack={tool.backToEditing} onRestart={tool.reset} />
      ) : tool.phase === "processing" ? (
        <JpgToPdfProcessingCard progress={tool.progress} onCancel={tool.cancel} />
      ) : tool.items.length ? (
        <EditorCard tool={tool} />
      ) : (
        <EmptyDropZone tool={tool} />
      )}
    </div>
  );
}

function rejectText(reason: ImageRejectReason, size: number, tool: JpgToPdfController) {
  switch (reason) {
    case "too-large":
      return `${formatBytes(size)} — over the ${formatBytes(tool.maxImageBytes)} limit.`;
    case "too-many":
      return `You can add up to ${tool.maxImages} images.`;
    case "unreadable":
      return "The image is damaged and can’t be read.";
    default:
      return "Only JPG and PNG images can be added.";
  }
}

function RejectedImages({ rejected, tool }: { rejected: readonly RejectedImage[]; tool: JpgToPdfController }) {
  if (!rejected.length) return null;
  return (
    <div role="alert" className="grid gap-1 rounded-md bg-destructive-subtle px-3 py-2 text-left text-body-sm text-destructive">
      {rejected.map((item, index) => (
        <p key={`${item.name}-${index}`} className="m-0 flex gap-2">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
          <span>
            <b className="font-semibold">{item.name}</b> wasn’t added. {rejectText(item.reason, item.size, tool)}
          </span>
        </p>
      ))}
    </div>
  );
}

function EmptyDropZone({ tool }: { tool: JpgToPdfController }) {
  return (
    <FileDropZone
      onFiles={tool.addFiles}
      accept={IMAGE_ACCEPT}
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
            <span className="hidden md:inline">Drop photos or scans here</span>
            <span className="md:hidden">Choose photos or scans</span>
          </p>
          <p className="m-0 hidden text-body-sm text-muted-foreground md:block">or</p>
          <Button size="lg" onClick={openPicker}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            Choose images
          </Button>
          <p className="m-0 text-body-sm text-muted-foreground">
            JPG or PNG · up to {tool.maxImages} images, {formatBytes(tool.maxImageBytes)} each
          </p>
          <RejectedImages rejected={tool.rejected} tool={tool} />
          <PrivacyNote className="mt-2" title="Processed in your browser.">
            Files never leave your device.
          </PrivacyNote>
        </>
      )}
    </FileDropZone>
  );
}

function EditorCard({ tool }: { tool: JpgToPdfController }) {
  const count = tool.items.length;
  const full = count >= tool.maxImages;

  return (
    <FileDropZone
      onFiles={tool.addFiles}
      accept={IMAGE_ACCEPT}
      className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl"
      overClassName="ring-2 ring-primary"
    >
      {({ openPicker }) => (
        <>
          <div className="flex items-center justify-between gap-3 border-b border-border p-3 md:px-5 md:py-4">
            <span className="text-body-sm text-muted-foreground">
              <span className="font-mono text-foreground">{count}</span> {count === 1 ? "image" : "images"} ·{" "}
              {count === 1 ? "1 page" : `${count} pages`}
            </span>
            <Button variant="outline" size="sm" onClick={openPicker} disabled={full}>
              <Plus aria-hidden="true" strokeWidth={1.75} />
              Add images
            </Button>
          </div>

          <div className="grid gap-5 p-3 md:p-5">
            <RejectedImages rejected={tool.rejected} tool={tool} />
            {tool.saveFailed ? (
              <div role="alert" className="flex gap-3 rounded-md bg-destructive-subtle px-4 py-3 text-label font-normal text-destructive">
                <CircleAlert className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                <div>
                  <b className="font-semibold">We couldn’t make the PDF.</b>{" "}
                  {tool.failedName
                    ? `${tool.failedName} couldn’t be read. Remove it or save it again as JPG, then retry.`
                    : "Something went wrong while building the PDF. Try again."}
                </div>
              </div>
            ) : null}
            <ImageList items={tool.items} onMove={tool.moveImage} onRemove={tool.removeImage} />
            <LayoutOptions
              pageSize={tool.pageSize}
              margin={tool.margin}
              onPageSizeChange={tool.setPageSize}
              onMarginChange={tool.setMargin}
            />
          </div>

          <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-4 border-t border-border bg-background p-3 md:static md:px-5 md:py-4">
            <PrivacyNote title="Processed in your browser.">Nothing is uploaded.</PrivacyNote>
            <Button size="lg" className="w-full md:w-auto" onClick={tool.save} aria-disabled={!tool.canSave}>
              <FileOutput aria-hidden="true" strokeWidth={1.75} />
              Convert to PDF
            </Button>
          </div>
        </>
      )}
    </FileDropZone>
  );
}
