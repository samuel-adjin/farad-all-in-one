"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PLANS } from "@/config/plans";
import { checkPdfFile, type RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { hasMetadata, MetadataError, readMetadata, stripMetadata, type MetadataReport } from "../utils/strip-metadata";

type Inspection =
  | { status: "checking" | "encrypted" | "unreadable" }
  /** ready: has something to remove. clean: nothing found. */
  | { status: "ready" | "clean"; report: MetadataReport };

export type MetadataFile = { id: string; file: File } & Inspection;

export type MetadataResult = { url: string; fileName: string; pageCount: number; size: number; removed: string[] };

type Phase = "editing" | "processing" | "success";

const FREE_LIMIT = PLANS.free.maxFileBytes;

let idCounter = 0;

export function cleanFileName(name: string) {
  const base = name.replace(/\.pdf$/i, "") || "document";
  return `${base}-clean.pdf`;
}

async function inspect(file: File): Promise<Inspection> {
  try {
    const report = await readMetadata(await file.arrayBuffer());
    return { status: hasMetadata(report) ? "ready" : "clean", report };
  } catch (error) {
    return { status: error instanceof MetadataError && error.code === "encrypted" ? "encrypted" : "unreadable" };
  }
}

export function useRemoveMetadata() {
  const [source, setSource] = useState<MetadataFile | null>(null);
  const [rejected, setRejected] = useState<{ name: string; size: number; reason: RejectReason } | null>(null);
  const [phase, setPhase] = useState<Phase>("editing");
  const [result, setResult] = useState<MetadataResult | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const urlRef = useRef<string | null>(null);
  // The file currently loaded, so a stale inspection never overwrites a newer file.
  const sourceIdRef = useRef<string | null>(null);

  const releaseResult = useCallback(() => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setResult(null);
  }, []);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const setFile = useCallback(async (incoming: Iterable<File>) => {
    const [file] = Array.from(incoming);
    if (!file) return;
    setSaveFailed(false);
    const check = await checkPdfFile(file, FREE_LIMIT);
    if (!check.ok) {
      setRejected({ name: file.name, size: file.size, reason: check.reason });
      setAnnouncement(`${file.name} not added.`);
      return;
    }
    const id = `m${++idCounter}`;
    sourceIdRef.current = id;
    setRejected(null);
    setSource({ id, file, status: "checking" });
    setAnnouncement(`${file.name} added.`);

    const inspected = await inspect(file);
    if (sourceIdRef.current !== id) return;
    setSource((current) => (current?.id === id ? { id, file, ...inspected } : current));
    if (inspected.status === "clean") setAnnouncement(`${file.name} has no metadata to remove.`);
  }, []);

  const removeFile = useCallback(() => {
    sourceIdRef.current = null;
    setSource(null);
    setSaveFailed(false);
    setAnnouncement("File removed.");
  }, []);

  const canSave = phase === "editing" && source?.status === "ready";

  const save = useCallback(async () => {
    if (!canSave || !source) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing");
    setSaveFailed(false);

    try {
      const stripped = await stripMetadata(await source.file.arrayBuffer(), { signal: controller.signal });
      releaseResult();
      const blob = new Blob([stripped.bytes.slice().buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setResult({ url, fileName: cleanFileName(source.file.name), pageCount: stripped.pageCount, size: blob.size, removed: stripped.removed });
      setPhase("success");
      setAnnouncement("Your clean PDF is ready.");
    } catch (error) {
      setPhase("editing");
      if (error instanceof MetadataError && error.code === "aborted") {
        setAnnouncement("Removing metadata cancelled.");
        return;
      }
      setSaveFailed(true);
      setAnnouncement("We couldn’t remove the metadata.");
    } finally {
      abortRef.current = null;
    }
  }, [canSave, source, releaseResult]);

  const cancel = useCallback(() => abortRef.current?.abort(), []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    releaseResult();
    sourceIdRef.current = null;
    setSource(null);
    setRejected(null);
    setSaveFailed(false);
    setPhase("editing");
    setAnnouncement("Cleared. Choose a new PDF.");
  }, [releaseResult]);

  return {
    source,
    rejected,
    phase,
    result,
    saveFailed,
    canSave,
    announcement,
    freeLimitBytes: FREE_LIMIT,
    setFile,
    removeFile,
    save,
    cancel,
    reset,
  };
}

export type RemoveMetadataController = ReturnType<typeof useRemoveMetadata>;
