"use client";

import { useEffect, useRef } from "react";
import { Check, CircleAlert, Download, Info, Loader, ScanFace, SquareUser } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChoiceChips } from "@/components/shared/choice-chips";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { ImageDropZone } from "@/features/image-tools/shared/components/image-drop-zone";
import { ImageFileBar } from "@/features/image-tools/shared/components/image-file-bar";
import { IMAGE_INPUT_ACCEPT } from "@/features/image-tools/shared/utils/image-file";
import { formatBytes } from "@/lib/format";
import { usePassportPhoto, type PassportController, type PassportResult } from "../hooks/use-passport-photo";
import { specPixels } from "../utils/photo-specs";
import { BackgroundPicker } from "./background-picker";
import { CropFrame } from "./crop-frame";
import { SizePicker } from "./size-picker";

type PassportPhotoToolProps = { initialSpecId?: string };

const SIZE_LIMITS = [
  { value: 0, label: "No limit" },
  { value: 20, label: "20 KB" },
  { value: 50, label: "50 KB" },
  { value: 100, label: "100 KB" },
  { value: 240, label: "240 KB" },
] as const;

export function PassportPhotoTool({ initialSpecId }: PassportPhotoToolProps) {
  const passport = usePassportPhoto(initialSpecId);
  return (
    <div className="mx-auto max-w-[720px]">
      <p className="sr-only" role="status" aria-live="polite">
        {passport.busy ? "Making your photo…" : passport.result ? "Your photo and print sheet are ready." : ""}
      </p>
      {passport.source ? (
        <Editor passport={passport} />
      ) : (
        <ImageDropZone onFile={passport.pick} prompt="Choose your photo" rejected={passport.rejected} error={passport.readError} />
      )}
    </div>
  );
}

function Editor({ passport }: { passport: PassportController }) {
  const { source, photo, spec } = passport;
  if (!source || !photo) return null;
  const pixels = specPixels(spec);

  return (
    <FileDropZone
      onFiles={(files) => {
        const [file] = files;
        if (file) void passport.pick(file);
      }}
      accept={IMAGE_INPUT_ACCEPT}
      multiple={false}
      className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl"
      overClassName="ring-2 ring-primary"
    >
      {({ openPicker }) => (
        <>
          <ImageFileBar source={source} onReplace={openPicker} onRemove={passport.reset} />
          <div className="grid gap-6 p-3 md:grid-cols-[minmax(0,1fr)_300px] md:p-5">
            <div className="grid content-start gap-5">
              <SizePicker
                specId={passport.specId}
                spec={spec}
                customSize={passport.customSize}
                customError={passport.customError}
                onSpecChange={passport.setSpecId}
                onCustomChange={passport.setCustomSize}
              />
              <AnalysisNote analysis={passport.analysis} />
              <BackgroundPicker
                value={passport.background}
                onChange={passport.setBackground}
                strength={passport.edgeStrength}
                onStrengthChange={passport.setEdgeStrength}
                available={passport.analysis.status === "ready" && passport.analysis.mask !== null}
              />
              <ChoiceChips<number>
                legend="Upload size limit (for online forms)"
                choices={SIZE_LIMITS}
                value={passport.maxKb ?? 0}
                onChange={(value) => passport.setMaxKb(value === 0 ? null : value)}
              />
              <div className="flex gap-2 rounded-md bg-accent px-4 py-3 text-body-sm text-accent-foreground">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                <span>
                  Line your eyes up with the dashed band and your head with the oval. Use even lighting and look straight at
                  the camera. Rules change, so check the official photo guidance before you submit.
                </span>
              </div>
            </div>
            <CropFrame
              image={photo}
              spec={spec}
              aspect={pixels.width / pixels.height}
              crop={passport.crop}
              onChange={passport.setCrop}
              onRefit={passport.face ? passport.refit : undefined}
              headCheck={passport.headCheck}
            />
          </div>
          {passport.failed ? (
            <p role="alert" className="mx-3 mb-3 flex items-start gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive md:mx-5">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              We couldn’t make your photo. Try again or use another image.
            </p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-background p-3 md:px-5 md:py-4">
            <PrivacyNote title="Processed in your browser.">Your photo is never uploaded.</PrivacyNote>
            <Button size="lg" className="w-full md:w-auto" onClick={() => void passport.make()} aria-disabled={passport.busy || passport.customError !== null}>
              {passport.busy ? <Loader className="animate-spin" aria-hidden="true" strokeWidth={1.75} /> : <SquareUser aria-hidden="true" strokeWidth={1.75} />}
              Make passport photo
            </Button>
          </div>
          {passport.result ? <Result result={passport.result} maxKb={passport.maxKb} /> : null}
        </>
      )}
    </FileDropZone>
  );
}

function AnalysisNote({ analysis }: { analysis: PassportController["analysis"] }) {
  const base = "m-0 flex items-start gap-2 rounded-md px-3 py-2 text-body-sm";
  if (analysis.status === "working") {
    return (
      <p className={`${base} bg-muted text-muted-foreground`} role="status">
        <Loader className="mt-0.5 size-4 shrink-0 animate-spin" aria-hidden="true" strokeWidth={1.75} />
        Finding your face and background… this runs on your device.
      </p>
    );
  }
  if (analysis.status === "ready" && analysis.face) {
    return (
      <p className={`${base} bg-success-subtle text-success`} role="status">
        <ScanFace className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
        Head positioned automatically. Adjust it if needed.
      </p>
    );
  }
  if (analysis.status === "ready" || analysis.status === "unavailable") {
    return (
      <p className={`${base} bg-warning-subtle text-warning`} role="status">
        <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
        {analysis.status === "ready"
          ? "We couldn’t find a face, so position your head with the slider and arrows."
          : "Automatic fitting and background removal aren’t available in this browser. You can still frame the photo by hand."}
      </p>
    );
  }
  return null;
}

function Result({ result, maxKb }: { result: PassportResult; maxKb: number | null }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, [result]);
  const { photo, sheet } = result;

  return (
    <div className="grid gap-5 border-t border-border px-4 pt-8 pb-6 md:px-6">
      <div className="grid justify-items-center gap-2 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-success-subtle text-success">
          <Check className="size-5" aria-hidden="true" strokeWidth={1.75} />
        </span>
        <h2 ref={headingRef} tabIndex={-1} className="m-0 text-[22px] leading-[28px] font-semibold outline-none">
          Your photo is ready
        </h2>
        {maxKb && !photo.reachedTarget ? (
          <p className="m-0 text-body-sm text-muted-foreground">
            We couldn’t get it under {maxKb} KB at the required size. The smallest version is {formatBytes(photo.size)}.
          </p>
        ) : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <DownloadTile label="Digital photo" action="Download photo" hint={`${photo.width} × ${photo.height} px · ${formatBytes(photo.size)}`} url={photo.url} fileName={photo.fileName} />
        <DownloadTile
          label={`Print sheet · ${sheet.count} photos`}
          action="Download print sheet"
          hint={`4 × 6 in photo paper · ${formatBytes(sheet.size)}`}
          url={sheet.url}
          fileName={sheet.fileName}
        />
      </div>
      <p className="m-0 text-center text-body-sm text-muted-foreground">
        Print the sheet at 100% (“actual size”) on 4 × 6 in photo paper, then cut along the grey lines.
      </p>
    </div>
  );
}

function DownloadTile({ label, action, hint, url, fileName }: { label: string; action: string; hint: string; url: string; fileName: string }) {
  return (
    <div className="grid content-start justify-items-center gap-2 rounded-md border border-border p-3 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- local object URL made in the browser */}
      <img src={url} alt={`Preview: ${label}`} className="max-h-[180px] max-w-full rounded-sm border border-border object-contain" />
      <span className="text-label font-medium">{label}</span>
      <span className="font-mono text-caption text-muted-foreground">{hint}</span>
      <Button asChild variant="outline" size="sm">
        <a href={url} download={fileName}>
          <Download aria-hidden="true" strokeWidth={1.75} />
          {action}
        </a>
      </Button>
    </div>
  );
}
