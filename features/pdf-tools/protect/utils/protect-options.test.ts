import { describe, expect, it } from "vitest";
import { defaultOptions, hasErrors, passwordStrength, restrictsPermissions, validateOptions, type ProtectOptions } from "./protect-options";

const withPasswords = (patch: Partial<ProtectOptions>): ProtectOptions => ({
  ...defaultOptions(),
  password: "secret1",
  confirm: "secret1",
  ...patch,
});

describe("validateOptions", () => {
  it("requires a password by default", () => {
    expect(validateOptions(defaultOptions())).toEqual({ password: "Enter a password." });
  });

  it("accepts a matching password", () => {
    expect(hasErrors(validateOptions(withPasswords({})))).toBe(false);
  });

  it("rejects short, long and non-ASCII passwords", () => {
    expect(validateOptions(withPasswords({ password: "abc", confirm: "abc" })).password).toMatch(/at least 4/);
    const long = "a".repeat(33);
    expect(validateOptions(withPasswords({ password: long, confirm: long })).password).toMatch(/at most 32/);
    expect(validateOptions(withPasswords({ password: "pässwörd", confirm: "pässwörd" })).password).toMatch(/English letters/);
  });

  it("requires the confirmation to match", () => {
    expect(validateOptions(withPasswords({ confirm: "secret2" })).confirm).toBe("Passwords don’t match.");
  });

  it("checks the optional owner password and keeps it distinct", () => {
    expect(validateOptions(withPasswords({ ownerPassword: "ab" })).ownerPassword).toMatch(/at least 4/);
    expect(validateOptions(withPasswords({ ownerPassword: "secret1" })).ownerPassword).toMatch(/different/);
    expect(hasErrors(validateOptions(withPasswords({ ownerPassword: "owner-pass" })))).toBe(false);
  });
});

describe("restrictsPermissions", () => {
  const blocked = { printing: false, copying: true, modifying: true };
  it("only counts blocked actions when an owner password is set", () => {
    expect(restrictsPermissions(withPasswords({ allow: blocked }))).toBe(false);
    expect(restrictsPermissions(withPasswords({ allow: blocked, ownerPassword: "owner-pass" }))).toBe(true);
    expect(restrictsPermissions(withPasswords({ ownerPassword: "owner-pass" }))).toBe(false);
  });
});

describe("passwordStrength", () => {
  it("grades length and variety", () => {
    expect(passwordStrength("abcd")).toBe("weak");
    expect(passwordStrength("abcd1234")).toBe("fair");
    expect(passwordStrength("Abcd-1234-xyz")).toBe("strong");
  });
});
