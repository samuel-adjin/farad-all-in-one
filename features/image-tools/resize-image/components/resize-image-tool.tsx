"use client";

import { useId, useState } from "react";
import { CircleAlert, Loader, Scaling } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChoiceChips } from "@/components/shared/choice-chips";
import { FileDropZone } from "@/components/shared/file-drop-zone";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { ImageDropZone } from "@/features/image-tools/shared/components/image-drop-zone";
import { ImageFileBar } from "@/features/image-tools/shared/components/image-file-bar";
import { ImageResult } from "@/features/image-tools/shared/components/image-result";
import { IMAGE_INPUT_ACCEPT, OUTPUT_FORMATS, type OutputFormat } from "@/features/image-tools/shared/utils/image-file";
import { formatBytes } from "@/lib/format";
import { useResizeImage, type ResizeController, type ResizeDefaults } from "../hooks/use-resize-image";
import { KB, parsePositiveInt, TARGET_PRESETS_KB } from "../utils/target-size";

type ResizeImageToolProps = { defaults?: ResizeDefaults };

export function ResizeImageTool({ defaults }: ResizeImageToolProps) {
  const resize = useResizeImage(defaults);

  return (
    <div className="mx-auto max-w-[720px]">
      <p className="sr-only" role="status" aria-live="polite">
        {resize.busy ? "Resizing your image…" : resize.result ? "Your image is ready." : ""}
      </p>
      {resize.source ? (
        <Editor resize={resize} />
      ) : (
        <ImageDropZone onFile={resize.pick} prompt="Choose the image to resize" rejected={resize.rejected} error={resize.readError} />
      )}
    </div>
  );
}

const inputClass =
  "h-10 w-full rounded-md border border-input bg-card px-3 text-body text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

function Editor({ resize }: { resize: ResizeController }) {
  const source = resize.source;
  if (!source) return null;
  const { result } = resize;

  return (
    <FileDropZone
      onFiles={(files) => {
        const [file] = files;
        if (file) void resize.pick(file);
      }}
      accept={IMAGE_INPUT_ACCEPT}
      multiple={false}
      className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl"
      overClassName="ring-2 ring-primary"
    >
      {({ openPicker }) => (
        <>
          <ImageFileBar source={source} onReplace={openPicker} onRemove={resize.reset} />
          <div className="grid gap-6 p-3 md:p-5">
            <TargetSizeField resize={resize} />
            <DimensionsField resize={resize} />
            <ChoiceChips<OutputFormat>
              legend="Format"
              choices={OUTPUT_FORMATS.map(({ value, label }) => ({ value, label }))}
              value={resize.format}
              onChange={resize.setFormat}
            />
            {resize.format === "png" && resize.targetKb ? (
              <p className="m-0 text-body-sm text-muted-foreground">
                PNG has no quality setting, so we’ll shrink the dimensions to reach the size. JPG keeps more detail at small sizes.
              </p>
            ) : null}
            {resize.rejected ? (
              <p role="alert" className="m-0 flex items-start gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                {resize.rejected.name} wasn’t added. It must be a JPG, PNG or WebP image under 25 MB.
              </p>
            ) : null}
            {resize.failed ? (
              <p role="alert" className="m-0 flex items-start gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                {resize.failed}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-background p-3 md:px-5 md:py-4">
            <PrivacyNote title="Processed in your browser.">Nothing is uploaded.</PrivacyNote>
            <div className="flex w-full gap-2 md:w-auto">
              {resize.busy ? (
                <Button variant="ghost" onClick={resize.cancel}>
                  Cancel
                </Button>
              ) : null}
              <Button size="lg" className="flex-1 md:flex-none" onClick={() => void resize.run()} aria-disabled={resize.busy}>
                {resize.busy ? <Loader className="animate-spin" aria-hidden="true" strokeWidth={1.75} /> : <Scaling aria-hidden="true" strokeWidth={1.75} />}
                {resize.busy ? "Resizing…" : "Resize image"}
              </Button>
            </div>
          </div>
          {result ? (
            <ImageResult
              {...result}
              heading={
                result.target
                  ? result.target.reached
                    ? `Under ${formatBytes(result.target.bytes)}`
                    : `We couldn’t reach ${formatBytes(result.target.bytes)}`
                  : undefined
              }
              note={
                result.target && !result.target.reached
                  ? "This is the smallest we could make it. Try smaller dimensions or the JPG format."
                  : undefined
              }
              warning={Boolean(result.target && !result.target.reached)}
              transparent={resize.format !== "jpeg"}
            />
          ) : null}
        </>
      )}
    </FileDropZone>
  );
}

function TargetSizeField({ resize }: { resize: ResizeController }) {
  const customId = useId();
  const isPreset = resize.targetKb === null || (TARGET_PRESETS_KB as readonly number[]).includes(resize.targetKb);
  const [custom, setCustom] = useState(isPreset ? "" : String(resize.targetKb));
  const choices = [
    { value: 0, label: "No limit" },
    ...TARGET_PRESETS_KB.map((kb) => ({ value: kb, label: formatBytes(kb * KB) })),
  ];

  return (
    <div className="grid gap-3">
      <ChoiceChips<number>
        legend="Maximum file size"
        choices={choices}
        value={isPreset ? (resize.targetKb ?? 0) : -1}
        onChange={(value) => {
          setCustom("");
          resize.setTargetKb(value === 0 ? null : value);
        }}
      />
      <div className="flex items-center gap-2">
        <label htmlFor={customId} className="text-body-sm text-muted-foreground">
          Or exactly
        </label>
        <input
          id={customId}
          inputMode="numeric"
          className={`${inputClass} w-28`}
          placeholder="e.g. 30"
          value={custom}
          onChange={(event) => {
            setCustom(event.target.value);
            const kb = parsePositiveInt(event.target.value, 50_000);
            if (kb) resize.setTargetKb(kb);
          }}
        />
        <span className="text-body-sm text-muted-foreground">KB</span>
      </div>
    </div>
  );
}

function DimensionsField({ resize }: { resize: ResizeController }) {
  const id = useId();
  const { dimensions } = resize;
  const [width, setWidth] = useState(dimensions.width ? String(dimensions.width) : "");
  const [height, setHeight] = useState(dimensions.height ? String(dimensions.height) : "");

  return (
    <fieldset className="m-0 grid gap-2 border-0 p-0">
      <legend className="mb-2 p-0 text-label font-medium">Dimensions (optional)</legend>
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1.5">
          <span className="text-body-sm text-muted-foreground">Width (px)</span>
          <input
            inputMode="numeric"
            className={`${inputClass} w-32`}
            placeholder={String(resize.source?.width ?? "")}
            value={width}
            aria-invalid={width !== "" && parsePositiveInt(width) === null ? true : undefined}
            onChange={(event) => {
              setWidth(event.target.value);
              resize.setDimensions({ ...dimensions, width: parsePositiveInt(event.target.value) });
            }}
          />
        </label>
        <span className="pb-2.5 text-muted-foreground" aria-hidden="true">
          ×
        </span>
        <label className="grid gap-1.5">
          <span className="text-body-sm text-muted-foreground">Height (px)</span>
          <input
            inputMode="numeric"
            className={`${inputClass} w-32`}
            placeholder={String(resize.source?.height ?? "")}
            value={height}
            aria-invalid={height !== "" && parsePositiveInt(height) === null ? true : undefined}
            onChange={(event) => {
              setHeight(event.target.value);
              resize.setDimensions({ ...dimensions, height: parsePositiveInt(event.target.value) });
            }}
          />
        </label>
        <label htmlFor={`${id}-ratio`} className="flex items-center gap-2 pb-2.5 text-body-sm">
          <input
            id={`${id}-ratio`}
            type="checkbox"
            className="accent-primary"
            checked={dimensions.keepRatio}
            onChange={(event) => resize.setDimensions({ ...dimensions, keepRatio: event.target.checked })}
          />
          Keep proportions
        </label>
      </div>
      <p className="m-0 text-body-sm text-muted-foreground">Leave both empty to keep the original size.</p>
    </fieldset>
  );
}
