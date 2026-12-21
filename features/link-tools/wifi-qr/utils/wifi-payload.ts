/** Builds the de facto standard Wi-Fi QR payload that iOS and Android cameras read. */

export type WifiSecurity = "WPA" | "WEP" | "nopass";

export type WifiDetails = {
  ssid: string;
  password: string;
  security: WifiSecurity;
  hidden: boolean;
};

/** Backslash-escapes the characters the format reserves. */
export function escapeWifi(value: string): string {
  return value.replace(/([\\;,:"])/g, "\\$1");
}

export type WifiCheck = { ok: true; payload: string } | { ok: false; field: "ssid" | "password"; error: string };

export function buildWifiPayload({ ssid, password, security, hidden }: WifiDetails): WifiCheck {
  if (!ssid.trim()) return { ok: false, field: "ssid", error: "Enter the network name." };
  if (new TextEncoder().encode(ssid).length > 32) return { ok: false, field: "ssid", error: "Network names are at most 32 bytes." };
  if (security !== "nopass" && !password) return { ok: false, field: "password", error: "Enter the password, or choose No password." };
  if (security === "WPA" && password.length < 8) {
    return { ok: false, field: "password", error: "WPA passwords are at least 8 characters." };
  }
  const parts = [`T:${security}`, `S:${escapeWifi(ssid)}`];
  if (security !== "nopass") parts.push(`P:${escapeWifi(password)}`);
  if (hidden) parts.push("H:true");
  return { ok: true, payload: `WIFI:${parts.join(";")};;` };
}
