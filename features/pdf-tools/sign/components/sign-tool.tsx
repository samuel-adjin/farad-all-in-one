"use client";

import { CircleAlert, Info, Plus, Signature, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { PageNavigator } from "@/features/pdf-tools/shared/components/page-navigator";
import { usePageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { formatBytes, formatPages } from "@/features/pdf-tools/shared/utils/format";
import type { RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { useSignPdf, type SignController } from "../hooks/use-sign-pdf";
import { pagesWithPlacements } from "../utils/placements";
import { PageSigner } from "./page-signer";
import { SignProcessingCard } from "./sign-processing-card";
import { SignSuccessCard } from "./sign-success-card";

const ACCEPT = "application/pdf,.pdf";

export function SignTool() {
  const sign = useSignPdf();
  const thumbnails = usePageThumbnails(sign.source ? [sign.source.id] : []);

  return (
    <div className="mx-auto max-w-[1040px]">
      <p className="sr-only" role="status" aria-live="polite">
        {sign.announcement}
      </p>
      {sign.phase === "success" && sign.result ? (
        <SignSuccessCard result={sign.result} onBack={sign.backToSigning} onRestart={sign.reset} />
      ) : sign.phase === "processing" ? (
        <SignProcessingCard progress={sign.progress} onCancel={sign.cancel} />
      ) : sign.source ? (
        <SignerCard sign={sign} thumbnails={thumbnails} />
      ) : (
        <SignDropZone sign={sign} />
      )}
    </div>
  );
}

function rejectText(reason: RejectReason, size: number, limit: number) {
  if (reason === "too-large") return `${formatBytes(size)} — over the ${formatBytes(limit)} size limit.`;
  return "This isn’t a PDF file.";
}

export function SignDropZone({ sign }: { sign: SignController }) {
  return (
    <FileDropZone
      onFiles={sign.setFile}
      accept={ACCEPT}
      multiple={false}
      className="mx-auto grid max-w-[880px] justify-items-center gap-3 rounded-xl border-[1.5px] border-dashed border-input bg-card px-4 py-7 text-center md:px-6 md:py-16"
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
            <span className="md:hidden">Choose the PDF to sign</span>
          </p>
          <p className="m-0 hidden text-body-sm text-muted-foreground md:block">or</p>
          <Button size="lg" onClick={openPicker}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            Choose file
          </Button>
          <p className="m-0 text-body-sm text-muted-foreground">One PDF · up to {formatBytes(sign.freeLimitBytes)}</p>
          {sign.rejected ? (
            <div role="alert" className="flex items-center gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>
                <b className="font-semibold">{sign.rejected.name}</b> wasn’t added.{" "}
                {rejectText(sign.rejected.reason, sign.rejected.size, sign.freeLimitBytes)}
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

const SAVE_ERRORS = {
  failed: "Something went wrong while saving the PDF. Try again.",
  "unsupported-image": "Your signature image couldn’t be added to the PDF. Make a new signature and try again.",
  "unsupported-text": "Some text uses characters standard PDF fonts can’t show. Remove that text and try again.",
} as const;

type SignerCardProps = { sign: SignController; thumbnails: ReturnType<typeof usePageThumbnails> };

function SignerCard({ sign, thumbnails }: SignerCardProps) {
  const source = sign.source;
  if (!source) return null;
  const problem = source.status === "encrypted" || source.status === "unreadable";
  const count = sign.placements.length;
  const hint =
    source.status === "checking" ? "Reading your PDF…" : count === 0 ? (sign.signature ? "Place your signature on a page" : "Create your signature") : null;

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl">
      <SignFileBar sign={sign} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-3 md:p-5">
        <SignProblemAlert sign={sign} />

        {source.status === "ready" ? (
          <>
            <p className="m-0 flex gap-2 rounded-md bg-warning-subtle px-3 py-2 text-body-sm">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>
                This adds a picture of your signature to the page. It isn’t a certificate-based digital signature and doesn’t
                prove who signed.
              </span>
            </p>
            <PageSigner sign={sign} file={source} thumbnails={thumbnails} />
            <PageNavigator
              file={source}
              pageIndex={sign.pageIndex}
              pageCount={sign.pageCount}
              editedPages={pagesWithPlacements(sign.placements)}
              thumbnails={thumbnails}
              onGoTo={sign.goToPage}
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
            <span className="font-mono text-foreground">{count}</span> {count === 1 ? "item" : "items"} added ·{" "}
            <PrivacyNote title="Processed in your browser." className="inline-flex">
              Nothing is uploaded.
            </PrivacyNote>
          </span>
        )}
        <Button size="lg" className="w-full md:w-auto" onClick={sign.save} aria-disabled={!sign.canSave}>
          <Signature aria-hidden="true" strokeWidth={1.75} />
          Save signed PDF
        </Button>
      </div>
    </div>
  );
}

/** The open file, with Replace and Remove. Dropping a new PDF on it replaces the file. */
export function SignFileBar({ sign }: { sign: SignController }) {
  const source = sign.source;
  if (!source) return null;
  return (
    <FileDropZone
      onFiles={sign.setFile}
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
              {source.status === "ready" ? formatPages(sign.pageCount) : "—"} · {formatBytes(source.file.size)}
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={openPicker}>
            Replace
          </Button>
          <Button variant="ghost" size="icon" onClick={sign.removeFile} aria-label={`Remove ${source.file.name}`}>
            <X aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </>
      )}
    </FileDropZone>
  );
}

/** Why the file can't be opened, or why saving failed. */
export function SignProblemAlert({ sign, resultNoun = "signed" }: { sign: SignController; resultNoun?: string }) {
  const source = sign.source;
  if (!source) return null;
  const problem = source.status === "encrypted" || source.status === "unreadable";
  return problem || sign.saveError ? (
    <div role="alert" className="flex gap-3 rounded-md bg-destructive-subtle px-4 py-3 text-label font-normal text-destructive">
      <CircleAlert className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
      <div>
        <b className="font-semibold">{problem ? "We couldn’t open this file." : `We couldn’t save your ${resultNoun} PDF.`}</b>{" "}
        {source.status === "encrypted"
          ? `${source.file.name} is password-protected. Remove the password and try again.`
          : source.status === "unreadable"
            ? `${source.file.name} is damaged and can’t be read. Try another copy.`
            : SAVE_ERRORS[sign.saveError ?? "failed"]}
      </div>
    </div>
  ) : null;
}
