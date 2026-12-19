"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PLANS } from "@/config/plans";
import { checkImageFile } from "@/features/pdf-tools/edit/utils/validate-image";
import { clampToPage, type PageGeometry, type Rect } from "@/features/pdf-tools/shared/utils/coords";
import { unsupportedChars } from "@/features/pdf-tools/shared/utils/font-match";
import { inspectPdf } from "@/features/pdf-tools/shared/utils/pdf-document";
import { checkPdfFile, type RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { applySignatures, SignError, type SignatureImage, type SignProgress } from "../utils/apply-signatures";
import {
  commit,
  describePlacement,
  EMPTY_HISTORY,
  initialSignatureRect,
  initialTextRect,
  redo as redoHistory,
  removePlacement,
  resizeRect,
  signedFileName,
  undo as undoHistory,
  updateRect,
  type History,
  type Placement,
} from "../utils/placements";
import type { RenderedSignature } from "../utils/signature-image";

export type SignFile = {
  id: string;
  file: File;
  status: "checking" | "ready" | "encrypted" | "unreadable";
  pageCount?: number;
};

export type SignatureAsset = SignatureImage & { id: string; url: string; width: number; height: number };
export type SignResult = { url: string; fileName: string; pageCount: number; size: number };

type Phase = "signing" | "processing" | "success";
type SaveError = "failed" | "unsupported-image" | "unsupported-text";

const FREE_LIMIT = PLANS.free.maxFileBytes;

const IMAGE_ERRORS = {
  "too-large": "is over the 10 MB image limit.",
  "not-image": "isn’t a PNG or JPG image.",
  unreadable: "couldn’t be read. Try another copy.",
} as const;

let idCounter = 0;
const nextId = (prefix: string) => `${prefix}${++idCounter}`;

export function useSignPdf() {
  const [source, setSource] = useState<SignFile | null>(null);
  const [rejected, setRejected] = useState<{ name: string; size: number; reason: RejectReason } | null>(null);
  const [history, setHistory] = useState<History>(EMPTY_HISTORY);
  const [assets, setAssets] = useState<Readonly<Record<string, SignatureAsset>>>({});
  const [signatureId, setSignatureId] = useState<string | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("signing");
  const [progress, setProgress] = useState<SignProgress | null>(null);
  const [result, setResult] = useState<SignResult | null>(null);
  const [saveError, setSaveError] = useState<SaveError | null>(null);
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
    setSignatureId(null);
  }, []);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      for (const asset of Object.values(assetsRef.current)) URL.revokeObjectURL(asset.url);
    },
    [],
  );

  // The signature itself is kept when the PDF changes, so it can be reused on the next file.
  const clearPlacements = useCallback(() => {
    setHistory(EMPTY_HISTORY);
    setPageIndex(0);
    setSaveError(null);
  }, []);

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
      const id = nextId("s");
      sourceIdRef.current = id;
      clearPlacements();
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
    [clearPlacements],
  );

  const removeFile = useCallback(() => {
    sourceIdRef.current = null;
    setSource(null);
    clearPlacements();
    setAnnouncement("File removed.");
  }, [clearPlacements]);

  const placements = history.present;
  const pageCount = source?.status === "ready" ? (source.pageCount ?? 0) : 0;
  const signature = signatureId ? (assets[signatureId] ?? null) : null;
  const canSave = phase === "signing" && placements.length > 0;

  const apply = useCallback((update: (placements: Placement[]) => Placement[], message: string) => {
    setHistory((current) => commit(current, update(current.present)));
    setSaveError(null);
    setAnnouncement(message);
  }, []);

  const keepAsset = useCallback((asset: SignatureAsset) => {
    // Mirror into the ref right away so a quick unmount still revokes the URL.
    assetsRef.current = { ...assetsRef.current, [asset.id]: asset };
    setAssets(assetsRef.current);
    setSignatureId(asset.id);
  }, []);

  /** Keeps a drawn or typed signature as the one to place. */
  const adoptRenderedSignature = useCallback(
    (rendered: RenderedSignature) => {
      keepAsset({ id: nextId("a"), file: rendered.blob, format: "png", width: rendered.width, height: rendered.height, url: URL.createObjectURL(rendered.blob) });
      setAnnouncement("Signature ready. Place it on the page.");
    },
    [keepAsset],
  );

  /** Validates an uploaded signature image; returns an error message when it can't be used. */
  const adoptUploadedSignature = useCallback(
    async (file: File): Promise<string | null> => {
      const check = await checkImageFile(file);
      if (!check.ok) {
        const message = `${file.name} ${IMAGE_ERRORS[check.reason]}`;
        setAnnouncement(message);
        return message;
      }
      keepAsset({ id: nextId("a"), file, ...check.info, url: URL.createObjectURL(file) });
      setAnnouncement("Signature ready. Place it on the page.");
      return null;
    },
    [keepAsset],
  );

  const goToPage = useCallback(
    (index: number) => {
      const next = Math.min(Math.max(index, 0), Math.max(pageCount - 1, 0));
      setPageIndex(next);
      setAnnouncement(`Page ${next + 1} of ${pageCount}.`);
    },
    [pageCount],
  );

  /** Places the current signature in the middle of the page. Returns the new placement's id. */
  const placeSignature = useCallback(
    (geometry: PageGeometry): string | null => {
      if (!signature) return null;
      const id = nextId("p");
      const rect = initialSignatureRect(geometry, signature.width, signature.height);
      apply(
        (current) => [...current, { kind: "signature", id, pageIndex, assetId: signature.id, rect }],
        `Signature added to page ${pageIndex + 1}. Move it with the arrow keys.`,
      );
      return id;
    },
    [apply, signature, pageIndex],
  );

  /** Places a line of text, such as the date. Returns an error message when the text can't be used. */
  const placeText = useCallback(
    (text: string, geometry: PageGeometry): { id: string } | { error: string } => {
      const trimmed = text.trim();
      if (!trimmed) return { error: "Type the text to add." };
      const bad = unsupportedChars(trimmed);
      if (bad.length) return { error: `These characters can’t be added: ${bad.join(" ")}` };
      const id = nextId("p");
      const rect = initialTextRect(geometry, trimmed);
      apply((current) => [...current, { kind: "text", id, pageIndex, text: trimmed, rect }], `“${trimmed}” added to page ${pageIndex + 1}.`);
      return { id };
    },
    [apply, pageIndex],
  );

  const move = useCallback(
    (id: string, rect: Rect, geometry: PageGeometry, message = "Moved.") => {
      apply((current) => updateRect(current, id, clampToPage(rect, geometry)), message);
    },
    [apply],
  );

  const resize = useCallback(
    (placement: Placement, factor: number, geometry: PageGeometry) => {
      apply(
        (current) => updateRect(current, placement.id, resizeRect(placement.rect, factor, geometry)),
        `${describePlacement(placement)} made ${factor > 1 ? "larger" : "smaller"}.`,
      );
    },
    [apply],
  );

  const remove = useCallback(
    (placement: Placement) => apply((current) => removePlacement(current, placement.id), `${describePlacement(placement)} removed.`),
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

  const save = useCallback(async () => {
    if (!canSave || !source) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing");
    setSaveError(null);
    setProgress({ done: 0, total: placements.length });

    try {
      const bytes = await applySignatures(await source.file.arrayBuffer(), placements, new Map(Object.entries(assets)), {
        signal: controller.signal,
        onProgress: setProgress,
      });
      releaseResult();
      const blob = new Blob([bytes.slice().buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setResult({ url, fileName: signedFileName(source.file.name), pageCount, size: blob.size });
      setPhase("success");
      setAnnouncement("Your signed PDF is ready.");
    } catch (error) {
      setPhase("signing");
      if (error instanceof SignError && error.code === "aborted") {
        setAnnouncement("Saving cancelled.");
      } else {
        const code: SaveError =
          error instanceof SignError && (error.code === "unsupported-image" || error.code === "unsupported-text") ? error.code : "failed";
        setSaveError(code);
        setAnnouncement("We couldn’t save your signed PDF.");
      }
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  }, [canSave, source, placements, assets, pageCount, releaseResult]);

  const cancel = useCallback(() => abortRef.current?.abort(), []);

  const backToSigning = useCallback(() => {
    releaseResult();
    setPhase("signing");
  }, [releaseResult]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    releaseResult();
    sourceIdRef.current = null;
    setSource(null);
    setRejected(null);
    clearPlacements();
    releaseAssets();
    setPhase("signing");
    setAnnouncement("Cleared. Choose a new PDF to sign.");
  }, [releaseResult, clearPlacements, releaseAssets]);

  return {
    source,
    rejected,
    placements,
    assets,
    signature,
    pageIndex,
    pageCount,
    phase,
    progress,
    result,
    saveError,
    canSave,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    announcement,
    freeLimitBytes: FREE_LIMIT,
    setFile,
    removeFile,
    goToPage,
    adoptRenderedSignature,
    adoptUploadedSignature,
    placeSignature,
    placeText,
    move,
    resize,
    remove,
    undo,
    redo,
    save,
    cancel,
    backToSigning,
    reset,
  };
}

export type SignController = ReturnType<typeof useSignPdf>;
