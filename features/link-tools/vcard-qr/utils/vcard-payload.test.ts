import { describe, expect, it } from "vitest";
import { buildVcard, EMPTY_CONTACT, escapeVcard } from "./vcard-payload";

describe("buildVcard", () => {
  it("builds a vCard 3.0 with the filled fields only", () => {
    const result = buildVcard({ ...EMPTY_CONTACT, firstName: "Ada", lastName: "Lovelace", phone: "+44 20 7946 0000", email: "ada@example.com" });
    expect(result).toEqual({
      ok: true,
      displayName: "Ada Lovelace",
      payload: [
        "BEGIN:VCARD",
        "VERSION:3.0",
        "N:Lovelace;Ada;;;",
        "FN:Ada Lovelace",
        "TEL;TYPE=CELL:+44 20 7946 0000",
        "EMAIL;TYPE=INTERNET:ada@example.com",
        "END:VCARD",
      ].join("\r\n"),
    });
  });

  it("escapes reserved characters", () => {
    expect(escapeVcard("Smith, Jones; Co\\\nLtd")).toBe("Smith\\, Jones\\; Co\\\\\\nLtd");
  });

  it("uses the organization when there is no name", () => {
    const result = buildVcard({ ...EMPTY_CONTACT, organization: "Acme" });
    expect(result).toMatchObject({ ok: true, displayName: "Acme" });
  });

  it("validates name, email and phone", () => {
    expect(buildVcard(EMPTY_CONTACT)).toMatchObject({ ok: false, field: "firstName" });
    expect(buildVcard({ ...EMPTY_CONTACT, firstName: "A", email: "nope" })).toMatchObject({ ok: false, field: "email" });
    expect(buildVcard({ ...EMPTY_CONTACT, firstName: "A", phone: "call me" })).toMatchObject({ ok: false, field: "phone" });
  });
});
