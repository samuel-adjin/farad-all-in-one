"use client";

import { useEffect, useRef, useState } from "react";
import {
  openStructureDocument,
  type RawPageData,
  type StructureDocument,
} from "@/features/pdf-tools/shared/utils/render-pdf-page";
import { buildTextRuns, findImageBoxes, type ImageOps, type PageObjects } from "../utils/page-objects";

export type PageObjectsState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; objects: PageObjects };

function imageOps(ops: RawPageData["ops"]): ImageOps | null {
  const {
    save,
    restore,
    transform,
    paintImageXObject,
    paintInlineImageXObject,
    paintImageMaskXObject,
    paintFormXObjectBegin,
    paintFormXObjectEnd,
  } = ops;
  if (
    save === undefined ||
    restore === undefined ||
    transform === undefined ||
    paintImageXObject === undefined ||
    paintInlineImageXObject === undefined ||
    paintImageMaskXObject === undefined ||
    paintFormXObjectBegin === undefined ||
    paintFormXObjectEnd === undefined
  ) {
    return null;
  }
  return {
    save,
    restore,
    transform,
    paintImageXObject,
    paintInlineImageXObject,
    paintImageMaskXObject,
    paintFormXObjectBegin,
    paintFormXObjectEnd,
  };
}

export function toPageObjects(raw: RawPageData, pageIndex: number): PageObjects {
  const ops = imageOps(raw.ops);
  return {
    geometry: { view: raw.view, rotate: raw.rotate },
    runs: buildTextRuns(raw.textItems, (id) => raw.fonts[id] ?? {}, pageIndex),
    images: ops ? findImageBoxes(raw.fnArray, raw.argsArray, ops, pageIndex) : [],
  };
}

type Source = { id: string; file: File };

/**
 * Reads the editable text lines and images of one page at a time. Results are
 * cached per page; the PDF.js document is released when the file changes.
 */
export function usePageObjects(source: Source | null, pageIndex: number): PageObjectsState {
  const [results, setResults] = useState<ReadonlyMap<string, PageObjectsState>>(new Map());
  const docRef = useRef<{ id: string; doc: Promise<StructureDocument> } | null>(null);
  const requestedRef = useRef(new Set<string>());
  const sourceId = source?.id;

  useEffect(
    () => () => {
      void docRef.current?.doc.then((doc) => doc.destroy(), () => undefined);
      docRef.current = null;
      requestedRef.current.clear();
    },
    [sourceId],
  );

  const key = source ? `${source.id}:${pageIndex}` : "";

  useEffect(() => {
    if (!source || requestedRef.current.has(key)) return;
    requestedRef.current.add(key);
    if (docRef.current?.id !== source.id) {
      docRef.current = { id: source.id, doc: openStructureDocument(source.file) };
    }
    const entry = docRef.current;
    // Ignore results from a document that was released meanwhile.
    const save = (state: PageObjectsState) => {
      if (docRef.current === entry) setResults((current) => new Map(current).set(key, state));
    };
    entry.doc
      .then((doc) => doc.readPage(pageIndex))
      .then((raw) => save({ status: "ready", objects: toPageObjects(raw, pageIndex) }))
      .catch(() => save({ status: "error" }));
  }, [source, pageIndex, key]);

  return results.get(key) ?? { status: "loading" };
}
