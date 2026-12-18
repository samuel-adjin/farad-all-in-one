"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PLANS } from "@/config/plans";
import { MergeError, inspectPdf, mergePdfs, type MergeProgress } from "../utils/merge-pdfs";
import { checkPdfFile, type RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { MAX_MERGE_FILES } from "../utils/limits";
import { toPdfFileName } from "@/features/pdf-tools/shared/utils/format";
import {
  fileTag,
  isCustomized,
  isInterleaved,
  movePage as movePageIn,
  nextTagIndex,
  pagesForFile,
  regroupByFiles,
  resetPages as resetPagesIn,
  togglePage as togglePageIn,
  type PageRef,
} from "../utils/page-order";

export type MergeFileStatus = "checking" | "ready" | "encrypted" | "unreadable";

export type MergeFile = {
  id: string;
  file: File;
  /** Short label (A, B, …) that ties a file to its pages. */
  tag: string;
  status: MergeFileStatus;
  pageCount?: number;
};

export type RejectedFile = {
  id: string;
  name: string;
  size: number;
  reason: RejectReason;
};

export type MergeResult = {
  url: string;
  fileName: string;
  pageCount: number;
  fileCount: number;
  size: number;
};

type Phase = "editing" | "processing" | "success";

const FREE_LIMIT = PLANS.free.maxFileBytes;

let idCounter = 0;
const nextId = () => `f${++idCounter}`;

function defaultOutputName(files: readonly MergeFile[]): string {
  const first = files[0]?.file.name.replace(/\.pdf$/i, "");
  return first ? `${first}-merged.pdf` : "merged.pdf";
}

export function useMergePdf() {
  const [files, setFiles] = useState<MergeFile[]>([]);
  const [pages, setPages] = useState<PageRef[]>([]);
  const [rejected, setRejected] = useState<RejectedFile[]>([]);
  const [phase, setPhase] = useState<Phase>("editing");
  const [progress, setProgress] = useState<MergeProgress | null>(null);
  const [result, setResult] = useState<MergeResult | null>(null);
  const [mergeFailed, setMergeFailed] = useState(false);
  const [customName, setCustomName] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const urlRef = useRef<string | null>(null);
  // Tag indexes in use, kept outside state so rapid consecutive adds never reuse a tag.
  const tagsRef = useRef(new Map<string, number>());

  const releaseResult = useCallback(() => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setResult(null);
  }, []);

  // Cancel work and free the download URL when the tool unmounts.
  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const addFiles = useCallback(
    async (incoming: Iterable<File>) => {
      const list = Array.from(incoming);
      if (list.length === 0) return;
      setMergeFailed(false);

      const accepted: MergeFile[] = [];
      const newlyRejected: RejectedFile[] = [];
      let room = MAX_MERGE_FILES - files.length;

      for (const file of list) {
        const check = room > 0 ? await checkPdfFile(file, FREE_LIMIT) : ({ ok: false, reason: "too-many" } as const);
        if (check.ok) {
          const id = nextId();
          const tagIndex = nextTagIndex(tagsRef.current.values());
          tagsRef.current.set(id, tagIndex);
          accepted.push({ id, file, tag: fileTag(tagIndex), status: "checking" });
          room -= 1;
        } else {
          newlyRejected.push({ id: nextId(), name: file.name, size: file.size, reason: check.reason });
        }
      }

      setFiles((current) => [...current, ...accepted]);
      setRejected((current) => [...current, ...newlyRejected]);
      setAnnouncement(
        [
          accepted.length ? `${accepted.length} added.` : "",
          newlyRejected.length ? `${newlyRejected.length} not added.` : "",
        ]
          .filter(Boolean)
          .join(" "),
      );

      for (const entry of accepted) {
        const inspection = await inspectPdf(await entry.file.arrayBuffer());
        // Skip files removed while they were being read.
        if (!tagsRef.current.has(entry.id)) continue;
        setFiles((current) =>
          current.map((f) =>
            f.id === entry.id
              ? inspection.status === "ready"
                ? { ...f, status: "ready", pageCount: inspection.pageCount }
                : { ...f, status: inspection.status }
              : f,
          ),
        );
        if (inspection.status === "ready") {
          setPages((current) => [...current, ...pagesForFile(entry.id, inspection.pageCount)]);
        }
      }
    },
    [files.length],
  );

  const removeFile = useCallback((id: string) => {
    tagsRef.current.delete(id);
    setFiles((current) => {
      const removed = current.find((f) => f.id === id);
      if (removed) setAnnouncement(`${removed.file.name} removed.`);
      return current.filter((f) => f.id !== id);
    });
    setPages((current) => current.filter((p) => p.fileId !== id));
    setMergeFailed(false);
  }, []);

  const dismissRejected = useCallback((id: string) => {
    setRejected((current) => current.filter((r) => r.id !== id));
  }, []);

  /** Applies a new file order and regroups pages to follow it. */
  const applyFileOrder = useCallback((next: MergeFile[]) => {
    setFiles(next);
    const order = next.map((f) => f.id);
    setPages((current) => regroupByFiles(current, order));
  }, []);

  const moveFile = useCallback(
    (from: number, to: number) => {
      if (to < 0 || to >= files.length || from === to) return;
      const next = [...files];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      applyFileOrder(next);
      setAnnouncement(`${item.file.name} moved to position ${to + 1} of ${next.length}.`);
    },
    [files, applyFileOrder],
  );

  const sortByName = useCallback(() => {
    applyFileOrder([...files].sort((a, b) => a.file.name.localeCompare(b.file.name, undefined, { numeric: true })));
    setAnnouncement("Files sorted A to Z.");
  }, [files, applyFileOrder]);

  const describePage = useCallback(
    (page: PageRef) => {
      const file = files.find((f) => f.id === page.fileId);
      return `Page ${page.pageIndex + 1} of ${file?.file.name ?? "file"}`;
    },
    [files],
  );

  const togglePage = useCallback(
    (id: string) => {
      const page = pages.find((p) => p.id === id);
      if (!page) return;
      setPages((current) => togglePageIn(current, id));
      setAnnouncement(`${describePage(page)} ${page.included ? "excluded" : "included"}.`);
      setMergeFailed(false);
    },
    [pages, describePage],
  );

  const movePage = useCallback(
    (from: number, to: number) => {
      const page = pages[from];
      if (!page || to < 0 || to >= pages.length || from === to) return;
      setPages((current) => movePageIn(current, from, to));
      setAnnouncement(`${describePage(page)} moved to position ${to + 1} of ${pages.length}.`);
    },
    [pages, describePage],
  );

  const resetPages = useCallback(() => {
    const order = files.map((f) => f.id);
    setPages((current) => resetPagesIn(current, order));
    setAnnouncement("All pages included in their original order.");
  }, [files]);

  const readyFiles = files.filter((f) => f.status === "ready");
  const fileOrder = readyFiles.map((f) => f.id);

  const outputName = customName ?? defaultOutputName(files);
  const problemFiles = files.filter((f) => f.status === "encrypted" || f.status === "unreadable");
  const isChecking = files.some((f) => f.status === "checking");
  const includedPages = pages.filter((p) => p.included);
  const pagesCustomized = isCustomized(pages, fileOrder);
  const pagesInterleaved = isInterleaved(pages, fileOrder);
  const contributingFiles = readyFiles.filter((f) => includedPages.some((p) => p.fileId === f.id));
  const canMerge =
    includedPages.length > 0 &&
    (readyFiles.length >= 2 || pagesCustomized) &&
    problemFiles.length === 0 &&
    !isChecking &&
    phase === "editing";

  const merge = useCallback(async () => {
    if (!canMerge) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing");
    setMergeFailed(false);
    setProgress({ pagesDone: 0, pagesTotal: includedPages.length, fileIndex: 0 });

    try {
      const buffers = await Promise.all(contributingFiles.map((f) => f.file.arrayBuffer()));
      const sourceIndex = new Map(contributingFiles.map((f, index) => [f.id, index]));
      const selection = includedPages.map((p) => ({ source: sourceIndex.get(p.fileId) ?? -1, page: p.pageIndex }));
      const fileName = toPdfFileName(outputName);
      const bytes = await mergePdfs(buffers, {
        pages: selection,
        signal: controller.signal,
        onProgress: setProgress,
        title: fileName.replace(/\.pdf$/i, ""),
      });
      const blob = new Blob([bytes.slice().buffer], { type: "application/pdf" });
      releaseResult();
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setResult({ url, fileName, pageCount: selection.length, fileCount: contributingFiles.length, size: blob.size });
      setPhase("success");
      setAnnouncement(`Your PDF is ready: ${fileName}.`);
    } catch (error) {
      setPhase("editing");
      if (error instanceof MergeError && error.code === "aborted") {
        setAnnouncement("Merge cancelled.");
      } else {
        setMergeFailed(true);
        setAnnouncement("We couldn’t merge these files.");
      }
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  }, [canMerge, contributingFiles, includedPages, outputName, releaseResult]);

  const cancel = useCallback(() => abortRef.current?.abort(), []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    releaseResult();
    tagsRef.current.clear();
    setFiles([]);
    setPages([]);
    setRejected([]);
    setCustomName(null);
    setMergeFailed(false);
    setPhase("editing");
    setAnnouncement("Cleared. Choose new files to merge.");
  }, [releaseResult]);

  return {
    files,
    pages,
    rejected,
    phase,
    progress,
    result,
    mergeFailed,
    outputName,
    readyFiles,
    problemFiles,
    includedPages,
    contributingFiles,
    pagesCustomized,
    pagesInterleaved,
    isChecking,
    canMerge,
    announcement,
    freeLimitBytes: FREE_LIMIT,
    addFiles,
    removeFile,
    dismissRejected,
    moveFile,
    sortByName,
    togglePage,
    movePage,
    resetPages,
    setOutputName: setCustomName,
    merge,
    cancel,
    reset,
  };
}

export type MergeController = ReturnType<typeof useMergePdf>;
