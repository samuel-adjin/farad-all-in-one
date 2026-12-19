"use client";

import { CircleAlert, Info, Plus, SquarePen, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { usePageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { formatBytes, formatPages } from "@/features/pdf-tools/shared/utils/format";
import type { RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { useEditPdf, type EditController, type EditorTool } from "../hooks/use-edit-pdf";
import { pagesWithEdits } from "../utils/edits";
import { EditProcessingCard } from "./edit-processing-card";
import { EditSuccessCard } from "./edit-success-card";
import { PageEditor } from "./page-editor";
import { PageNavigator } from "@/features/pdf-tools/shared/components/page-navigator";

const ACCEPT = "application/pdf,.pdf";

type EditToolProps = {
  /** The tool selected when a PDF is opened, e.g. "add-text" on the Add text page. */
  initialTool?: EditorTool;
  /** Drop zone prompt on small screens, where dropping isn't available. */
  choosePrompt?: string;
};

export function EditTool({ initialTool, choosePrompt = "Choose the PDF to edit" }: EditToolProps) {
  const edit = useEditPdf({ initialTool });
  const thumbnails = usePageThumbnails(edit.source ? [edit.source.id] : []);

  return (
    <div className="mx-auto max-w-[880px]">
      <p className="sr-only" role="status" aria-live="polite">
        {edit.announcement}
      </p>
      {edit.phase === "success" && edit.result ? (
        <EditSuccessCard result={edit.result} onBack={edit.backToEditing} onRestart={edit.reset} />
      ) : edit.phase === "processing" ? (
        <EditProcessingCard progress={edit.progress} onCancel={edit.cancel} />
      ) : edit.source ? (
        <EditorCard edit={edit} thumbnails={thumbnails} />
      ) : (
        <EmptyDropZone edit={edit} choosePrompt={choosePrompt} />
      )}
    </div>
  );
}

function rejectText(reason: RejectReason, size: number, limit: number) {
  if (reason === "too-large") return `${formatBytes(size)} — over the ${formatBytes(limit)} free limit.`;
  return "This isn’t a PDF file.";
}

function EmptyDropZone({ edit, choosePrompt }: { edit: EditController; choosePrompt: string }) {
  return (
    <FileDropZone
      onFiles={edit.setFile}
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
            <span className="md:hidden">{choosePrompt}</span>
          </p>
          <p className="m-0 hidden text-body-sm text-muted-foreground md:block">or</p>
          <Button size="lg" onClick={openPicker}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            Choose file
          </Button>
          <p className="m-0 text-body-sm text-muted-foreground">One PDF · up to {formatBytes(edit.freeLimitBytes)}</p>
          {edit.rejected ? (
            <div role="alert" className="flex items-center gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>
                <b className="font-semibold">{edit.rejected.name}</b> wasn’t added.{" "}
                {rejectText(edit.rejected.reason, edit.rejected.size, edit.freeLimitBytes)}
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
  "unsupported-image": "One of the images couldn’t be added to the PDF. Replace it with another PNG or JPG and try again.",
  "unsupported-text": "Some text uses characters standard PDF fonts can’t show. Edit that text and try again.",
} as const;

type EditorCardProps = { edit: EditController; thumbnails: ReturnType<typeof usePageThumbnails> };

function EditorCard({ edit, thumbnails }: EditorCardProps) {
  const source = edit.source;
  if (!source) return null;
  const problem = source.status === "encrypted" || source.status === "unreadable";
  const changes = edit.edits.length;
  const hint = source.status === "checking" ? "Reading your PDF…" : changes === 0 ? "Make at least 1 change" : null;

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl">
      <FileDropZone
        onFiles={edit.setFile}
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
                {source.status === "ready" ? formatPages(edit.pageCount) : "—"} · {formatBytes(source.file.size)}
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={openPicker}>
              Replace
            </Button>
            <Button variant="ghost" size="icon" onClick={edit.removeFile} aria-label={`Remove ${source.file.name}`}>
              <X aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </>
        )}
      </FileDropZone>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-3 md:p-5">
        {problem || edit.saveError ? (
          <div role="alert" className="flex gap-3 rounded-md bg-destructive-subtle px-4 py-3 text-label font-normal text-destructive">
            <CircleAlert className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
            <div>
              <b className="font-semibold">{problem ? "We couldn’t open this file." : "We couldn’t save your edits."}</b>{" "}
              {source.status === "encrypted"
                ? `${source.file.name} is password-protected. Remove the password and try again.`
                : source.status === "unreadable"
                  ? `${source.file.name} is damaged and can’t be read. Try another copy.`
                  : SAVE_ERRORS[edit.saveError ?? "failed"]}
            </div>
          </div>
        ) : null}

        {source.status === "ready" ? (
          <>
            <p className="m-0 flex gap-2 rounded-md bg-warning-subtle px-3 py-2 text-body-sm">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>
                Changes are drawn over the page. The original text and images stay in the file underneath, so don’t use this
                to hide sensitive information.
              </span>
            </p>
            <PageEditor edit={edit} file={source} thumbnails={thumbnails} />
            <PageNavigator
              file={source}
              pageIndex={edit.pageIndex}
              pageCount={edit.pageCount}
              editedPages={pagesWithEdits(edit.edits)}
              thumbnails={thumbnails}
              onGoTo={edit.goToPage}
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
            <span className="font-mono text-foreground">{changes}</span> {changes === 1 ? "change" : "changes"} ·{" "}
            <PrivacyNote title="Processed in your browser." className="inline-flex">
              Nothing is uploaded.
            </PrivacyNote>
          </span>
        )}
        <Button size="lg" className="w-full md:w-auto" onClick={edit.save} aria-disabled={!edit.canSave}>
          <SquarePen aria-hidden="true" strokeWidth={1.75} />
          Save edited PDF
        </Button>
      </div>
    </div>
  );
}
