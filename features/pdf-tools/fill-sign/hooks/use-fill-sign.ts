"use client";

import { useCallback, useEffect, useState } from "react";
import { fitTextRect, textRectAt, useSignPdf, type Placement } from "@/features/pdf-tools/sign";
import type { PageGeometry, Rect, Viewport } from "@/features/pdf-tools/shared/utils/coords";
import { loadDocument } from "@/features/pdf-tools/shared/utils/pdf-document";
import { fillForm } from "../utils/fill-form";
import { readFormFields, type FieldValue, type FieldWidget, type FormField, type FormValues } from "../utils/form-fields";
import { changedValues, filledFileName, textProblem } from "../utils/form-values";

/** The form read from one file. Keyed by file id, so values never carry over to another file. */
type FormState = { fileId: string; fields: FormField[]; initial: FormValues; values: FormValues; hasXfa: boolean };

export type FieldsStatus = "idle" | "reading" | "ready" | "error";

/** Text being typed on the page: new (no id) or an existing placement being edited. */
export type TextDraft = { fileId: string; id?: string; pageIndex: number; rect: Rect; text: string; geometry: PageGeometry };

export const TEXT_SIZES = { min: 8, max: 32, step: 2, initial: 12 } as const;
/** Sizes an empty draft so there is room to click and start typing. */
const DRAFT_PLACEHOLDER = "Type here";

/**
 * Fill & sign: the signing controller (file, signature, placements, saving)
 * plus the PDF's form fields, which are written before anything is stamped.
 */
export function useFillSign() {
  const [form, setForm] = useState<FormState | null>(null);
  const [failedFileId, setFailedFileId] = useState<string | null>(null);
  const [flatten, setFlatten] = useState(false);
  const [focusTarget, setFocusTarget] = useState<string | null>(null);
  const [textModeChoice, setTextModeChoice] = useState<{ fileId: string; on: boolean } | null>(null);
  const [textSize, setTextSize] = useState<number>(TEXT_SIZES.initial);
  const [draft, setDraft] = useState<TextDraft | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);

  const hasChangesFor = useCallback(
    (fileId: string) => form?.fileId === fileId && Object.keys(changedValues(form.fields, form.initial, form.values)).length > 0,
    [form],
  );

  const prepare = useCallback(
    async (source: ArrayBuffer, fileId: string, signal: AbortSignal) => {
      const current = form?.fileId === fileId ? form : null;
      const changes = current ? changedValues(current.fields, current.initial, current.values) : {};
      return fillForm(source, current?.fields ?? [], changes, { flatten, signal });
    },
    [form, flatten],
  );

  const sign = useSignPdf({ prepare, hasChangesFor, outputName: filledFileName, resultNoun: "filled" });

  const readyFile = sign.source?.status === "ready" ? sign.source : null;
  useEffect(() => {
    if (!readyFile) return;
    let cancelled = false;
    void (async () => {
      try {
        const loaded = await loadDocument(await readyFile.file.arrayBuffer());
        if (loaded.status !== "ready") throw new Error(loaded.status);
        const reading = await readFormFields(loaded.doc);
        if (cancelled) return;
        setForm({ fileId: readyFile.id, fields: reading.fields, initial: reading.values, values: reading.values, hasXfa: reading.hasXfa });
      } catch {
        if (!cancelled) setFailedFileId(readyFile.id);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [readyFile]);

  const current = readyFile && form?.fileId === readyFile.id ? form : null;
  const fieldsStatus: FieldsStatus = !readyFile ? "idle" : current ? "ready" : failedFileId === readyFile.id ? "error" : "reading";

  // Click-to-type starts on for flat forms, where typing on the page is the only way to fill them.
  const textMode = readyFile
    ? textModeChoice?.fileId === readyFile.id
      ? textModeChoice.on
      : fieldsStatus === "error" || (fieldsStatus === "ready" && current?.fields.length === 0)
    : false;
  const setTextMode = useCallback(
    (on: boolean) => {
      if (readyFile) setTextModeChoice({ fileId: readyFile.id, on });
      if (!on) setDraft(null);
    },
    [readyFile],
  );

  const startTextAt = useCallback(
    (screenX: number, screenY: number, viewport: Viewport, geometry: PageGeometry) => {
      if (!readyFile) return;
      setDraftError(null);
      setDraft({ fileId: readyFile.id, pageIndex: sign.pageIndex, rect: textRectAt(screenX, screenY, viewport, geometry, DRAFT_PLACEHOLDER, textSize), text: "", geometry });
    },
    [readyFile, sign.pageIndex, textSize],
  );

  const editPlacedText = useCallback(
    (placement: Placement, geometry: PageGeometry) => {
      if (placement.kind !== "text" || !readyFile) return;
      setDraftError(null);
      setDraft({ fileId: readyFile.id, id: placement.id, pageIndex: placement.pageIndex, rect: placement.rect, text: placement.text, geometry });
    },
    [readyFile],
  );

  const changeDraft = useCallback((text: string) => {
    setDraftError(null);
    setDraft((d) => (d ? { ...d, text, rect: fitTextRect(d.rect, text || DRAFT_PLACEHOLDER, d.geometry) } : d));
  }, []);

  const cancelDraft = useCallback(() => {
    setDraft(null);
    setDraftError(null);
  }, []);

  const { placeTextIn, editText } = sign;
  const commitDraft = useCallback(() => {
    if (!draft) return;
    if (!draft.id && !draft.text.trim()) {
      cancelDraft();
      return;
    }
    const rect = fitTextRect(draft.rect, draft.text.trim() || DRAFT_PLACEHOLDER, draft.geometry);
    const result = draft.id ? editText(draft.id, draft.text, rect) : placeTextIn(draft.text, rect, draft.pageIndex);
    if ("error" in result) {
      setDraftError(result.error);
      return;
    }
    cancelDraft();
  }, [draft, editText, placeTextIn, cancelDraft]);

  const setValue = useCallback((name: string, value: FieldValue) => {
    setForm((state) => (state ? { ...state, values: { ...state.values, [name]: value } } : state));
  }, []);

  const { goToPage, placeSignatureIn } = sign;

  /** Shows the field's page and focuses its first widget there once it has rendered. */
  const focusField = useCallback(
    (field: FormField) => {
      const widget = field.widgets[0];
      if (!widget) return;
      goToPage(widget.pageIndex);
      setFocusTarget(field.name);
    },
    [goToPage],
  );

  const clearFocusTarget = useCallback(() => setFocusTarget(null), []);

  const signField = useCallback(
    (widget: FieldWidget, geometry: PageGeometry) => placeSignatureIn(widget.rect, widget.pageIndex, geometry.rotate),
    [placeSignatureIn],
  );

  const problems = new Map<string, string>();
  for (const field of current?.fields ?? []) {
    const problem = textProblem(current?.values[field.name]);
    if (problem) problems.set(field.name, problem);
  }

  return {
    sign,
    fieldsStatus,
    fields: current?.fields ?? [],
    values: current?.values ?? {},
    hasXfa: current?.hasXfa ?? false,
    problems,
    flatten,
    setFlatten,
    setValue,
    focusTarget,
    focusField,
    clearFocusTarget,
    signField,
    textMode,
    setTextMode,
    textSize,
    setTextSize,
    // A draft started on a file that has since been replaced is dropped.
    draft: draft && draft.fileId === readyFile?.id ? draft : null,
    draftError,
    startTextAt,
    editPlacedText,
    changeDraft,
    commitDraft,
    cancelDraft,
  };
}

export type FillSignController = ReturnType<typeof useFillSign>;
