"use client";

import { CircleAlert, Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { formatBytes } from "@/lib/format";
import { IMAGE_INPUT_ACCEPT, MAX_IMAGE_BYTES, type ImageRejectReason } from "../utils/image-file";

type ImageDropZoneProps = {
  onFile: (file: File) => void;
  /** Mobile prompt, e.g. "Choose the photo to resize". */
  prompt: string;
  rejected: { name: string; reason: ImageRejectReason } | null;
  error?: string | null;
};

export function rejectMessage(reason: ImageRejectReason): string {
  return reason === "too-large"
    ? `It’s over the ${formatBytes(MAX_IMAGE_BYTES)} size limit.`
    : "It isn’t a JPG, PNG or WebP image.";
}

/** Single-image picker with drag-and-drop as an enhancement. */
export function ImageDropZone({ onFile, prompt, rejected, error }: ImageDropZoneProps) {
  return (
    <FileDropZone
      onFiles={(files) => {
        const [file] = files;
        if (file) onFile(file);
      }}
      accept={IMAGE_INPUT_ACCEPT}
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
            <span className="hidden md:inline">Drop an image here</span>
            <span className="md:hidden">{prompt}</span>
          </p>
          <p className="m-0 hidden text-body-sm text-muted-foreground md:block">or</p>
          <Button size="lg" onClick={openPicker}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            Choose image
          </Button>
          <p className="m-0 text-body-sm text-muted-foreground">JPG, PNG or WebP · up to {formatBytes(MAX_IMAGE_BYTES)}</p>
          {rejected ? (
            <div role="alert" className="flex items-center gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>
                <b className="font-semibold">{rejected.name}</b> wasn’t added. {rejectMessage(rejected.reason)}
              </span>
            </div>
          ) : null}
          {error ? (
            <div role="alert" className="flex items-center gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>{error}</span>
            </div>
          ) : null}
          <PrivacyNote className="mt-2" title="Processed in your browser.">
            Your image never leaves your device.
          </PrivacyNote>
        </>
      )}
    </FileDropZone>
  );
}
