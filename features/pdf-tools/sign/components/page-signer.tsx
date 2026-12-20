"use client";

import { useId, useState, type ReactNode } from "react";
import { CalendarDays, Loader, Minus, Plus, Redo2, Signature, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageImage } from "@/features/pdf-tools/shared/components/page-image";
import { usePageObjects } from "@/features/pdf-tools/shared/hooks/use-page-objects";
import type { PageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import { viewportOf, type PageGeometry, type Viewport } from "@/features/pdf-tools/shared/utils/coords";
import type { SignController, SignFile } from "../hooks/use-sign-pdf";
import { describePlacement, formatSigningDate, type Placement } from "../utils/placements";
import { PlacedItem } from "./placed-item";
import { SignatureCreator } from "./signature-creator";

type PageSignerProps = {
  sign: SignController;
  file: SignFile;
  thumbnails: PageThumbnails;
  /** Extra controls drawn over the page, under the placed items, such as form fields. */
  renderOverlay?: (page: { geometry: PageGeometry; viewport: Viewport }) => ReactNode;
  /** Shown at the top of the side panel. */
  aside?: ReactNode;
  /** When given, double-clicking a placed text (or pressing Enter on it) asks to edit its words. */
  onEditText?: (placement: Placement, geometry: PageGeometry) => void;
  /** A placement not to draw, e.g. one whose words are being edited in place. */
  hiddenId?: string;
};

const GROW = 1.1;

export function PageSigner({ sign, file, thumbnails, renderOverlay, aside, onEditText, hiddenId }: PageSignerProps) {
  const pageIndex = sign.pageIndex;
  const state = usePageObjects(file, pageIndex);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const geometry = state.status === "ready" ? state.objects.geometry : null;
  const viewport = geometry ? viewportOf(geometry) : null;
  const pagePlacements = sign.placements.filter((p) => p.pageIndex === pageIndex);
  const shownPlacements = hiddenId ? pagePlacements.filter((p) => p.id !== hiddenId) : pagePlacements;
  const showCreator = creating || !sign.signature;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Signing tools">
        <Button variant="outline" size="sm" onClick={sign.undo} aria-disabled={!sign.canUndo} disabled={!sign.canUndo}>
          <Undo2 aria-hidden="true" strokeWidth={1.75} />
          Undo
        </Button>
        <Button variant="outline" size="sm" onClick={sign.redo} aria-disabled={!sign.canRedo} disabled={!sign.canRedo}>
          <Redo2 aria-hidden="true" strokeWidth={1.75} />
          Redo
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_300px]">
        <div className="grid place-items-center rounded-md bg-muted/40 p-2 md:p-4">
          <div
            role="group"
            aria-label={`Page ${pageIndex + 1}`}
            className="relative w-full max-w-[640px] overflow-hidden bg-card shadow-md"
            style={viewport ? { aspectRatio: `${viewport.width} / ${viewport.height}` } : { aspectRatio: "3 / 4" }}
          >
            <PageImage thumbnails={thumbnails} file={file} pageIndex={pageIndex} size="large" className="absolute inset-0 size-full" />
            {geometry && viewport ? renderOverlay?.({ geometry, viewport }) : null}
            {geometry && viewport ? (
              shownPlacements.map((placement) => (
                <PlacedItem
                  key={placement.id}
                  placement={placement}
                  viewport={viewport}
                  imageUrl={placement.kind === "signature" ? sign.assets[placement.assetId]?.url : undefined}
                  selected={placement.id === selectedId}
                  onSelect={() => setSelectedId(placement.id)}
                  onMove={(rect, message) => sign.move(placement.id, rect, geometry, message)}
                  onResize={(factor) => sign.resize(placement, factor, geometry)}
                  onRemove={() => sign.remove(placement)}
                  onEdit={onEditText && placement.kind === "text" ? () => onEditText(placement, geometry) : undefined}
                />
              ))
            ) : state.status === "error" ? (
              <p role="alert" className="absolute inset-x-4 top-4 m-0 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
                We couldn’t read this page, so it can’t be signed. Try another page.
              </p>
            ) : (
              <span className="absolute inset-0 grid place-items-center" role="status">
                <Loader className="size-6 animate-spin text-muted-foreground" aria-hidden="true" strokeWidth={1.75} />
                <span className="sr-only">Reading page…</span>
              </span>
            )}
          </div>
        </div>

        <div className="grid content-start gap-4">
          {aside}
          {showCreator ? (
            <SignatureCreator
              sign={sign}
              onCancel={sign.signature ? () => setCreating(false) : undefined}
              onCreated={() => setCreating(false)}
            />
          ) : sign.signature ? (
            <section aria-label="Your signature" className="grid gap-3 rounded-md border border-border bg-background p-3 md:p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="m-0 text-label font-semibold">Your signature</h2>
                <Button variant="link" size="sm" className="h-auto p-0 text-body-sm" onClick={() => setCreating(true)}>
                  Change
                </Button>
              </div>
              <div className="grid h-20 place-items-center rounded-md border border-input bg-white p-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob: URL; next/image cannot optimize it */}
                <img src={sign.signature.url} alt="Your signature" className="max-h-full max-w-full object-contain" />
              </div>
              <Button
                onClick={() => {
                  if (!geometry) return;
                  setSelectedId(sign.placeSignature(geometry));
                }}
                aria-disabled={!geometry}
              >
                <Signature aria-hidden="true" strokeWidth={1.75} />
                Place on page {pageIndex + 1}
              </Button>
            </section>
          ) : null}

          <DateField geometry={geometry} sign={sign} onPlaced={setSelectedId} />

          <PlacedList
            placements={pagePlacements}
            selectedId={selectedId}
            onResize={(placement, factor) => geometry && sign.resize(placement, factor, geometry)}
            onRemove={(placement) => {
              sign.remove(placement);
              if (placement.id === selectedId) setSelectedId(null);
            }}
          />
        </div>
      </div>
    </div>
  );
}

type DateFieldProps = { sign: SignController; geometry: PageGeometry | null; onPlaced: (id: string) => void };

function DateField({ sign, geometry, onPlaced }: DateFieldProps) {
  const id = useId();
  // Computed once, when the field first shows; editing is allowed for another date or a name.
  const [text, setText] = useState(() => formatSigningDate(new Date()));
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    if (!geometry) return;
    const result = sign.placeText(text, geometry);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    setError(null);
    onPlaced(result.id);
  };

  return (
    <section aria-labelledby={`${id}-title`} className="grid gap-2 rounded-md border border-border bg-background p-3 md:p-4">
      <h2 id={`${id}-title`} className="m-0 text-label font-semibold">
        Date or text
      </h2>
      <label htmlFor={`${id}-text`} className="sr-only">
        Text to add
      </label>
      <div className="flex gap-2">
        <input
          id={`${id}-text`}
          type="text"
          value={text}
          maxLength={80}
          onChange={(event) => setText(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-9 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-body-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <Button variant="outline" size="sm" className="h-9" onClick={add} aria-disabled={!geometry}>
          <CalendarDays aria-hidden="true" strokeWidth={1.75} />
          Add
        </Button>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="m-0 text-body-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}

type PlacedListProps = {
  placements: readonly Placement[];
  selectedId: string | null;
  onResize: (placement: Placement, factor: number) => void;
  onRemove: (placement: Placement) => void;
};

/** Every item on the page, with buttons as an alternative to dragging and shortcuts. */
function PlacedList({ placements, selectedId, onResize, onRemove }: PlacedListProps) {
  const id = useId();
  return (
    <section aria-labelledby={`${id}-title`} className="grid gap-2">
      <h2 id={`${id}-title`} className="m-0 text-label font-semibold">
        On this page
      </h2>
      {placements.length === 0 ? (
        <p className="m-0 text-body-sm text-muted-foreground">Nothing added to this page yet.</p>
      ) : (
        <ul className="m-0 grid list-none gap-1.5 p-0">
          {placements.map((placement) => {
            const label = describePlacement(placement);
            return (
              <li
                key={placement.id}
                className={
                  placement.id === selectedId
                    ? "flex items-center gap-1 rounded-md border border-primary bg-accent px-2 py-1"
                    : "flex items-center gap-1 rounded-md border border-border px-2 py-1"
                }
              >
                <span className="min-w-0 flex-1 truncate text-body-sm">{label}</span>
                <Button variant="ghost" size="icon" className="size-8" onClick={() => onResize(placement, 1 / GROW)} aria-label={`Make ${label} smaller`}>
                  <Minus aria-hidden="true" strokeWidth={1.75} />
                </Button>
                <Button variant="ghost" size="icon" className="size-8" onClick={() => onResize(placement, GROW)} aria-label={`Make ${label} larger`}>
                  <Plus aria-hidden="true" strokeWidth={1.75} />
                </Button>
                <Button variant="ghost" size="icon" className="size-8" onClick={() => onRemove(placement)} aria-label={`Remove ${label}`}>
                  <Trash2 aria-hidden="true" strokeWidth={1.75} />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
