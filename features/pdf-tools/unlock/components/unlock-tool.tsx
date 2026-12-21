"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { CircleAlert, Info, LockOpen, Plus, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { ROUTES } from "@/config/routes";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";
import type { RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { useUnlockPdf, type UnlockController, type UnlockFile } from "../hooks/use-unlock-pdf";
import { UnlockPasswordField } from "./unlock-password-field";
import { UnlockProcessingCard } from "./unlock-processing-card";
import { UnlockSuccessCard } from "./unlock-success-card";

const ACCEPT = "application/pdf,.pdf";

export function UnlockTool() {
  const unlock = useUnlockPdf();

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="sr-only" role="status" aria-live="polite">
        {unlock.announcement}
      </p>
      {unlock.phase === "success" && unlock.result ? (
        <UnlockSuccessCard result={unlock.result} onRestart={unlock.reset} />
      ) : unlock.phase === "processing" ? (
        <UnlockProcessingCard onCancel={unlock.cancel} />
      ) : unlock.source ? (
        <EditorCard unlock={unlock} />
      ) : (
        <EmptyDropZone unlock={unlock} />
      )}
    </div>
  );
}

function rejectText(reason: RejectReason, size: number, limit: number) {
  if (reason === "too-large") return `${formatBytes(size)} — over the ${formatBytes(limit)} size limit.`;
  return "This isn’t a PDF file.";
}

function EmptyDropZone({ unlock }: { unlock: UnlockController }) {
  return (
    <FileDropZone
      onFiles={unlock.setFile}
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
            <span className="md:hidden">Choose the PDF to unlock</span>
          </p>
          <p className="m-0 hidden text-body-sm text-muted-foreground md:block">or</p>
          <Button size="lg" onClick={openPicker}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            Choose file
          </Button>
          <p className="m-0 text-body-sm text-muted-foreground">One PDF · up to {formatBytes(unlock.freeLimitBytes)}</p>
          {unlock.rejected ? (
            <div role="alert" className="flex items-center gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>
                <b className="font-semibold">{unlock.rejected.name}</b> wasn’t added.{" "}
                {rejectText(unlock.rejected.reason, unlock.rejected.size, unlock.freeLimitBytes)}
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

const STATUS_LABEL: Record<UnlockFile["status"], string> = {
  checking: "Checking…",
  locked: "Password-protected",
  restricted: "Restricted",
  "not-encrypted": "No password",
  unreadable: "Can’t be read",
  unsupported: "Unsupported encryption",
};

function problemText(source: UnlockFile, saveError: UnlockController["saveError"]) {
  switch (source.status) {
    case "not-encrypted":
      return `${source.file.name} isn’t password-protected, so there’s nothing to remove.`;
    case "unreadable":
      return `${source.file.name} is damaged and can’t be read. Try another copy.`;
    case "unsupported":
      return `${source.file.name} uses encryption we can’t remove in the browser, such as certificate-based security.`;
    default:
      return saveError === "failed" ? "Something went wrong while decrypting the PDF. Try again." : null;
  }
}

function EditorCard({ unlock }: { unlock: UnlockController }) {
  const source = unlock.source;
  if (!source) return null;
  const problem = problemText(source, unlock.saveError);
  const hint =
    source.status === "checking" ? "Reading your PDF…" : source.status === "locked" && !unlock.canSave ? "Enter the password to continue" : null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void unlock.save();
  };

  return (
    <FileDropZone
      onFiles={unlock.setFile}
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
            <Button type="button" variant="ghost" size="icon" onClick={unlock.removeFile} aria-label={`Remove ${source.file.name}`}>
              <X aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-3 md:p-5">
            {problem ? (
              <div role="alert" className="flex gap-3 rounded-md bg-destructive-subtle px-4 py-3 text-label font-normal text-destructive">
                <CircleAlert className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                <div>
                  <b className="font-semibold">We couldn’t unlock this file.</b> {problem}
                  {source.status === "not-encrypted" ? (
                    <>
                      {" "}
                      <Link href={ROUTES.protectPdf} className="text-destructive underline">
                        Add a password instead
                      </Link>
                    </>
                  ) : null}
                </div>
              </div>
            ) : null}

            {source.status === "locked" ? (
              <UnlockPasswordField
                value={unlock.password}
                error={unlock.saveError === "wrong-password" ? "That password is incorrect. Check it and try again." : undefined}
                onChange={unlock.setPassword}
              />
            ) : null}

            {source.status === "restricted" ? (
              <p className="m-0 flex gap-2 text-body text-muted-foreground">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                This PDF opens without a password but limits printing, copying or editing. Unlocking removes those limits.
              </p>
            ) : null}

            <p className="m-0 text-body-sm text-muted-foreground">
              Only unlock files you own or have permission to change. We can’t recover a password you don’t know.
            </p>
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
            <Button type="submit" size="lg" className="w-full md:w-auto" aria-disabled={!unlock.canSave}>
              <LockOpen aria-hidden="true" strokeWidth={1.75} />
              Unlock PDF
            </Button>
          </div>
        </form>
      )}
    </FileDropZone>
  );
}
