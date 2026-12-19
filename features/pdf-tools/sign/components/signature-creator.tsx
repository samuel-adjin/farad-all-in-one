"use client";

import { useId, useRef, useState } from "react";
import { CircleAlert, Loader, PenLine, Type, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IMAGE_ACCEPT } from "@/features/pdf-tools/edit/utils/validate-image";
import type { Point } from "@/features/pdf-tools/shared/utils/coords";
import { cn } from "@/lib/utils";
import type { SignController } from "../hooks/use-sign-pdf";
import { INK_COLORS, renderDrawnSignature, renderTypedSignature, SIGNATURE_FONTS } from "../utils/signature-image";
import { DrawPad } from "./draw-pad";

type Mode = "type" | "draw" | "upload";

const MODES = [
  { value: "type", label: "Type", icon: Type },
  { value: "draw", label: "Draw", icon: PenLine },
  { value: "upload", label: "Upload", icon: Upload },
] as const;

type SignatureCreatorProps = {
  sign: SignController;
  /** Called once a signature has been made, e.g. to place it straight away. */
  onCreated: () => void;
  onCancel?: () => void;
};

/** Make a signature by typing, drawing or uploading a picture of it. */
export function SignatureCreator({ sign, onCreated, onCancel }: SignatureCreatorProps) {
  const id = useId();
  const [mode, setMode] = useState<Mode>("type");
  const [name, setName] = useState("");
  const [font, setFont] = useState<string>(SIGNATURE_FONTS[0].value);
  const [color, setColor] = useState<string>(INK_COLORS[0].value);
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const create = async () => {
    if (busy) return;
    setError(null);
    if (mode === "type" && !name.trim()) {
      setError("Type your name to make a signature.");
      return;
    }
    if (mode === "draw" && strokes.length === 0) {
      setError("Draw your signature in the box first.");
      return;
    }
    setBusy(true);
    try {
      const rendered = mode === "type" ? await renderTypedSignature(name, font, color) : await renderDrawnSignature(strokes, color);
      if (!rendered) {
        setError("Nothing to use yet. Try again.");
        return;
      }
      sign.adoptRenderedSignature(rendered);
      onCreated();
    } catch {
      setError("Your browser couldn’t make the signature image. Try uploading a picture instead.");
    } finally {
      setBusy(false);
    }
  };

  const upload = async (file: File | undefined) => {
    if (!file || busy) return;
    setBusy(true);
    setError(null);
    const problem = await sign.adoptUploadedSignature(file);
    setBusy(false);
    if (problem) setError(problem);
    else onCreated();
  };

  return (
    <section aria-labelledby={`${id}-title`} className="grid gap-3 rounded-md border border-border bg-background p-3 md:p-4">
      <h2 id={`${id}-title`} className="m-0 text-label font-semibold">
        Create your signature
      </h2>

      <fieldset className="m-0 border-0 p-0">
        <legend className="sr-only">How do you want to sign?</legend>
        <div className="grid grid-cols-3 gap-1 rounded-md bg-muted p-1">
          {MODES.map(({ value, label, icon: Icon }) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer items-center justify-center gap-1.5 rounded-sm px-2 py-1.5 text-body-sm font-medium text-muted-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                mode === value && "bg-card text-foreground shadow-sm",
              )}
            >
              <input
                type="radio"
                name={`${id}-mode`}
                value={value}
                checked={mode === value}
                onChange={() => {
                  setMode(value);
                  setError(null);
                }}
                className="sr-only"
              />
              <Icon className="size-4" aria-hidden="true" strokeWidth={1.75} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {mode !== "upload" ? (
        <fieldset className="m-0 flex items-center gap-3 border-0 p-0">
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
                onChange={() => setColor(ink.value)}
                className="accent-primary"
              />
              <span className="size-3.5 rounded-full border border-border" style={{ backgroundColor: ink.value }} aria-hidden="true" />
              {ink.label}
            </label>
          ))}
        </fieldset>
      ) : null}

      {mode === "type" ? (
        <div className="grid gap-3">
          <label className="grid gap-1.5">
            <span className="text-body-sm font-medium">Your name</span>
            <input
              type="text"
              value={name}
              maxLength={60}
              autoComplete="name"
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void create();
                }
              }}
              className="h-10 rounded-md border border-input bg-card px-3 text-body outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <fieldset className="m-0 grid gap-2 border-0 p-0">
            <legend className="mb-1.5 p-0 text-body-sm font-medium">Style</legend>
            {SIGNATURE_FONTS.map((option) => (
              <label
                key={option.value}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-md border border-input bg-white px-3 py-2 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                  font === option.value && "border-primary ring-1 ring-primary",
                )}
              >
                <input type="radio" name={`${id}-font`} checked={font === option.value} onChange={() => setFont(option.value)} className="accent-primary" />
                <span className="sr-only">{option.label}</span>
                <span aria-hidden="true" className="min-w-0 truncate text-[26px] leading-9" style={{ fontFamily: option.value, color }}>
                  {name.trim() || "Your name"}
                </span>
              </label>
            ))}
          </fieldset>
        </div>
      ) : mode === "draw" ? (
        <DrawPad color={color} strokes={strokes} onChange={setStrokes} />
      ) : (
        <div className="grid justify-items-center gap-2 rounded-md border border-dashed border-input bg-card px-3 py-6 text-center">
          <p className="m-0 text-body-sm text-muted-foreground">A photo or scan of your signature. A PNG with a transparent background looks best.</p>
          <input ref={fileRef} type="file" accept={IMAGE_ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(event) => {
            void upload(event.target.files?.[0]);
            event.target.value = "";
          }} />
          <Button variant="outline" onClick={() => fileRef.current?.click()} aria-disabled={busy}>
            <Upload aria-hidden="true" strokeWidth={1.75} />
            Choose image
          </Button>
          <span className="text-caption leading-[18px] text-muted-foreground">PNG or JPG · up to 10 MB</span>
        </div>
      )}

      {error ? (
        <p role="alert" className="m-0 flex items-start gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap justify-end gap-2">
        {onCancel ? (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        {mode !== "upload" ? (
          <Button onClick={() => void create()} aria-disabled={busy}>
            {busy ? <Loader className="animate-spin" aria-hidden="true" strokeWidth={1.75} /> : null}
            Use this signature
          </Button>
        ) : null}
      </div>
    </section>
  );
}
