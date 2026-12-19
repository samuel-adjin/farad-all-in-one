"use client";

import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";

type UnlockPasswordFieldProps = {
  value: string;
  error?: string;
  onChange: (value: string) => void;
};

export function UnlockPasswordField({ value, error, onChange }: UnlockPasswordFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const [visible, setVisible] = useState(false);

  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-body-sm font-medium">
        Password
      </label>
      <div className="relative max-w-[360px]">
        {/* The form remounts after a failed attempt; focusing then returns the user to the field to fix. */}
        <input
          autoFocus={Boolean(error)}
          onFocus={(event) => event.target.select()}
          id={id}
          type={visible ? "text" : "password"}
          className="h-9 w-full rounded-md border border-input bg-card px-3 pr-10 text-body text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive"
          value={value}
          autoComplete="current-password"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${errorId} ${hintId}` : hintId}
          onChange={(event) => onChange(event.target.value)}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute top-0 right-0 size-9"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOff aria-hidden="true" strokeWidth={1.75} /> : <Eye aria-hidden="true" strokeWidth={1.75} />}
        </Button>
      </div>
      {error ? (
        <p id={errorId} className="m-0 text-body-sm text-destructive">
          {error}
        </p>
      ) : null}
      <p id={hintId} className="m-0 text-body-sm text-muted-foreground">
        Enter the password used to open the file, or its owner password.
      </p>
    </div>
  );
}
