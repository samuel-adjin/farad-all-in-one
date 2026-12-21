"use client";

import Link from "next/link";
import { useRef } from "react";
import { CircleAlert, Info, Plus, Rows3, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { ROUTES } from "@/config/routes";
import { PageNavigator } from "@/features/pdf-tools/shared/components/page-navigator";
import { usePageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { formatBytes, formatPages } from "@/features/pdf-tools/shared/utils/format";
import type { RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { useRedactPdf, type RedactController, type RedactSaveError } from "../hooks/use-redact-pdf";
import { pagesWithRedactions } from "../utils/redactions";
import { PageRedactor } from "./page-redactor";
import { RedactProcessingCard } from "./redact-processing-card";
import { RedactSuccessCard } from "./redact-success-card";

const ACCEPT = "application/pdf,.pdf";

export function RedactTool() {
  const redact = useRedactPdf();
  const thumbnails = usePageThumbnails(redact.source ? [redact.source.id] : []);

  return (
    <div className="mx-auto max-w-[1040px]">
      <p className="sr-only" role="status" aria-live="polite">
        {redact.announcement}
      </p>
      {redact.phase === "success" && redact.result ? (
        <RedactSuccessCard result={redact.result} onBack={redact.backToEditing} onRestart={redact.reset} />
      ) : redact.phase === "processing" ? (
        <RedactProcessingCard progress={redact.progress} onCancel={redact.cancel} />
      ) : redact.source ? (
        <RedactorCard redact={redact} thumbnails={thumbnails} />
      ) : (
        <EmptyDropZone redact={redact} />
      )}
    </div>
  );
}

function rejectText(reason: RejectReason, size: number, limit: number) {
  if (reason === "too-large") return `${formatBytes(size)} — over the ${formatBytes(limit)} size limit.`;
  return "This isn’t a PDF file.";
}

function EmptyDropZone({ redact }: { redact: RedactController }) {
  return (
    <FileDropZone
      onFiles={redact.setFile}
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
            <span className="md:hidden">Choose the PDF to redact</span>
          </p>
          <p className="m-0 hidden text-body-sm text-muted-foreground md:block">or</p>
          <Button size="lg" onClick={openPicker}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            Choose file
          </Button>
          <p className="m-0 text-body-sm text-muted-foreground">One PDF · up to {formatBytes(redact.freeLimitBytes)}</p>
          {redact.rejected ? (
            <div role="alert" className="flex items-center gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>
                <b className="font-semibold">{redact.rejected.name}</b> wasn’t added.{" "}
                {rejectText(redact.rejected.reason, redact.rejected.size, redact.freeLimitBytes)}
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

const pageList = (pages: readonly number[]) => pages.map((p) => p + 1).join(", ");

function saveErrorText(error: RedactSaveError) {
  if (error.code === "leftover") {
    return `Text you searched for is still in the file on ${error.pages.length === 1 ? "page" : "pages"} ${pageList(error.pages)}, so nothing was saved. It may be rotated or split in a way search can’t place. Draw boxes over it and try again.`;
  }
  return "Something went wrong while removing the marked content, so nothing was saved. Try again.";
}

type RedactorCardProps = { redact: RedactController; thumbnails: ReturnType<typeof usePageThumbnails> };

function RedactorCard({ redact, thumbnails }: RedactorCardProps) {
  const alertRef = useRef<HTMLDivElement>(null);
  const source = redact.source;
  if (!source) return null;
  const problem = source.status === "encrypted" || source.status === "unreadable";
  const count = redact.redactions.length;
  const hint = source.status === "checking" ? "Reading your PDF…" : count === 0 ? "Mark at least 1 area to redact" : null;

  const save = async () => {
    const error = await redact.save();
    if (error) requestAnimationFrame(() => alertRef.current?.focus());
  };

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl">
      <FileDropZone
        onFiles={redact.setFile}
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
                {source.status === "ready" ? formatPages(redact.pageCount) : "—"} · {formatBytes(source.file.size)}
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={openPicker}>
              Replace
            </Button>
            <Button variant="ghost" size="icon" onClick={redact.removeFile} aria-label={`Remove ${source.file.name}`}>
              <X aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </>
        )}
      </FileDropZone>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-3 md:p-5">
        {problem || redact.saveError ? (
          <div
            ref={alertRef}
            tabIndex={-1}
            role="alert"
            className="flex gap-3 rounded-md bg-destructive-subtle px-4 py-3 text-label font-normal text-destructive outline-none"
          >
            <CircleAlert className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
            <div>
              <b className="font-semibold">{problem ? "We couldn’t open this file." : "We couldn’t redact this file."}</b>{" "}
              {source.status === "encrypted" ? (
                <>
                  {source.file.name} is password-protected.{" "}
                  <Link href={ROUTES.unlockPdf} className="text-destructive underline">
                    Unlock it first
                  </Link>
                </>
              ) : source.status === "unreadable" ? (
                `${source.file.name} is damaged and can’t be read. Try another copy.`
              ) : redact.saveError ? (
                saveErrorText(redact.saveError)
              ) : null}
            </div>
          </div>
        ) : null}

        {source.status === "ready" ? (
          <>
            <PageRedactor redact={redact} file={source} thumbnails={thumbnails} />
            <PageNavigator
              file={source}
              pageIndex={redact.pageIndex}
              pageCount={redact.pageCount}
              editedPages={pagesWithRedactions(redact.redactions)}
              thumbnails={thumbnails}
              onGoTo={redact.goToPage}
            />
            <p className="m-0 flex gap-2 text-body-sm text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              Pages with redactions are turned into images, so their text can no longer be selected or searched, and links and
              form fields on them are removed. Other pages stay as they are. Document details such as the title and author are
              removed too.
            </p>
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
            <span className="font-mono text-foreground">{count}</span> {count === 1 ? "area" : "areas"} marked ·{" "}
            <PrivacyNote title="Processed in your browser." className="inline-flex">
              Nothing is uploaded.
            </PrivacyNote>
          </span>
        )}
        <Button size="lg" className="w-full md:w-auto" onClick={() => void save()} aria-disabled={!redact.canSave}>
          <Rows3 aria-hidden="true" strokeWidth={1.75} />
          Redact PDF
        </Button>
      </div>
    </div>
  );
}
