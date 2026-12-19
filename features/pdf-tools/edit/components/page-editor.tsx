"use client";

import { useId, useRef, useState, type MouseEvent } from "react";
import { ImagePlus, Loader, Redo2, Type, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageImage } from "@/features/pdf-tools/shared/components/page-image";
import type { PageThumbnails } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import type { EditController, EditFile } from "../hooks/use-edit-pdf";
import { usePageObjects } from "@/features/pdf-tools/shared/hooks/use-page-objects";
import { DEFAULT_TEXT_COLOR, sampleCoverColor } from "../utils/color";
import { normalizeRotation, pointToPdf, rectToViewport, viewportOf, type Rect } from "@/features/pdf-tools/shared/utils/coords";
import { scaleRect, targetEditFor, textEditFor, type ImageAddEdit, type TextAddEdit } from "../utils/edits";
import { unsupportedChars } from "@/features/pdf-tools/shared/utils/font-match";
import type { ImageBox, PageObjects, TextRun } from "@/features/pdf-tools/shared/utils/page-objects";
import { IMAGE_ACCEPT } from "../utils/validate-image";
import { AddedText, AddedTextControls, AddedTextField, type TextAddDraft } from "./added-text";
import { AddedImage, Hotspot, ImagePreview, TextPreview } from "./page-overlays";
import { InlineTextField, TextControls, type TextDraft } from "./text-edit-panel";

type Selection =
  | { kind: "text"; run: TextRun; draft: TextDraft }
  | { kind: "image"; box: ImageBox; number: number }
  | { kind: "added"; id: string }
  | { kind: "text-draft"; draft: TextAddDraft; id?: string }
  | { kind: "added-text"; id: string }
  | null;

type TextStyle = Pick<TextAddDraft, "font" | "fontSize" | "color">;

const DEFAULT_ADDED_STYLE: TextStyle = { font: "Helvetica", fontSize: 12, color: DEFAULT_TEXT_COLOR };

type PendingImage = { kind: "add" } | { kind: "replace"; box: ImageBox };

type PageEditorProps = { edit: EditController; file: EditFile; thumbnails: PageThumbnails };

const snippet = (text: string) => (text.length > 40 ? `${text.slice(0, 40)}…` : text);

export function PageEditor({ edit, file, thumbnails }: PageEditorProps) {
  const pageIndex = edit.pageIndex;
  const state = usePageObjects(file, pageIndex);
  const [selection, setSelection] = useState<Selection>(null);
  const [selectionPage, setSelectionPage] = useState(pageIndex);
  const pending = useRef<PendingImage>({ kind: "add" });
  const pageRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  /** True while a text draft is open; stops a blur after Apply or Escape applying it again. */
  const draftOpen = useRef(false);
  /** New text starts in the style last used. */
  const lastStyle = useRef<TextStyle>(DEFAULT_ADDED_STYLE);
  const inputId = useId();

  // Selections belong to one page; drop them when the page changes.
  if (selectionPage !== pageIndex) {
    setSelectionPage(pageIndex);
    setSelection(null);
  }

  const objects = state.status === "ready" ? state.objects : null;
  const viewport = objects ? viewportOf(objects.geometry) : null;
  // Replacement text is drawn upright in page space, which shows sideways on turned pages.
  const textLocked = objects ? normalizeRotation(objects.geometry.rotate) !== 0 : false;
  const runs = objects && !textLocked ? objects.runs : [];
  const pageEdits = edit.edits.filter((e) => e.pageIndex === pageIndex);

  /** Guesses the page colour around a rect from the rendered preview. */
  const coverColorFor = (rect: Rect) => {
    const element = pageRef.current;
    if (!element || !objects) return "#ffffff";
    const displayWidth = element.getBoundingClientRect().width;
    const scaled = viewportOf(objects.geometry, displayWidth / viewportOf(objects.geometry).width);
    return sampleCoverColor(element.querySelector("img"), rectToViewport(rect, scaled.transform), displayWidth);
  };

  const openPicker = (next: PendingImage) => {
    pending.current = next;
    document.getElementById(inputId)?.click();
  };

  const onImagePicked = async (picked: File | undefined) => {
    if (!picked || !objects) return;
    const action = pending.current;
    if (action.kind === "add") {
      const id = await edit.addImage(picked, pageIndex, objects.geometry);
      if (id) setSelection({ kind: "added", id });
    } else {
      await edit.replaceImage(picked, pageIndex, action.box, coverColorFor(action.box.rect));
      setSelection(null);
    }
  };

  const selectRun = (run: TextRun) => {
    const existing = textEditFor(edit.edits, run.id);
    setSelection({
      kind: "text",
      run,
      draft: existing
        ? { text: existing.text, fontSize: existing.fontSize, color: existing.color }
        : { text: run.text, fontSize: run.fontSize, color: DEFAULT_TEXT_COLOR },
    });
  };

  const startDraft = (draft: TextAddDraft, id?: string) => {
    draftOpen.current = true;
    setSelection({ kind: "text-draft", draft, id });
  };

  const cancelDraft = () => {
    draftOpen.current = false;
    setSelection(null);
  };

  const applyDraft = () => {
    if (selection?.kind !== "text-draft" || !objects || !draftOpen.current) return;
    const { draft, id } = selection;
    if (unsupportedChars(draft.text).length) return;
    draftOpen.current = false;
    lastStyle.current = { font: draft.font, fontSize: draft.fontSize, color: draft.color };
    if (id) {
      edit.updateAddedText(id, draft, objects.geometry, "Text updated.");
      setSelection(draft.text.trim() ? { kind: "added-text", id } : null);
    } else {
      const added = edit.addText(pageIndex, draft, objects.geometry);
      setSelection(added ? { kind: "added-text", id: added } : null);
    }
  };

  /** Starts new text where the page was clicked, or in the middle when placed from the keyboard. */
  const placeText = (event: MouseEvent<HTMLButtonElement>) => {
    if (!objects || !viewport) return;
    const box = event.currentTarget.getBoundingClientRect();
    const keyboard = event.detail === 0 || !box.width;
    const scale = box.width ? viewport.width / box.width : 1;
    const [x, y] = keyboard
      ? [viewport.width / 2, viewport.height / 2]
      : [(event.clientX - box.left) * scale, (event.clientY - box.top) * scale];
    edit.setTool("select");
    startDraft({ ...lastStyle.current, text: "", origin: pointToPdf(x, y, viewport.transform) });
  };

  const applyText = () => {
    if (selection?.kind !== "text") return;
    const { run, draft } = selection;
    const existing = textEditFor(edit.edits, run.id);
    edit.changeText(pageIndex, run, { ...draft, coverColor: existing?.coverColor ?? coverColorFor(run.rect) });
    setSelection(null);
  };

  const added = pageEdits.filter((e): e is ImageAddEdit => e.kind === "image-add");
  const selectedAdded = selection?.kind === "added" ? added.find((e) => e.id === selection.id) : undefined;
  const addedTexts = pageEdits.filter((e): e is TextAddEdit => e.kind === "text-add");
  const selectedText = selection?.kind === "added-text" ? addedTexts.find((e) => e.id === selection.id) : undefined;
  const placing = edit.tool === "add-text" && Boolean(objects) && !textLocked;

  return (
    <div className="grid gap-3">
      <input
        id={inputId}
        type="file"
        accept={IMAGE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const [picked] = Array.from(event.target.files ?? []);
          event.target.value = "";
          void onImagePicked(picked);
        }}
      />

      <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Edit tools">
        <Button
          variant="outline"
          size="sm"
          aria-pressed={edit.tool === "add-text"}
          className="aria-pressed:bg-accent aria-pressed:text-accent-foreground"
          onClick={() => edit.setTool(edit.tool === "add-text" ? "select" : "add-text")}
          disabled={!objects || textLocked}
        >
          <Type aria-hidden="true" strokeWidth={1.75} />
          Add text
        </Button>
        <Button variant="outline" size="sm" onClick={() => openPicker({ kind: "add" })} disabled={!objects}>
          <ImagePlus aria-hidden="true" strokeWidth={1.75} />
          Add image
        </Button>
        <div className="ms-auto flex gap-1">
          <Button variant="ghost" size="sm" onClick={edit.undo} disabled={!edit.canUndo}>
            <Undo2 aria-hidden="true" strokeWidth={1.75} />
            Undo
          </Button>
          <Button variant="ghost" size="sm" onClick={edit.redo} disabled={!edit.canRedo}>
            <Redo2 aria-hidden="true" strokeWidth={1.75} />
            Redo
          </Button>
          <Button variant="ghost" size="sm" onClick={edit.resetEdits} disabled={edit.edits.length === 0}>
            Reset
          </Button>
        </div>
      </div>

      {edit.imageError ? (
        <p role="alert" className="m-0 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
          {edit.imageError}
        </p>
      ) : null}

      <div ref={panelRef} className="min-h-10 rounded-md border border-border bg-background px-3 py-2">
        {selection?.kind === "text-draft" ? (
          <AddedTextControls
            title={selection.id ? "Edit added text" : "New text"}
            style={selection.draft}
            text={selection.draft.text}
            onStyle={(change) => setSelection({ ...selection, draft: { ...selection.draft, ...change } })}
          >
            <Button variant="ghost" size="sm" onClick={cancelDraft}>
              Cancel
            </Button>
            <Button size="sm" onClick={applyDraft} aria-disabled={unsupportedChars(selection.draft.text).length > 0}>
              Apply
            </Button>
          </AddedTextControls>
        ) : selectedText && objects ? (
          <AddedTextControls
            title="Added text"
            style={selectedText}
            text={selectedText.text}
            onStyle={(change) => {
              lastStyle.current = { font: selectedText.font, fontSize: selectedText.fontSize, color: selectedText.color, ...change };
              edit.updateAddedText(selectedText.id, change, objects.geometry, "Text style changed.");
            }}
          >
            <Button variant="outline" size="sm" onClick={() => startDraft(selectedText, selectedText.id)}>
              Edit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                edit.discardEdit(selectedText.id, "Added text removed.");
                setSelection(null);
              }}
            >
              Remove
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSelection(null)}>
              Done
            </Button>
          </AddedTextControls>
        ) : placing ? (
          <span className="text-body-sm text-muted-foreground">
            Click anywhere on the page to add text, or press Enter on the page to start in the middle.
          </span>
        ) : selection?.kind === "text" ? (
          <TextControls
            draft={selection.draft}
            edited={Boolean(textEditFor(edit.edits, selection.run.id))}
            onChange={(draft) => setSelection({ ...selection, draft })}
            onApply={applyText}
            onCancel={() => setSelection(null)}
            onRestore={() => {
              const existing = textEditFor(edit.edits, selection.run.id);
              if (existing) edit.discardEdit(existing.id, "Original text restored.");
              setSelection(null);
            }}
          />
        ) : selection?.kind === "image" ? (
          <ImageControls
            label={`Image ${selection.number} selected`}
            edited={Boolean(targetEditFor(edit.edits, selection.box.id))}
            onReplace={() => openPicker({ kind: "replace", box: selection.box })}
            onRemove={() => {
              edit.removeImage(pageIndex, selection.box, coverColorFor(selection.box.rect));
              setSelection(null);
            }}
            onRestore={() => {
              const existing = targetEditFor(edit.edits, selection.box.id);
              if (existing) edit.discardEdit(existing.id, "Original image restored.");
              setSelection(null);
            }}
            onDone={() => setSelection(null)}
          />
        ) : selectedAdded && objects ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-body-sm font-medium">Added image</span>
            <span className="text-body-sm text-muted-foreground">Drag it, or use the arrow keys to move it.</span>
            <div className="ms-auto flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => edit.moveAddedImage(selectedAdded.id, scaleRect(selectedAdded.rect, 1 / 1.2), objects.geometry, "Image made smaller.")}
              >
                Smaller
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => edit.moveAddedImage(selectedAdded.id, scaleRect(selectedAdded.rect, 1.2), objects.geometry, "Image made larger.")}
              >
                Larger
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  edit.discardEdit(selectedAdded.id, "Added image removed.");
                  setSelection(null);
                }}
              >
                Remove
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setSelection(null)}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <PageHint state={state.status} objects={objects} textLocked={textLocked} />
        )}
      </div>

      <div className="grid place-items-center rounded-md bg-muted/40 p-2 md:p-4">
        <div
          ref={pageRef}
          className="relative w-full max-w-[640px] overflow-hidden bg-card shadow-md [container-type:inline-size]"
          style={viewport ? { aspectRatio: `${viewport.width} / ${viewport.height}` } : { aspectRatio: "3 / 4" }}
        >
          <PageImage thumbnails={thumbnails} file={file} pageIndex={pageIndex} size="large" className="absolute inset-0 size-full" />
          {objects && viewport ? (
            <div className="absolute inset-0" aria-label={`Page ${pageIndex + 1} contents`} role="group">
              {runs.map((run) => {
                const existing = textEditFor(pageEdits, run.id);
                const editing = selection?.kind === "text" && selection.run.id === run.id;
                return (
                  <span key={run.id}>
                    {existing && !editing ? (
                      <TextPreview
                        rect={run.rect}
                        viewport={viewport}
                        text={existing.text}
                        font={existing.font}
                        fontSize={existing.fontSize}
                        color={existing.color}
                        coverColor={existing.coverColor}
                      />
                    ) : null}
                    {editing ? (
                      <InlineTextField
                        run={run}
                        viewport={viewport}
                        draft={selection.draft}
                        onChange={(draft) => setSelection({ ...selection, draft })}
                        onApply={applyText}
                        onCancel={() => setSelection(null)}
                      />
                    ) : (
                      <Hotspot
                        rect={run.rect}
                        viewport={viewport}
                        label={`Edit text: “${snippet(existing?.text ?? run.text)}”`}
                        selected={false}
                        onSelect={() => selectRun(run)}
                      />
                    )}
                  </span>
                );
              })}
              {objects.images.map((box, index) => {
                const existing = targetEditFor(pageEdits, box.id);
                const asset = existing?.kind === "image-replace" ? edit.assets[existing.assetId] : undefined;
                return (
                  <span key={box.id}>
                    {existing ? (
                      <ImagePreview rect={box.rect} viewport={viewport} rotate={objects.geometry.rotate} coverColor={existing.coverColor} image={asset} />
                    ) : null}
                    <Hotspot
                      rect={box.rect}
                      viewport={viewport}
                      label={`Image ${index + 1} on page ${pageIndex + 1}${existing ? (asset ? " (replaced)" : " (removed)") : ""}`}
                      selected={selection?.kind === "image" && selection.box.id === box.id}
                      onSelect={() => setSelection({ kind: "image", box, number: index + 1 })}
                    />
                  </span>
                );
              })}
              {added.map((item, index) => {
                const asset = edit.assets[item.assetId];
                if (!asset) return null;
                return (
                  <AddedImage
                    key={item.id}
                    rect={item.rect}
                    viewport={viewport}
                    url={asset.url}
                    label={`Added image ${index + 1}. Use arrow keys to move, Delete to remove.`}
                    selected={selection?.kind === "added" && selection.id === item.id}
                    onSelect={() => setSelection({ kind: "added", id: item.id })}
                    onMove={(rect, message) => edit.moveAddedImage(item.id, rect, objects.geometry, message)}
                    onRemove={() => {
                      edit.discardEdit(item.id, "Added image removed.");
                      setSelection(null);
                    }}
                  />
                );
              })}
              {addedTexts.map((item, index) =>
                selection?.kind === "text-draft" && selection.id === item.id ? null : (
                  <AddedText
                    key={item.id}
                    viewport={viewport}
                    text={item}
                    label={`Added text ${index + 1}: “${snippet(item.text)}”. Enter to edit, arrow keys to move, Delete to remove.`}
                    selected={selection?.kind === "added-text" && selection.id === item.id}
                    onSelect={() => setSelection({ kind: "added-text", id: item.id })}
                    onEdit={() => startDraft(item, item.id)}
                    onMove={(origin, message) => edit.updateAddedText(item.id, { origin }, objects.geometry, message ?? "Text moved.")}
                    onRemove={() => {
                      edit.discardEdit(item.id, "Added text removed.");
                      setSelection(null);
                    }}
                  />
                ),
              )}
              {selection?.kind === "text-draft" ? (
                <div
                  onBlur={(event) => {
                    // Keep the draft open while its style controls are used; apply it when focus goes anywhere else.
                    const next = event.relatedTarget;
                    if (next instanceof Node && panelRef.current?.contains(next)) return;
                    applyDraft();
                  }}
                >
                  <AddedTextField
                    viewport={viewport}
                    draft={selection.draft}
                    onChange={(draft) => setSelection({ ...selection, draft })}
                    onApply={applyDraft}
                    onCancel={cancelDraft}
                  />
                </div>
              ) : null}
              {placing ? (
                <button
                  type="button"
                  aria-label={`Place text on page ${pageIndex + 1}`}
                  className="absolute inset-0 z-20 cursor-crosshair outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                  onClick={placeText}
                />
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

type ImageControlsProps = {
  label: string;
  edited: boolean;
  onReplace: () => void;
  onRemove: () => void;
  onRestore: () => void;
  onDone: () => void;
};

function ImageControls({ label, edited, onReplace, onRemove, onRestore, onDone }: ImageControlsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-body-sm font-medium">{label}</span>
      <div className="ms-auto flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={onReplace}>
          Replace image
        </Button>
        <Button variant="outline" size="sm" onClick={onRemove}>
          Remove image
        </Button>
        {edited ? (
          <Button variant="ghost" size="sm" onClick={onRestore}>
            Restore original
          </Button>
        ) : null}
        <Button variant="ghost" size="sm" onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}

type PageHintProps = { state: "loading" | "error" | "ready"; objects: PageObjects | null; textLocked: boolean };

function PageHint({ state, objects, textLocked }: PageHintProps) {
  if (state === "loading") {
    return (
      <span className="inline-flex items-center gap-1.5 text-body-sm text-muted-foreground">
        <Loader className="size-4 animate-spin" aria-hidden="true" strokeWidth={1.75} />
        Finding text and images…
      </span>
    );
  }
  if (state === "error") {
    return <span className="text-body-sm text-destructive">We couldn’t read this page’s text and images. Try another page or file.</span>;
  }
  if (objects && objects.runs.length === 0 && objects.images.length === 0) {
    return (
      <span className="text-body-sm text-muted-foreground">
        No editable text or images on this page — it may be a scan. You can still add text or an image.
      </span>
    );
  }
  if (textLocked) {
    return (
      <span className="text-body-sm text-muted-foreground">
        Text on rotated pages can’t be edited or added yet. You can still replace, remove or add images.
      </span>
    );
  }
  return <span className="text-body-sm text-muted-foreground">Select a line of text or an image on the page to change it, or use Add text to type anywhere.</span>;
}
