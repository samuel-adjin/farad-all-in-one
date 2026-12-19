"use client";

import { useId, useState, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  passwordStrength,
  type OptionErrors,
  type Permission,
  type ProtectOptions,
  type Strength,
} from "../utils/protect-options";

type ProtectOptionsFormProps = {
  options: ProtectOptions;
  errors: OptionErrors;
  onChange: (patch: Partial<ProtectOptions>) => void;
};

const PERMISSIONS: readonly { key: Permission; label: string }[] = [
  { key: "printing", label: "Allow printing" },
  { key: "copying", label: "Allow copying text and images" },
  { key: "modifying", label: "Allow editing, comments and form filling" },
];

const STRENGTH: Record<Strength, { label: string; className: string; bars: number }> = {
  weak: { label: "Weak", className: "bg-destructive", bars: 1 },
  fair: { label: "Fair", className: "bg-warning", bars: 2 },
  strong: { label: "Strong", className: "bg-success", bars: 3 },
};

const inputClass =
  "h-9 w-full rounded-md border border-input bg-card px-3 pr-10 text-body text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

export function ProtectOptionsForm({ options, errors, onChange }: ProtectOptionsFormProps) {
  // Errors show once a field has been left, so typing isn't interrupted.
  const [touched, setTouched] = useState<Record<"password" | "confirm" | "ownerPassword", boolean>>({
    password: false,
    confirm: false,
    ownerPassword: false,
  });
  const touch = (field: keyof typeof touched) => setTouched((current) => ({ ...current, [field]: true }));
  const shown = (field: keyof typeof touched) => (touched[field] ? errors[field] : undefined);
  const hasOwner = options.ownerPassword !== "";

  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <PasswordField
          label="Password"
          value={options.password}
          error={shown("password")}
          autoComplete="new-password"
          onChange={(password) => onChange({ password })}
          onBlur={() => touch("password")}
          footer={options.password ? <StrengthMeter strength={passwordStrength(options.password)} /> : null}
        />
        <PasswordField
          label="Confirm password"
          value={options.confirm}
          error={shown("confirm")}
          autoComplete="new-password"
          onChange={(confirm) => onChange({ confirm })}
          onBlur={() => touch("confirm")}
        />
      </div>
      <p className="m-0 text-body-sm text-muted-foreground">
        Anyone opening the PDF will need this password. Store it somewhere safe — it can’t be recovered.
      </p>

      <details className="group rounded-md border border-border" open={hasOwner}>
        <summary className="cursor-pointer list-none px-4 py-3 text-label font-medium [&::-webkit-details-marker]:hidden">
          Restrict printing, copying and editing <span className="font-normal text-muted-foreground">(optional)</span>
        </summary>
        <div className="grid gap-4 border-t border-border px-4 py-4">
          <PasswordField
            label="Owner password"
            value={options.ownerPassword}
            error={shown("ownerPassword")}
            autoComplete="new-password"
            onChange={(ownerPassword) => onChange({ ownerPassword })}
            onBlur={() => touch("ownerPassword")}
          />
          <fieldset disabled={!hasOwner} className="m-0 grid gap-2 border-0 p-0 disabled:opacity-60">
            <legend className="mb-2 p-0 text-body-sm font-medium">Permissions</legend>
            {PERMISSIONS.map(({ key, label }) => (
              <label key={key} className="flex items-center gap-2 text-body">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={options.allow[key]}
                  onChange={(event) => onChange({ allow: { ...options.allow, [key]: event.target.checked } })}
                />
                {label}
              </label>
            ))}
          </fieldset>
          <p className="m-0 text-body-sm text-muted-foreground">
            {hasOwner
              ? "The owner password lifts these limits. Most PDF apps respect them, but some ignore them — they aren’t a guarantee."
              : "Set an owner password to choose permissions."}
          </p>
        </div>
      </details>
    </div>
  );
}

type PasswordFieldProps = {
  label: string;
  value: string;
  error?: string;
  autoComplete: string;
  footer?: ReactNode;
  onChange: (value: string) => void;
  onBlur: () => void;
};

function PasswordField({ label, value, error, autoComplete, footer, onChange, onBlur }: PasswordFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const [visible, setVisible] = useState(false);
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-body-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          className={inputClass}
          value={value}
          autoComplete={autoComplete}
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute top-0 right-0 size-9"
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOff aria-hidden="true" strokeWidth={1.75} /> : <Eye aria-hidden="true" strokeWidth={1.75} />}
        </Button>
      </div>
      {footer}
      {error ? (
        <p id={errorId} className="m-0 text-body-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function StrengthMeter({ strength }: { strength: Strength }) {
  const { label, className, bars } = STRENGTH[strength];
  return (
    <div className="flex items-center gap-2">
      <div className="flex flex-1 gap-1" aria-hidden="true">
        {[1, 2, 3].map((bar) => (
          <span key={bar} className={cn("h-1 flex-1 rounded-full", bar <= bars ? className : "bg-muted")} />
        ))}
      </div>
      <span className="text-caption text-muted-foreground">Strength: {label}</span>
    </div>
  );
}
