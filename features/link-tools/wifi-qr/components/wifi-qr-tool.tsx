"use client";

import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChoiceChips } from "@/components/shared/choice-chips";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { QrOptions, QrPreviewPanel, useQrCode, type ErrorCorrection } from "@/features/link-tools/link-to-qr";
import { buildWifiPayload, type WifiSecurity } from "../utils/wifi-payload";

const inputClass =
  "h-10 w-full rounded-md border border-input bg-card px-3 text-body text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

const SECURITY_CHOICES: readonly { value: WifiSecurity; label: string }[] = [
  { value: "WPA", label: "WPA/WPA2/WPA3" },
  { value: "WEP", label: "WEP" },
  { value: "nopass", label: "No password" },
];

/** Makes a QR code that joins a Wi-Fi network when scanned with a phone camera. */
export function WifiQrTool() {
  const id = useId();
  const [ssid, setSsid] = useState("");
  const [password, setPassword] = useState("");
  const [security, setSecurity] = useState<WifiSecurity>("WPA");
  const [hidden, setHidden] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<{ ssid: boolean; password: boolean }>({ ssid: false, password: false });
  const [size, setSize] = useState<number>(512);
  const [errorCorrection, setErrorCorrection] = useState<ErrorCorrection>("M");

  const check = buildWifiPayload({ ssid, password, security, hidden });
  const qr = useQrCode(check.ok ? check.payload : null, { size, errorCorrection });
  // Errors appear once a field has been left, so typing isn't interrupted.
  const ssidError = !check.ok && check.field === "ssid" && touched.ssid ? check.error : null;
  const passwordError = !check.ok && check.field === "password" && touched.password ? check.error : null;
  const fileBase = `wifi-${ssid.trim().replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "network"}`;

  return (
    <div className="mx-auto grid max-w-[880px] overflow-hidden rounded-lg border border-border bg-card shadow-sm md:grid-cols-[1fr_320px] md:rounded-xl">
      <div className="grid content-start gap-5 p-4 md:p-6">
        <div className="grid gap-2">
          <label htmlFor={`${id}-ssid`} className="text-label font-medium">
            Network name (SSID)
          </label>
          <input
            id={`${id}-ssid`}
            value={ssid}
            spellCheck={false}
            autoComplete="off"
            className={inputClass}
            aria-invalid={ssidError ? true : undefined}
            aria-describedby={ssidError ? `${id}-ssid-error` : undefined}
            onChange={(event) => setSsid(event.target.value)}
            onBlur={() => setTouched((current) => ({ ...current, ssid: true }))}
          />
          {ssidError ? (
            <p id={`${id}-ssid-error`} className="m-0 text-body-sm text-destructive">
              {ssidError}
            </p>
          ) : null}
        </div>

        <ChoiceChips<WifiSecurity> legend="Security" choices={SECURITY_CHOICES} value={security} onChange={setSecurity} />

        {security !== "nopass" ? (
          <div className="grid gap-2">
            <label htmlFor={`${id}-password`} className="text-label font-medium">
              Password
            </label>
            <div className="flex gap-2">
              <input
                id={`${id}-password`}
                type={showPassword ? "text" : "password"}
                value={password}
                spellCheck={false}
                autoComplete="off"
                className={inputClass}
                aria-invalid={passwordError ? true : undefined}
                aria-describedby={passwordError ? `${id}-password-error` : undefined}
                onChange={(event) => setPassword(event.target.value)}
                onBlur={() => setTouched((current) => ({ ...current, password: true }))}
              />
              <Button
                variant="outline"
                size="icon"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff aria-hidden="true" strokeWidth={1.75} /> : <Eye aria-hidden="true" strokeWidth={1.75} />}
              </Button>
            </div>
            {passwordError ? (
              <p id={`${id}-password-error`} className="m-0 text-body-sm text-destructive">
                {passwordError}
              </p>
            ) : null}
          </div>
        ) : null}

        <label className="flex items-center gap-2 text-body-sm">
          <input type="checkbox" className="accent-primary" checked={hidden} onChange={(event) => setHidden(event.target.checked)} />
          This network is hidden
        </label>

        <QrOptions size={size} errorCorrection={errorCorrection} onSizeChange={setSize} onErrorCorrectionChange={setErrorCorrection} />

        <PrivacyNote title="Made in your browser.">Your network name and password are never sent to us.</PrivacyNote>
      </div>

      <QrPreviewPanel
        qr={qr}
        alt={`QR code to join the ${ssid.trim() || "Wi-Fi"} network`}
        fileBase={fileBase}
        idleText="Enter your network details to see the QR code."
      />
    </div>
  );
}
