"use client";

import Link from "next/link";
import type { FormEvent, ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, Plus, Tag, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { ROUTES } from "@/config/routes";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";
import type { RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { useRemoveMetadata, type MetadataFile, type RemoveMetadataController } from "../hooks/use-remove-metadata";
import { MetadataList } from "./metadata-list";
import { RemoveMetadataProcessingCard } from "./remove-metadata-processing-card";
import { RemoveMetadataSuccessCard } from "./remove-metadata-success-card";

const ACCEPT = "application/pdf,.pdf";

export function RemoveMetadataTool() {
  const tool = useRemoveMetadata();

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="sr-only" role="status" aria-live="polite">
        {tool.announcement}
      </p>
      {tool.phase === "success" && tool.result ? (
        <RemoveMetadataSuccessCard result={tool.result} onRestart={tool.reset} />
      ) : tool.phase === "processing" ? (
        <RemoveMetadataProcessingCard onCancel={tool.cancel} />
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

function EmptyDropZone({ tool }: { tool: RemoveMetadataController }) {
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
            <span className="md:hidden">Choose a PDF to clean</span>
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
            Your file never leaves your device.
          </PrivacyNote>
        </>
      )}
    </FileDropZone>
  );
}

const STATUS_LABEL: Record<MetadataFile["status"], string> = {
  checking: "Checking…",
  ready: "Has metadata",
  clean: "No metadata",
  encrypted: "Password-protected",
  unreadable: "Can’t be read",
};

function EditorCard({ tool }: { tool: RemoveMetadataController }) {
  const source = tool.source;
  if (!source) return null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void tool.save();
  };

  return (
    <FileDropZone
      onFiles={tool.setFile}
      accept={ACCEPT}
      multiple={false}
      className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl"
      overClassName="ring-2 ring-primary"
    >
      {({ openPicker }) => (
        <form onSubmit={submit} noValidate>
          <div className="flex items-center gap-3 border-b border-border p-3 md:px-5 md:py-4">
            <FileThumb />
            <div className="min-w-0 flex-1">
              <div className="truncate text-label font-medium">{source.file.name}</div>
              <div className="font-mono text-body-sm text-muted-foreground">
                {STATUS_LABEL[source.status]} · {formatBytes(source.file.size)}
              </div>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={openPicker}>
              Replace
            </Button>
            <Button type="button" variant="ghost" size="icon" onClick={tool.removeFile} aria-label={`Remove ${source.file.name}`}>
              <X aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-3 md:p-5">
            <EditorBody source={source} saveFailed={tool.saveFailed} />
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
            <Button type="submit" size="lg" className="w-full md:w-auto" aria-disabled={!tool.canSave}>
              <Tag aria-hidden="true" strokeWidth={1.75} />
              Remove metadata
            </Button>
          </div>
        </form>
      )}
    </FileDropZone>
  );
}

function Problem({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex gap-3 rounded-md bg-destructive-subtle px-4 py-3 text-label font-normal text-destructive">
      <CircleAlert className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
      <div>
        <b className="font-semibold">We couldn’t clean this file.</b> {children}
      </div>
    </div>
  );
}

function EditorBody({ source, saveFailed }: { source: MetadataFile; saveFailed: boolean }) {
  switch (source.status) {
    case "checking":
      return null;
    case "encrypted":
      return (
        <Problem>
          {source.file.name} is password-protected.{" "}
          <Link href={ROUTES.unlockPdf} className="text-destructive underline">
            Unlock it first
          </Link>
        </Problem>
      );
    case "unreadable":
      return <Problem>{source.file.name} is damaged and can’t be read. Try another copy.</Problem>;
    case "clean":
      return (
        <p className="m-0 flex gap-2 text-body text-muted-foreground">
          <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" strokeWidth={1.75} />
          This PDF has no author, dates, history or other metadata to remove.
        </p>
      );
    case "ready":
      return (
        <>
          {saveFailed ? <Problem>Something went wrong while rewriting the PDF. Try again.</Problem> : null}
          <MetadataList report={source.report} />
          <p className="m-0 text-body-sm text-muted-foreground">
            Page content, comments and form fields aren’t changed. To hide text on the page, use{" "}
            <Link href={ROUTES.redactPdf}>Redact PDF</Link>.
          </p>
        </>
      );
  }
}
