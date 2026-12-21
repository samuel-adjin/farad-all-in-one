import { describe, expect, it } from "vitest";
import { buildWifiPayload, escapeWifi } from "./wifi-payload";

describe("buildWifiPayload", () => {
  it("builds a WPA payload", () => {
    expect(buildWifiPayload({ ssid: "Home", password: "secret123", security: "WPA", hidden: false })).toEqual({
      ok: true,
      payload: "WIFI:T:WPA;S:Home;P:secret123;;",
    });
  });

  it("escapes reserved characters and marks hidden networks", () => {
    expect(escapeWifi('a;b,c:d"e\\f')).toBe('a\\;b\\,c\\:d\\"e\\\\f');
    const result = buildWifiPayload({ ssid: "Café;1", password: "", security: "nopass", hidden: true });
    expect(result).toEqual({ ok: true, payload: "WIFI:T:nopass;S:Café\\;1;H:true;;" });
  });

  it("explains what is missing", () => {
    expect(buildWifiPayload({ ssid: " ", password: "x", security: "WPA", hidden: false })).toMatchObject({ ok: false, field: "ssid" });
    expect(buildWifiPayload({ ssid: "Home", password: "short", security: "WPA", hidden: false })).toMatchObject({
      ok: false,
      field: "password",
    });
    expect(buildWifiPayload({ ssid: "Home", password: "", security: "WEP", hidden: false })).toMatchObject({ ok: false, field: "password" });
  });
});
