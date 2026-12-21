"use client";

import { useEffect, useState } from "react";
import { generateQr, type QrImages, type QrOptions } from "../utils/generate-qr";

export type QrState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; images: QrImages }
  | { status: "error"; message: string };

const DEBOUNCE_MS = 200;

/** Regenerates the code when the link or options change; stale results are dropped. */
export function useQrCode(url: string | null, { size, errorCorrection }: QrOptions): QrState {
  const [result, setResult] = useState<{ key: string; state: QrState } | null>(null);
  const key = url ? `${url}|${size}|${errorCorrection}` : null;

  useEffect(() => {
    if (!url || !key) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      generateQr(url, { size, errorCorrection })
        .then((images) => {
          if (!cancelled) setResult({ key, state: { status: "ready", images } });
        })
        .catch(() => {
          if (!cancelled) {
            setResult({
              key,
              state: { status: "error", message: "We couldn’t make a QR code for this link. Try a shorter link." },
            });
          }
        });
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [url, key, size, errorCorrection]);

  if (!key) return { status: "idle" };
  return result?.key === key ? result.state : { status: "loading" };
}
