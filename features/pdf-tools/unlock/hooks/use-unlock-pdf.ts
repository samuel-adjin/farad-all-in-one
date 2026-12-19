"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PLANS } from "@/config/plans";
import { checkPdfFile, type RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { opensWithoutPassword, UnlockError, unlockPdf } from "../utils/unlock-pdf";

export type UnlockFile = {
  id: string;
  file: File;
  /**
   * locked: asks for a password to open. restricted: opens freely but limits
   * printing, copying or editing.
   */
  status: "checking" | "locked" | "restricted" | "not-encrypted" | "unreadable" | "unsupported";
};

export type UnlockResult = { url: string; fileName: string; pageCount: number; size: number; hadOpenPassword: boolean };

export type UnlockSaveError = "wrong-password" | "failed";

type Phase = "editing" | "processing" | "success";

const FREE_LIMIT = PLANS.free.maxFileBytes;

let idCounter = 0;

export function unlockedFileName(name: string) {
  const base = name.replace(/\.pdf$/i, "") || "document";
  return `${base}-unlocked.pdf`;
}

async function inspect(file: File): Promise<UnlockFile["status"]> {
  try {
    return (await opensWithoutPassword(await file.arrayBuffer())) ? "restricted" : "locked";
  } catch (error) {
    if (error instanceof UnlockError && (error.code === "not-encrypted" || error.code === "unsupported")) return error.code;
    return "unreadable";
  }
}

export function useUnlockPdf() {
  const [source, setSource] = useState<UnlockFile | null>(null);
  const [rejected, setRejected] = useState<{ name: string; size: number; reason: RejectReason } | null>(null);
  const [password, setPasswordState] = useState("");
  const [phase, setPhase] = useState<Phase>("editing");
  const [result, setResult] = useState<UnlockResult | null>(null);
  const [saveError, setSaveError] = useState<UnlockSaveError | null>(null);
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
    setSaveError(null);
    const check = await checkPdfFile(file, FREE_LIMIT);
    if (!check.ok) {
      setRejected({ name: file.name, size: file.size, reason: check.reason });
      setAnnouncement(`${file.name} not added.`);
      return;
    }
    const id = `u${++idCounter}`;
    sourceIdRef.current = id;
    setRejected(null);
    setPasswordState("");
    setSource({ id, file, status: "checking" });
    setAnnouncement(`${file.name} added.`);

    const status = await inspect(file);
    if (sourceIdRef.current !== id) return;
    setSource((current) => (current?.id === id ? { ...current, status } : current));
  }, []);

  const removeFile = useCallback(() => {
    sourceIdRef.current = null;
    setSource(null);
    setPasswordState("");
    setSaveError(null);
    setAnnouncement("File removed.");
  }, []);

  const setPassword = useCallback((value: string) => {
    setPasswordState(value);
    setSaveError(null);
  }, []);

  const status = source?.status;
  const canSave = phase === "editing" && (status === "restricted" || (status === "locked" && password !== ""));

  /** Resolves to the error, if any, so the caller can move focus. */
  const save = useCallback(async (): Promise<UnlockSaveError | null> => {
    if (!canSave || !source) return null;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing");
    setSaveError(null);

    try {
      const unlocked = await unlockPdf(await source.file.arrayBuffer(), password, { signal: controller.signal });
      releaseResult();
      const blob = new Blob([unlocked.bytes.slice().buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setResult({
        url,
        fileName: unlockedFileName(source.file.name),
        pageCount: unlocked.pageCount,
        size: blob.size,
        hadOpenPassword: unlocked.hadOpenPassword,
      });
      // The password isn't needed once the file is made; don't keep it in memory.
      setPasswordState("");
      setPhase("success");
      setAnnouncement("Your unlocked PDF is ready.");
      return null;
    } catch (error) {
      setPhase("editing");
      if (error instanceof UnlockError && error.code === "aborted") {
        setAnnouncement("Unlocking cancelled.");
        return null;
      }
      const code: UnlockSaveError = error instanceof UnlockError && error.code === "wrong-password" ? "wrong-password" : "failed";
      setSaveError(code);
      setAnnouncement(code === "wrong-password" ? "That password is incorrect." : "We couldn’t unlock this file.");
      return code;
    } finally {
      abortRef.current = null;
    }
  }, [canSave, source, password, releaseResult]);

  const cancel = useCallback(() => abortRef.current?.abort(), []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    releaseResult();
    sourceIdRef.current = null;
    setSource(null);
    setRejected(null);
    setSaveError(null);
    setPasswordState("");
    setPhase("editing");
    setAnnouncement("Cleared. Choose a new PDF to unlock.");
  }, [releaseResult]);

  return {
    source,
    rejected,
    password,
    phase,
    result,
    saveError,
    canSave,
    announcement,
    freeLimitBytes: FREE_LIMIT,
    setFile,
    removeFile,
    setPassword,
    save,
    cancel,
    reset,
  };
}

export type UnlockController = ReturnType<typeof useUnlockPdf>;
