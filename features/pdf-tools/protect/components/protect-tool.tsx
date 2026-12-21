"use client";

import Link from "next/link";
import { CircleAlert, Info, Lock, Plus, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { ROUTES } from "@/config/routes";
import { formatBytes, formatPages } from "@/features/pdf-tools/shared/utils/format";
import type { RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { useProtectPdf, type ProtectController } from "../hooks/use-protect-pdf";
import { ProtectOptionsForm } from "./protect-options";
import { ProtectProcessingCard } from "./protect-processing-card";
import { ProtectSuccessCard } from "./protect-success-card";

const ACCEPT = "application/pdf,.pdf";

export function ProtectTool() {
  const protect = useProtectPdf();

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="sr-only" role="status" aria-live="polite">
        {protect.announcement}
      </p>
      {protect.phase === "success" && protect.result ? (
        <ProtectSuccessCard result={protect.result} onBack={protect.backToEditing} onRestart={protect.reset} />
      ) : protect.phase === "processing" ? (
        <ProtectProcessingCard onCancel={protect.cancel} />
      ) : protect.source ? (
        <EditorCard protect={protect} />
      ) : (
        <EmptyDropZone protect={protect} />
      )}
    </div>
  );
}

function rejectText(reason: RejectReason, size: number, limit: number) {
  if (reason === "too-large") return `${formatBytes(size)} — over the ${formatBytes(limit)} size limit.`;
  return "This isn’t a PDF file.";
}

function EmptyDropZone({ protect }: { protect: ProtectController }) {
  return (
    <FileDropZone
      onFiles={protect.setFile}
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
            <span className="md:hidden">Choose the PDF to protect</span>
          </p>
          <p className="m-0 hidden text-body-sm text-muted-foreground md:block">or</p>
          <Button size="lg" onClick={openPicker}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            Choose file
          </Button>
          <p className="m-0 text-body-sm text-muted-foreground">One PDF · up to {formatBytes(protect.freeLimitBytes)}</p>
          {protect.rejected ? (
            <div role="alert" className="flex items-center gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>
                <b className="font-semibold">{protect.rejected.name}</b> wasn’t added.{" "}
                {rejectText(protect.rejected.reason, protect.rejected.size, protect.freeLimitBytes)}
              </span>
            </div>
          ) : null}
          <PrivacyNote className="mt-2" title="Processed in your browser.">
            Files and passwords never leave your device.
          </PrivacyNote>
        </>
      )}
    </FileDropZone>
  );
}

function EditorCard({ protect }: { protect: ProtectController }) {
  const source = protect.source;
  if (!source) return null;
  const problem = source.status === "encrypted" || source.status === "unreadable";
  const hint =
    source.status === "checking" ? "Reading your PDF…" : !protect.canSave && !problem ? "Set a password to continue" : null;

  return (
    <FileDropZone
      onFiles={protect.setFile}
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
                {source.status === "ready" ? formatPages(protect.pageCount) : "—"} · {formatBytes(source.file.size)}
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={openPicker}>
              Replace
            </Button>
            <Button variant="ghost" size="icon" onClick={protect.removeFile} aria-label={`Remove ${source.file.name}`}>
              <X aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-3 md:p-5">
            {problem || protect.saveError ? (
              <div role="alert" className="flex gap-3 rounded-md bg-destructive-subtle px-4 py-3 text-label font-normal text-destructive">
                <CircleAlert className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                <div>
                  <b className="font-semibold">We couldn’t protect this file.</b>{" "}
                  {source.status === "encrypted"
                    ? `${source.file.name} is password-protected already.`
                    : source.status === "unreadable"
                      ? `${source.file.name} is damaged and can’t be read. Try another copy.`
                      : protect.saveError === "bad-password"
                        ? "The password has characters PDF encryption can’t use. Try another."
                        : "Something went wrong while encrypting the PDF. Try again."}
                  {source.status === "encrypted" ? (
                    <>
                      {" "}
                      <Link href={ROUTES.unlockPdf} className="text-destructive underline">
                        Unlock it first
                      </Link>
                    </>
                  ) : null}
                </div>
              </div>
            ) : null}

            {source.status === "ready" ? (
              <ProtectOptionsForm options={protect.options} errors={protect.errors} onChange={protect.updateOptions} />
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
            <Button size="lg" className="w-full md:w-auto" onClick={protect.save} aria-disabled={!protect.canSave}>
              <Lock aria-hidden="true" strokeWidth={1.75} />
              Protect PDF
            </Button>
          </div>
        </>
      )}
    </FileDropZone>
  );
}
