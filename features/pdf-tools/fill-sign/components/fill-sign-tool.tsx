"use client";

import { ClipboardCheck, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrivacyNote } from "@/components/shared/privacy-note";
import {
  PageSigner,
  pagesWithPlacements,
  SignDropZone,
  SignFileBar,
  SignProblemAlert,
  SignProcessingCard,
  SignSuccessCard,
} from "@/features/pdf-tools/sign";
import { PageNavigator } from "@/features/pdf-tools/shared/components/page-navigator";
import { usePageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { useFillSign, type FillSignController } from "../hooks/use-fill-sign";
import { countFilled } from "../utils/form-values";
import { FieldsPanel } from "./fields-panel";
import { FormOverlay } from "./form-overlay";
import { TextControls } from "./text-controls";
import { TextLayer } from "./text-layer";

const SUCCESS_LABELS = { title: "Your filled PDF is ready", back: "Keep editing", restart: "Fill another PDF" };

export function FillSignTool() {
  const fill = useFillSign();
  const { sign } = fill;
  const thumbnails = usePageThumbnails(sign.source ? [sign.source.id] : []);

  return (
    <div className="mx-auto max-w-[1040px]">
      <p className="sr-only" role="status" aria-live="polite">
        {sign.announcement}
      </p>
      {sign.phase === "success" && sign.result ? (
        <SignSuccessCard result={sign.result} onBack={sign.backToSigning} onRestart={sign.reset} labels={SUCCESS_LABELS} />
      ) : sign.phase === "processing" ? (
        <SignProcessingCard progress={sign.progress} onCancel={sign.cancel} title="Saving your filled PDF…" />
      ) : sign.source ? (
        <FillCard fill={fill} thumbnails={thumbnails} />
      ) : (
        <SignDropZone sign={sign} />
      )}
    </div>
  );
}

type FillCardProps = { fill: FillSignController; thumbnails: ReturnType<typeof usePageThumbnails> };

function FillCard({ fill, thumbnails }: FillCardProps) {
  const { sign } = fill;
  const source = sign.source;
  if (!source) return null;
  const problem = source.status === "encrypted" || source.status === "unreadable";
  const { filled, total } = countFilled(fill.fields, fill.values);
  const items = sign.placements.length;
  const hint =
    source.status === "checking"
      ? "Reading your PDF…"
      : fill.fieldsStatus === "reading"
        ? "Looking for form fields…"
        : !sign.canSave
          ? total > 0
            ? "Fill in the form, then save"
            : "Click on the page to type, or add your signature"
          : null;

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl">
      <SignFileBar sign={sign} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-3 md:p-5">
        <SignProblemAlert sign={sign} resultNoun="filled" />

        {source.status === "ready" ? (
          <>
            <p className="m-0 flex gap-2 rounded-md bg-warning-subtle px-3 py-2 text-body-sm">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>
                Signing adds a picture of your signature to the page. It isn’t a certificate-based digital signature and doesn’t
                prove who signed.
              </span>
            </p>
            <PageSigner
              sign={sign}
              file={source}
              thumbnails={thumbnails}
              renderOverlay={({ geometry, viewport }) => (
                <>
                  {/* The click-to-type layer sits under the form fields, so fields stay clickable. */}
                  <TextLayer fill={fill} geometry={geometry} viewport={viewport} />
                  <FormOverlay fill={fill} geometry={geometry} viewport={viewport} />
                </>
              )}
              aside={
                <>
                  <FieldsPanel fill={fill} />
                  <TextControls fill={fill} />
                </>
              }
              onEditText={fill.editPlacedText}
              hiddenId={fill.draft?.id}
            />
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
            {total > 0 ? (
              <>
                <span className="font-mono text-foreground">{filled}</span> of <span className="font-mono text-foreground">{total}</span>{" "}
                fields ·{" "}
              </>
            ) : null}
            <span className="font-mono text-foreground">{items}</span> {items === 1 ? "item" : "items"} added ·{" "}
            <PrivacyNote title="Processed in your browser." className="inline-flex">
              Nothing is uploaded.
            </PrivacyNote>
          </span>
        )}
        <Button size="lg" className="w-full md:w-auto" onClick={sign.save} aria-disabled={!sign.canSave}>
          <ClipboardCheck aria-hidden="true" strokeWidth={1.75} />
          Save filled PDF
        </Button>
      </div>
    </div>
  );
}
