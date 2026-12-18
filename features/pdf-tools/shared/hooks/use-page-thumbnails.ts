"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { openPreviewDocument, type PreviewDocument } from "../utils/render-pdf-page";

export type ThumbnailSize = "thumb" | "large";

/** Anything with a stable id and the File to render pages from. */
export type PreviewFile = { id: string; file: File };

const WIDTHS: Record<ThumbnailSize, number> = { thumb: 160, large: 820 };
const MAX_CONCURRENT_RENDERS = 2;

type Job = { key: string; fileId: string; file: File; pageIndex: number; size: ThumbnailSize };
type Snapshot = { urls: Readonly<Record<string, string>>; failed: ReadonlySet<string> };

const EMPTY: Snapshot = { urls: {}, failed: new Set() };
const keyOf = (fileId: string, pageIndex: number, size: ThumbnailSize) => `${fileId}:${pageIndex}:${size}`;
const fileIdOf = (key: string) => key.slice(0, key.indexOf(":"));

/**
 * Renders page previews on demand and caches them as object URLs. Each
 * file's PDF.js document is opened once and is released, with its previews,
 * when the file leaves the list or the store is destroyed.
 */
function createThumbnailStore() {
  let snapshot = EMPTY;
  const listeners = new Set<() => void>();
  const docs = new Map<string, Promise<PreviewDocument | null>>();
  const pending = new Set<string>();
  let queue: Job[] = [];
  let active = 0;
  let controller = new AbortController();

  const emit = (next: Snapshot) => {
    snapshot = next;
    for (const listener of listeners) listener();
  };

  const openDoc = (fileId: string, file: File) => {
    let doc = docs.get(fileId);
    if (!doc) {
      doc = openPreviewDocument(file).catch(() => null);
      docs.set(fileId, doc);
    }
    return doc;
  };

  const run = async (job: Job, signal: AbortSignal) => {
    try {
      const doc = await openDoc(job.fileId, job.file);
      if (!doc) throw new Error("Preview unavailable");
      const blob = await doc.renderPage(job.pageIndex, WIDTHS[job.size], signal);
      // The file may have been removed while rendering.
      if (signal.aborted || !docs.has(job.fileId)) return;
      emit({ ...snapshot, urls: { ...snapshot.urls, [job.key]: URL.createObjectURL(blob) } });
    } catch {
      if (!signal.aborted) emit({ ...snapshot, failed: new Set(snapshot.failed).add(job.key) });
    } finally {
      if (!signal.aborted) {
        pending.delete(job.key);
        active -= 1;
        pump();
      }
    }
  };

  const pump = () => {
    while (active < MAX_CONCURRENT_RENDERS) {
      const job = queue.shift();
      if (!job) return;
      active += 1;
      void run(job, controller.signal);
    }
  };

  const releaseDoc = (fileId: string) => {
    const doc = docs.get(fileId);
    docs.delete(fileId);
    void doc?.then((d) => d?.destroy());
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    getServerSnapshot: () => EMPTY,

    request(fileId: string, file: File, pageIndex: number, size: ThumbnailSize = "thumb") {
      const key = keyOf(fileId, pageIndex, size);
      if (snapshot.urls[key] || snapshot.failed.has(key) || pending.has(key)) return;
      pending.add(key);
      const job = { key, fileId, file, pageIndex, size };
      // Large previews are user-initiated, so they jump the queue.
      if (size === "large") queue.unshift(job);
      else queue.push(job);
      pump();
    },

    /** Releases everything that belongs to files not in `fileIds`. */
    retain(fileIds: readonly string[]) {
      const keep = new Set(fileIds);
      for (const fileId of [...docs.keys()]) if (!keep.has(fileId)) releaseDoc(fileId);
      queue = queue.filter((job) => keep.has(job.fileId));
      const urls: Record<string, string> = {};
      let changed = false;
      for (const [key, url] of Object.entries(snapshot.urls)) {
        if (keep.has(fileIdOf(key))) urls[key] = url;
        else {
          URL.revokeObjectURL(url);
          changed = true;
        }
      }
      if (changed) emit({ ...snapshot, urls });
    },

    /** Cancels work and frees every preview; the store stays usable afterwards. */
    destroy() {
      controller.abort();
      controller = new AbortController();
      queue = [];
      pending.clear();
      active = 0;
      for (const fileId of [...docs.keys()]) releaseDoc(fileId);
      for (const url of Object.values(snapshot.urls)) URL.revokeObjectURL(url);
      emit(EMPTY);
    },
  };
}

export function usePageThumbnails(fileIds: readonly string[]) {
  const [store] = useState(createThumbnailStore);
  const { urls, failed } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);

  const idsKey = fileIds.join("|");
  useEffect(() => {
    store.retain(idsKey ? idsKey.split("|") : []);
  }, [store, idsKey]);

  useEffect(() => () => store.destroy(), [store]);

  return {
    request: store.request,
    getUrl: (fileId: string, pageIndex: number, size: ThumbnailSize = "thumb"): string | undefined =>
      urls[keyOf(fileId, pageIndex, size)],
    hasFailed: (fileId: string, pageIndex: number, size: ThumbnailSize = "thumb") =>
      failed.has(keyOf(fileId, pageIndex, size)),
  };
}

export type PageThumbnails = ReturnType<typeof usePageThumbnails>;
