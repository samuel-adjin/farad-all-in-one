"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PLANS } from "@/config/plans";
import { inspectPdf } from "@/features/pdf-tools/shared/utils/pdf-document";
import { checkPdfFile, type RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { applyEdits, EditError, type EditProgress, type ImageSource } from "../utils/apply-edits";
import { DEFAULT_TEXT_COLOR } from "../utils/color";
import { clampPoint, clampToPage, isSideways, type PageGeometry, type Rect } from "@/features/pdf-tools/shared/utils/coords";
import {
  commit,
  EMPTY_HISTORY,
  putTargetEdit,
  putTextEdit,
  redo as redoHistory,
  removeEdit,
  textEditFor,
  undo as undoHistory,
  updateAddedRect,
  updateTextAdd,
  type Edit,
  type History,
  type TextAddChange,
  type TextAddEdit,
} from "../utils/edits";
import type { ImageBox, TextRun } from "@/features/pdf-tools/shared/utils/page-objects";
import { checkImageFile } from "../utils/validate-image";

export type EditFile = {
  id: string;
  file: File;
  status: "checking" | "ready" | "encrypted" | "unreadable";
  pageCount?: number;
};

export type ImageAsset = ImageSource & { id: string; url: string };
export type EditResult = { url: string; fileName: string; pageCount: number; size: number };
export type TextChange = { text: string; fontSize: number; color: string; coverColor: string };

export type EditorTool = "select" | "add-text";
export type NewText = Pick<TextAddEdit, "text" | "origin" | "fontSize" | "font" | "color">;
export type EditOptions = { initialTool?: EditorTool };

type Phase = "editing" | "processing" | "success";
type SaveError = "failed" | "unsupported-image" | "unsupported-text";

const FREE_LIMIT = PLANS.free.maxFileBytes;
/** New images start at most this share of the page's width or height. */
const NEW_IMAGE_SHARE = 0.4;

let idCounter = 0;
const nextId = (prefix: string) => `${prefix}${++idCounter}`;

export function editedFileName(name: string) {
  const base = name.replace(/\.pdf$/i, "") || "document";
  return `${base}-edited.pdf`;
}

/** A centred rect for a new image that keeps its aspect ratio. */
export function initialImageRect(geometry: PageGeometry, width: number, height: number): Rect {
  const [x0, y0, x1, y1] = geometry.view;
  const pageWidth = x1 - x0;
  const pageHeight = y1 - y0;
  // On a sideways page the image's on-screen width lies along user-space y.
  const [w0, h0] = isSideways(geometry.rotate) ? [height, width] : [width, height];
  const scale = Math.min((pageWidth * NEW_IMAGE_SHARE) / w0, (pageHeight * NEW_IMAGE_SHARE) / h0);
  const w = w0 * scale;
  const h = h0 * scale;
  return { x: x0 + (pageWidth - w) / 2, y: y0 + (pageHeight - h) / 2, width: w, height: h };
}

const IMAGE_ERRORS = {
  "too-large": "is over the 10 MB image limit.",
  "not-image": "isn’t a PNG or JPG image.",
  unreadable: "couldn’t be read. Try another copy.",
} as const;

const quote = (text: string) => {
  const line = text.split("\n")[0] ?? "";
  return line.length > 40 ? `${line.slice(0, 40)}…` : line;
};

export function useEditPdf({ initialTool = "select" }: EditOptions = {}) {
  const [source, setSource] = useState<EditFile | null>(null);
  const [rejected, setRejected] = useState<{ name: string; size: number; reason: RejectReason } | null>(null);
  const [history, setHistory] = useState<History>(EMPTY_HISTORY);
  const [assets, setAssets] = useState<Readonly<Record<string, ImageAsset>>>({});
  const [pageIndex, setPageIndex] = useState(0);
  const [tool, setTool] = useState<EditorTool>(initialTool);
  const [phase, setPhase] = useState<Phase>("editing");
  const [progress, setProgress] = useState<EditProgress | null>(null);
  const [result, setResult] = useState<EditResult | null>(null);
  const [saveError, setSaveError] = useState<SaveError | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const urlRef = useRef<string | null>(null);
  const assetsRef = useRef(assets);
  const sourceIdRef = useRef<string | null>(null);

  useEffect(() => {
    assetsRef.current = assets;
  }, [assets]);

  const releaseResult = useCallback(() => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setResult(null);
  }, []);

  const releaseAssets = useCallback(() => {
    for (const asset of Object.values(assetsRef.current)) URL.revokeObjectURL(asset.url);
    assetsRef.current = {};
    setAssets({});
  }, []);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      for (const asset of Object.values(assetsRef.current)) URL.revokeObjectURL(asset.url);
    },
    [],
  );

  const clearEditing = useCallback(() => {
    setHistory(EMPTY_HISTORY);
    releaseAssets();
    setPageIndex(0);
    setTool(initialTool);
    setSaveError(null);
    setImageError(null);
  }, [releaseAssets, initialTool]);

  const setFile = useCallback(
    async (incoming: Iterable<File>) => {
      const [file] = Array.from(incoming);
      if (!file) return;
      const check = await checkPdfFile(file, FREE_LIMIT);
      if (!check.ok) {
        setRejected({ name: file.name, size: file.size, reason: check.reason });
        setAnnouncement(`${file.name} not added.`);
        return;
      }
      const id = nextId("e");
      sourceIdRef.current = id;
      clearEditing();
      setRejected(null);
      setSource({ id, file, status: "checking" });
      setAnnouncement(`${file.name} added.`);

      const inspection = await inspectPdf(await file.arrayBuffer());
      if (sourceIdRef.current !== id) return;
      setSource((current) =>
        current?.id !== id
          ? current
          : inspection.status === "ready"
            ? { ...current, status: "ready", pageCount: inspection.pageCount }
            : { ...current, status: inspection.status },
      );
    },
    [clearEditing],
  );

  const removeFile = useCallback(() => {
    sourceIdRef.current = null;
    setSource(null);
    clearEditing();
    setAnnouncement("File removed.");
  }, [clearEditing]);

  const edits = history.present;
  const pageCount = source?.status === "ready" ? (source.pageCount ?? 0) : 0;
  const canSave = phase === "editing" && edits.length > 0;

  const apply = useCallback((update: (edits: Edit[]) => Edit[], message: string) => {
    setHistory((current) => commit(current, update(current.present)));
    setSaveError(null);
    setAnnouncement(message);
  }, []);

  const goToPage = useCallback(
    (index: number) => {
      const next = Math.min(Math.max(index, 0), Math.max(pageCount - 1, 0));
      setPageIndex(next);
      setAnnouncement(`Page ${next + 1} of ${pageCount}.`);
    },
    [pageCount],
  );

  const changeText = useCallback(
    (pageIndex: number, run: TextRun, change: TextChange) => {
      const unchanged = change.text === run.text && change.fontSize === run.fontSize && change.color === DEFAULT_TEXT_COLOR;
      if (unchanged) {
        const existing = textEditFor(edits, run.id);
        if (existing) apply((current) => removeEdit(current, existing.id), "Original text restored.");
        return;
      }
      apply(
        (current) =>
          putTextEdit(current, {
            kind: "text",
            id: textEditFor(current, run.id)?.id ?? nextId("t"),
            pageIndex,
            runId: run.id,
            original: run.text,
            text: change.text,
            baseline: run.baseline,
            fontSize: change.fontSize,
            font: run.font,
            color: change.color,
            cover: run.rect,
            coverColor: change.coverColor,
          }),
        change.text ? `Text changed to “${change.text}”.` : "Text deleted.",
      );
    },
    [apply, edits],
  );

  /** Validates an image and keeps it for the session; returns null and explains when it can't be used. */
  const loadImage = useCallback(async (file: File): Promise<ImageAsset | null> => {
    const check = await checkImageFile(file);
    if (!check.ok) {
      const message = `${file.name} ${IMAGE_ERRORS[check.reason]}`;
      setImageError(message);
      setAnnouncement(message);
      return null;
    }
    setImageError(null);
    const asset: ImageAsset = { id: nextId("a"), file, ...check.info, url: URL.createObjectURL(file) };
    // Mirror into the ref right away so a quick unmount still revokes the URL.
    assetsRef.current = { ...assetsRef.current, [asset.id]: asset };
    setAssets(assetsRef.current);
    return asset;
  }, []);

  const addImage = useCallback(
    async (file: File, pageIndex: number, geometry: PageGeometry): Promise<string | null> => {
      const asset = await loadImage(file);
      if (!asset) return null;
      const id = nextId("i");
      const rect = initialImageRect(geometry, asset.width, asset.height);
      apply((current) => [...current, { kind: "image-add", id, pageIndex, assetId: asset.id, rect }], `${file.name} added to page ${pageIndex + 1}.`);
      return id;
    },
    [apply, loadImage],
  );

  const moveAddedImage = useCallback(
    (id: string, rect: Rect, geometry: PageGeometry, message = "Image moved.") => {
      apply((current) => updateAddedRect(current, id, clampToPage(rect, geometry)), message);
    },
    [apply],
  );

  const replaceImage = useCallback(
    async (file: File, pageIndex: number, target: ImageBox, coverColor: string) => {
      const asset = await loadImage(file);
      if (!asset) return;
      apply(
        (current) =>
          putTargetEdit(current, {
            kind: "image-replace",
            id: nextId("r"),
            pageIndex,
            targetId: target.id,
            assetId: asset.id,
            rect: target.rect,
            coverColor,
          }),
        `Image replaced with ${file.name}.`,
      );
    },
    [apply, loadImage],
  );

  const removeImage = useCallback(
    (pageIndex: number, target: ImageBox, coverColor: string) => {
      apply(
        (current) =>
          putTargetEdit(current, { kind: "image-remove", id: nextId("x"), pageIndex, targetId: target.id, rect: target.rect, coverColor }),
        "Image covered.",
      );
    },
    [apply],
  );

  /** Adds typed text; blank text is ignored. Returns the new edit's id. */
  const addText = useCallback(
    (pageIndex: number, text: NewText, geometry: PageGeometry): string | null => {
      if (!text.text.trim()) return null;
      const id = nextId("n");
      apply(
        (current) => [...current, { kind: "text-add", id, pageIndex, ...text, origin: clampPoint(text.origin, geometry) }],
        `Text “${quote(text.text)}” added to page ${pageIndex + 1}.`,
      );
      return id;
    },
    [apply],
  );

  /** Changes added text. Clearing all of its text removes it. */
  const updateAddedText = useCallback(
    (id: string, change: TextAddChange, geometry: PageGeometry, message: string) => {
      if (change.text !== undefined && !change.text.trim()) {
        apply((current) => removeEdit(current, id), "Added text removed.");
        return;
      }
      const clamped = change.origin ? { ...change, origin: clampPoint(change.origin, geometry) } : change;
      apply((current) => updateTextAdd(current, id, clamped), message);
    },
    [apply],
  );

  const discardEdit = useCallback(
    (id: string, message: string) => apply((current) => removeEdit(current, id), message),
    [apply],
  );

  const undo = useCallback(() => {
    setHistory(undoHistory);
    setAnnouncement("Undone.");
  }, []);

  const redo = useCallback(() => {
    setHistory(redoHistory);
    setAnnouncement("Redone.");
  }, []);

  const resetEdits = useCallback(() => {
    apply(() => [], "All changes cleared.");
  }, [apply]);

  const save = useCallback(async () => {
    if (!canSave || !source) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing");
    setSaveError(null);
    setProgress({ done: 0, total: edits.length });

    try {
      const bytes = await applyEdits(await source.file.arrayBuffer(), edits, new Map(Object.entries(assets)), {
        signal: controller.signal,
        onProgress: setProgress,
      });
      releaseResult();
      const blob = new Blob([bytes.slice().buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setResult({ url, fileName: editedFileName(source.file.name), pageCount, size: blob.size });
      setPhase("success");
      setAnnouncement("Your edited PDF is ready.");
    } catch (error) {
      setPhase("editing");
      if (error instanceof EditError && error.code === "aborted") {
        setAnnouncement("Saving cancelled.");
      } else {
        const code: SaveError =
          error instanceof EditError && (error.code === "unsupported-image" || error.code === "unsupported-text")
            ? error.code
            : "failed";
        setSaveError(code);
        setAnnouncement("We couldn’t save your edits.");
      }
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  }, [canSave, source, edits, assets, pageCount, releaseResult]);

  const cancel = useCallback(() => abortRef.current?.abort(), []);

  const backToEditing = useCallback(() => {
    releaseResult();
    setPhase("editing");
  }, [releaseResult]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    releaseResult();
    sourceIdRef.current = null;
    setSource(null);
    setRejected(null);
    clearEditing();
    setPhase("editing");
    setAnnouncement("Cleared. Choose a new PDF to edit.");
  }, [releaseResult, clearEditing]);

  return {
    source,
    rejected,
    edits,
    assets,
    pageIndex,
    pageCount,
    tool,
    phase,
    progress,
    result,
    saveError,
    imageError,
    canSave,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    announcement,
    freeLimitBytes: FREE_LIMIT,
    setFile,
    removeFile,
    goToPage,
    setTool,
    changeText,
    addText,
    updateAddedText,
    addImage,
    moveAddedImage,
    replaceImage,
    removeImage,
    discardEdit,
    undo,
    redo,
    resetEdits,
    save,
    cancel,
    backToEditing,
    reset,
  };
}

export type EditController = ReturnType<typeof useEditPdf>;
