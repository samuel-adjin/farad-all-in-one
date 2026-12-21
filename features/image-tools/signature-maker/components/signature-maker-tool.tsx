"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CircleAlert, Loader, PenLine, Signature, Type } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { ToolChip } from "@/components/shared/tool-chip";
import { getTool } from "@/config/tools";
import { ImageResult } from "@/features/image-tools/shared/components/image-result";
import type { Point } from "@/features/pdf-tools/shared/utils/coords";
import {
  DrawPad,
  INK_COLORS,
  renderDrawnSignature,
  renderTypedSignature,
  SIGNATURE_FONTS,
  type RenderedSignature,
} from "@/features/pdf-tools/sign";
import { cn } from "@/lib/utils";

type Mode = "type" | "draw";

const MODES = [
  { value: "type", label: "Type", icon: Type },
  { value: "draw", label: "Draw", icon: PenLine },
] as const;

type Made = RenderedSignature & { url: string };

/** Make a signature image by typing or drawing, saved as a transparent PNG. */
export function SignatureMakerTool() {
  const id = useId();
  const [mode, setMode] = useState<Mode>("type");
  const [name, setName] = useState("");
  const [font, setFont] = useState<string>(SIGNATURE_FONTS[0].value);
  const [color, setColor] = useState<string>(INK_COLORS[0].value);
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [made, setMade] = useState<Made | null>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const clearMade = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setMade(null);
  };

  const create = async () => {
    if (busy) return;
    setError(null);
    if (mode === "type" && !name.trim()) return setError("Type your name to make a signature.");
    if (mode === "draw" && strokes.length === 0) return setError("Draw your signature in the box first.");
    setBusy(true);
    try {
      const rendered = mode === "type" ? await renderTypedSignature(name, font, color) : await renderDrawnSignature(strokes, color);
      if (!rendered) return setError("Nothing to save yet. Try again.");
      clearMade();
      const url = URL.createObjectURL(rendered.blob);
      urlRef.current = url;
      setMade({ ...rendered, url });
    } catch {
      setError("Your browser couldn’t make the signature image. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const signTool = getTool("sign");
  const fileBase = name.trim().replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();

  return (
    <div className="mx-auto max-w-[720px] overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl">
      <p className="sr-only" role="status" aria-live="polite">
        {made ? "Your signature is ready to download." : ""}
      </p>
      <div className="grid gap-5 p-3 md:p-5">
        <fieldset className="m-0 border-0 p-0">
          <legend className="sr-only">How do you want to make your signature?</legend>
          <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
            {MODES.map(({ value, label, icon: Icon }) => (
              <label
                key={value}
                className={cn(
                  "flex cursor-pointer items-center justify-center gap-1.5 rounded-sm px-2 py-2 text-label font-medium text-muted-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                  mode === value && "bg-card text-foreground shadow-sm",
                )}
              >
                <input
                  type="radio"
                  name={`${id}-mode`}
                  checked={mode === value}
                  onChange={() => {
                    setMode(value);
                    setError(null);
                    clearMade();
                  }}
                  className="sr-only"
                />
                <Icon className="size-4" aria-hidden="true" strokeWidth={1.75} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="m-0 flex items-center gap-4 border-0 p-0">
          <legend className="sr-only">Ink colour</legend>
          <span className="text-body-sm text-muted-foreground" aria-hidden="true">
            Ink
          </span>
          {INK_COLORS.map((ink) => (
            <label key={ink.value} className="flex cursor-pointer items-center gap-1.5 text-body-sm">
              <input
                type="radio"
                name={`${id}-ink`}
                checked={color === ink.value}
                onChange={() => {
                  setColor(ink.value);
                  clearMade();
                }}
                className="accent-primary"
              />
              <span className="size-3.5 rounded-full border border-border" style={{ backgroundColor: ink.value }} aria-hidden="true" />
              {ink.label}
            </label>
          ))}
        </fieldset>

        {mode === "type" ? (
          <div className="grid gap-3">
            <label className="grid gap-1.5">
              <span className="text-label font-medium">Your name</span>
              <input
                type="text"
                value={name}
                maxLength={60}
                autoComplete="name"
                onChange={(event) => {
                  setName(event.target.value);
                  clearMade();
                }}
                className="h-10 rounded-md border border-input bg-card px-3 text-body outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
            <fieldset className="m-0 grid gap-2 border-0 p-0">
              <legend className="mb-1.5 p-0 text-label font-medium">Style</legend>
              {SIGNATURE_FONTS.map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-md border border-input bg-white px-3 py-2 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                    font === option.value && "border-primary ring-1 ring-primary",
                  )}
                >
                  <input
                    type="radio"
                    name={`${id}-font`}
                    checked={font === option.value}
                    onChange={() => {
                      setFont(option.value);
                      clearMade();
                    }}
                    className="accent-primary"
                  />
                  <span className="sr-only">{option.label}</span>
                  <span aria-hidden="true" className="min-w-0 truncate text-[30px] leading-10" style={{ fontFamily: option.value, color }}>
                    {name.trim() || "Your name"}
                  </span>
                </label>
              ))}
            </fieldset>
          </div>
        ) : (
          <DrawPad
            color={color}
            strokes={strokes}
            onChange={(next) => {
              setStrokes(next);
              clearMade();
            }}
          />
        )}

        {error ? (
          <p role="alert" className="m-0 flex items-start gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
            {error}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-background p-3 md:px-5 md:py-4">
        <PrivacyNote title="Made in your browser.">Nothing is uploaded.</PrivacyNote>
        <Button size="lg" className="w-full md:w-auto" onClick={() => void create()} aria-disabled={busy}>
          {busy ? <Loader className="animate-spin" aria-hidden="true" strokeWidth={1.75} /> : <Signature aria-hidden="true" strokeWidth={1.75} />}
          Make signature
        </Button>
      </div>

      {made ? (
        <>
          <ImageResult
            url={made.url}
            fileName={`signature${fileBase && mode === "type" ? `-${fileBase}` : ""}.png`}
            size={made.blob.size}
            width={made.width}
            height={made.height}
            heading="Your signature is ready"
            note="A PNG with a transparent background, so it sits cleanly on any document."
            transparent
          />
          {signTool ? (
            <div className="flex flex-wrap items-center justify-center gap-2 border-t border-border p-4">
              <span className="text-body-sm text-muted-foreground">Need to sign a document?</span>
              <ToolChip icon={signTool.icon} label="Sign a PDF" href={signTool.href} />
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
