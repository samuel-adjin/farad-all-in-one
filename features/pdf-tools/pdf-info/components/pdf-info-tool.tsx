"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert, FileSearch, Lock, Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { PLANS } from "@/config/plans";
import { formatBytes, formatPages } from "@/features/pdf-tools/shared/utils/format";
import { PdfInfoError, readPdfInfo, type PdfInfo } from "../utils/read-pdf-info";

const ACCEPT = "application/pdf,.pdf";
const LIMIT = PLANS.free.maxFileBytes;

type State =
  | { status: "empty" }
  | { status: "reading"; name: string }
  | { status: "ready"; name: string; info: PdfInfo }
  | { status: "error"; name: string; message: string };

const ERRORS: Record<PdfInfoError["code"] | "too-large", string> = {
  "not-pdf": "isn’t a PDF file.",
  unreadable: "is damaged and can’t be read.",
  "too-large": `is over the ${formatBytes(LIMIT)} size limit.`,
};

export function PdfInfoTool() {
  const [state, setState] = useState<State>({ status: "empty" });
  // Ignores a slow read that finishes after a newer file was picked.
  const readIdRef = useRef(0);

  const read = async (files: File[]) => {
    const [file] = files;
    if (!file) return;
    const readId = ++readIdRef.current;
    if (file.size > LIMIT) return setState({ status: "error", name: file.name, message: ERRORS["too-large"] });
    setState({ status: "reading", name: file.name });
    try {
      const info = await readPdfInfo(file);
      if (readId === readIdRef.current) setState({ status: "ready", name: file.name, info });
    } catch (error) {
      if (readId !== readIdRef.current) return;
      const code = error instanceof PdfInfoError ? error.code : "unreadable";
      setState({ status: "error", name: file.name, message: ERRORS[code] });
    }
  };

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="sr-only" role="status" aria-live="polite">
        {state.status === "reading" ? `Reading ${state.name}…` : state.status === "ready" ? `Details for ${state.name} are ready.` : ""}
      </p>
      <FileDropZone
        onFiles={read}
        accept={ACCEPT}
        multiple={false}
        className={
          state.status === "ready"
            ? "overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl"
            : "grid justify-items-center gap-3 rounded-xl border-[1.5px] border-dashed border-input bg-card px-4 py-7 text-center md:px-6 md:py-16"
        }
        overClassName={state.status === "ready" ? "ring-2 ring-primary" : "border-solid border-primary bg-accent"}
      >
        {({ openPicker }) =>
          state.status === "ready" ? (
            <InfoCard name={state.name} info={state.info} onReplace={openPicker} />
          ) : (
            <>
              <div className="grid size-12 place-items-center rounded-lg bg-accent text-accent-foreground">
                <Upload className="size-6" aria-hidden="true" strokeWidth={1.75} />
              </div>
              <p className="m-0 text-[17px] leading-6 font-semibold">
                <span className="hidden md:inline">Drop a PDF here</span>
                <span className="md:hidden">Choose a PDF to inspect</span>
              </p>
              <Button size="lg" onClick={openPicker} aria-disabled={state.status === "reading"}>
                <Plus aria-hidden="true" strokeWidth={1.75} />
                {state.status === "reading" ? "Reading…" : "Choose file"}
              </Button>
              <p className="m-0 text-body-sm text-muted-foreground">One PDF · up to {formatBytes(LIMIT)}</p>
              {state.status === "error" ? (
                <div role="alert" className="flex items-center gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
                  <CircleAlert className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                  <span>
                    <b className="font-semibold">{state.name}</b> {state.message}
                  </span>
                </div>
              ) : null}
              <PrivacyNote className="mt-2" title="Read in your browser.">
                Your file never leaves your device.
              </PrivacyNote>
            </>
          )
        }
      </FileDropZone>
    </div>
  );
}

function InfoCard({ name, info, onReplace }: { name: string; info: PdfInfo; onReplace: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, [info]);

  const rows: { label: string; value: string }[] = [
    { label: "File size", value: formatBytes(info.fileSize) },
    ...(info.pageCount !== undefined ? [{ label: "Pages", value: formatPages(info.pageCount) }] : []),
    ...(info.version ? [{ label: "PDF version", value: info.version }] : []),
    { label: "Password protected", value: info.encrypted ? "Yes" : "No" },
    ...(info.formFields !== undefined ? [{ label: "Fillable form fields", value: info.formFields ? String(info.formFields) : "None" }] : []),
    ...(info.metadata ?? []),
  ];

  return (
    <>
      <div className="flex items-center gap-3 border-b border-border p-3 md:px-5 md:py-4">
        <FileThumb />
        <div className="min-w-0 flex-1">
          <h2 ref={headingRef} tabIndex={-1} className="m-0 truncate text-label font-medium outline-none">
            {name}
          </h2>
          <div className="font-mono text-body-sm text-muted-foreground">{formatBytes(info.fileSize)}</div>
        </div>
        <Button variant="outline" size="sm" onClick={onReplace}>
          <FileSearch aria-hidden="true" strokeWidth={1.75} />
          Check another
        </Button>
      </div>
      <div className="grid gap-6 p-3 md:p-5">
        {info.encrypted ? (
          <p className="m-0 flex items-start gap-2 rounded-md bg-accent px-4 py-3 text-body-sm text-accent-foreground">
            <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
            This PDF is password-protected, so its pages and details are locked. Remove the password to see more.
          </p>
        ) : null}
        <dl className="m-0 grid grid-cols-[minmax(120px,auto)_1fr] gap-x-6 gap-y-3 text-body">
          {rows.map((row) => (
            <div key={row.label} className="contents">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="m-0 break-words">{row.value}</dd>
            </div>
          ))}
        </dl>
        {info.pageSizes?.length ? (
          <section aria-labelledby="pdf-info-sizes">
            <h3 id="pdf-info-sizes" className="m-0 mb-2 text-label font-semibold">
              Page sizes
            </h3>
            <ul className="m-0 grid list-none gap-1.5 p-0">
              {info.pageSizes.map((group) => (
                <li key={group.label} className="flex justify-between gap-4 rounded-md bg-muted px-3 py-2 text-body-sm">
                  <span>{group.label}</span>
                  <span className="font-mono text-muted-foreground">{formatPages(group.pages)}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <PrivacyNote title="Read in your browser.">Nothing is uploaded.</PrivacyNote>
      </div>
    </>
  );
}
