/**
 * Standard security handler maths (ISO 32000-2 §7.6.4): turns a password into
 * the file's encryption key. RC4 handlers (R2–R4) use MD5 and RC4 from
 * pdf-encrypt-lite; AES handlers use Web Crypto. Kept free of pdf-lib so the
 * algorithms can be tested on their own.
 */

export type CryptMethod = "none" | "rc4" | "aes";

export type SecurityParams = {
  /** Handler revision: 2, 3, 4 (RC4/AES-128) or 6 (AES-256). */
  revision: number;
  /** Key length in bytes for R2–R4. */
  keyLength: number;
  owner: Uint8Array;
  user: Uint8Array;
  ownerKey?: Uint8Array;
  userKey?: Uint8Array;
  permissions: number;
  /** First element of the trailer /ID. */
  fileId: Uint8Array;
  encryptMetadata: boolean;
  streams: CryptMethod;
  strings: CryptMethod;
};

export type Unlocked = { key: Uint8Array; via: "user" | "owner" };

export type Rc4Lib = Pick<typeof import("@pdfsmaller/pdf-encrypt-lite"), "md5" | "RC4" | "encodePasswordLegacy">;

export const PADDING = Uint8Array.from([
  0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41, 0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08, 0x2e, 0x2e, 0x00, 0xb6,
  0xd0, 0x68, 0x3e, 0x80, 0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a,
]);

export function concat(...parts: readonly Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

const equal = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((byte, i) => byte === b[i]);

export function pad(password: Uint8Array) {
  return concat(password.subarray(0, 32), PADDING).subarray(0, 32);
}

export function int32le(value: number) {
  return Uint8Array.of(value & 0xff, (value >> 8) & 0xff, (value >> 16) & 0xff, (value >>> 24) & 0xff);
}

const xorKey = (key: Uint8Array, round: number) => key.map((byte) => byte ^ round);

/** Algorithm 2: the RC4/AES-128 file key for a (padded) user password. */
export function legacyFileKey(lib: Rc4Lib, params: SecurityParams, password: Uint8Array) {
  const n = params.revision === 2 ? 5 : params.keyLength;
  const extra = params.revision >= 4 && !params.encryptMetadata ? Uint8Array.of(0xff, 0xff, 0xff, 0xff) : new Uint8Array();
  let hash = lib.md5(concat(pad(password), params.owner, int32le(params.permissions), params.fileId, extra));
  if (params.revision >= 3) {
    for (let i = 0; i < 50; i++) hash = lib.md5(hash.subarray(0, n));
  }
  return hash.slice(0, n);
}

/** Algorithms 4 and 5: the key if `password` is the user password. */
function legacyUserKey(lib: Rc4Lib, params: SecurityParams, password: Uint8Array) {
  const key = legacyFileKey(lib, params, password);
  if (params.revision === 2) {
    return equal(new lib.RC4(key).process(PADDING), params.user.subarray(0, 32)) ? key : null;
  }
  let check = new lib.RC4(key).process(lib.md5(concat(PADDING, params.fileId)));
  for (let i = 1; i <= 19; i++) check = new lib.RC4(xorKey(key, i)).process(check);
  return equal(check.subarray(0, 16), params.user.subarray(0, 16)) ? key : null;
}

/** Algorithm 7: recovers the user password from the owner password, then checks it. */
function legacyOwnerKey(lib: Rc4Lib, params: SecurityParams, password: Uint8Array) {
  const n = params.revision === 2 ? 5 : params.keyLength;
  let hash = lib.md5(pad(password));
  if (params.revision >= 3) {
    for (let i = 0; i < 50; i++) hash = lib.md5(hash);
  }
  const key = hash.subarray(0, n);
  let userPassword = params.owner.subarray(0, 32);
  if (params.revision === 2) {
    userPassword = new lib.RC4(key).process(userPassword);
  } else {
    for (let i = 19; i >= 0; i--) userPassword = new lib.RC4(xorKey(key, i)).process(userPassword);
  }
  return legacyUserKey(lib, params, userPassword);
}

const subtle = () => globalThis.crypto.subtle;

async function aesKey(key: Uint8Array, usage: "encrypt" | "decrypt") {
  return subtle().importKey("raw", key.slice(), { name: "AES-CBC" }, false, [usage]);
}

/** AES-CBC encryption without padding; `data` must be whole 16-byte blocks. */
export async function aesEncryptNoPad(key: Uint8Array, iv: Uint8Array, data: Uint8Array) {
  const out = await subtle().encrypt({ name: "AES-CBC", iv: iv.slice() }, await aesKey(key, "encrypt"), data.slice());
  // Web Crypto always appends a PKCS#7 block; earlier blocks are unaffected.
  return new Uint8Array(out, 0, data.length);
}

/**
 * AES-CBC decryption without padding. Web Crypto insists on PKCS#7, so a
 * forged final block that decrypts to a full padding block is appended.
 */
export async function aesDecryptNoPad(key: Uint8Array, iv: Uint8Array, data: Uint8Array) {
  const last = data.length >= 16 ? data.subarray(data.length - 16) : iv;
  const forged = await aesEncryptNoPad(key, last, new Uint8Array(16).fill(16));
  const out = await subtle().decrypt({ name: "AES-CBC", iv: iv.slice() }, await aesKey(key, "decrypt"), concat(data, forged));
  return new Uint8Array(out);
}

/** AES-CBC decryption of a PDF string or stream: a 16-byte IV, then PKCS#7-padded data. */
export async function aesDecrypt(key: Uint8Array, data: Uint8Array) {
  if (data.length < 32) return new Uint8Array();
  const out = await subtle().decrypt({ name: "AES-CBC", iv: data.slice(0, 16) }, await aesKey(key, "decrypt"), data.slice(16));
  return new Uint8Array(out);
}

/** Algorithm 2.B: the iterated hash used by AES-256 (R6). */
export async function hardenedHash(password: Uint8Array, salt: Uint8Array, userData: Uint8Array) {
  let k = new Uint8Array(await subtle().digest("SHA-256", concat(password, salt, userData)));
  for (let round = 0; ; round++) {
    const block = concat(password, k, userData);
    const k1 = new Uint8Array(block.length * 64);
    for (let i = 0; i < 64; i++) k1.set(block, i * block.length);
    const e = await aesEncryptNoPad(k.subarray(0, 16), k.subarray(16, 32), k1);
    const mod = e.subarray(0, 16).reduce((sum, byte) => sum + byte, 0) % 3;
    k = new Uint8Array(await subtle().digest(mod === 0 ? "SHA-256" : mod === 1 ? "SHA-384" : "SHA-512", e));
    // `e` always has at least one byte, so the index is in range.
    const lastByte = e[e.length - 1] ?? 0;
    if (round >= 63 && lastByte <= round - 31) break;
  }
  return k.subarray(0, 32);
}

/** R6 passwords are UTF-8 (after SASLprep, approximated by NFKC) and capped at 127 bytes. */
const encodeModern = (password: string) => new TextEncoder().encode(password.normalize("NFKC")).subarray(0, 127);

async function modernKey(params: SecurityParams, password: string): Promise<Unlocked | null> {
  const pw = encodeModern(password);
  const { owner, user, ownerKey, userKey } = params;
  if (!ownerKey || !userKey) return null;
  const u48 = user.subarray(0, 48);
  const zeroIv = new Uint8Array(16);

  if (equal(await hardenedHash(pw, owner.subarray(32, 40), u48), owner.subarray(0, 32))) {
    const intermediate = await hardenedHash(pw, owner.subarray(40, 48), u48);
    return { key: await aesDecryptNoPad(intermediate, zeroIv, ownerKey.subarray(0, 32)), via: "owner" };
  }
  if (equal(await hardenedHash(pw, user.subarray(32, 40), new Uint8Array()), user.subarray(0, 32))) {
    const intermediate = await hardenedHash(pw, user.subarray(40, 48), new Uint8Array());
    return { key: await aesDecryptNoPad(intermediate, zeroIv, userKey.subarray(0, 32)), via: "user" };
  }
  return null;
}

/**
 * Returns the file key when `password` is either the user (open) or the owner
 * password, otherwise null. An empty string tests for a file that opens
 * without a password.
 */
export async function unlockKey(lib: Rc4Lib, params: SecurityParams, password: string): Promise<Unlocked | null> {
  if (params.revision === 6) return modernKey(params, password);

  let pw: Uint8Array;
  try {
    pw = lib.encodePasswordLegacy(password);
  } catch {
    // Characters outside PDFDocEncoding can't be part of an R2–R4 password.
    return null;
  }
  const user = legacyUserKey(lib, params, pw);
  if (user) return { key: user, via: "user" };
  const owner = legacyOwnerKey(lib, params, pw);
  return owner ? { key: owner, via: "owner" } : null;
}

/** Algorithm 1: the per-object key for R2–R4. AES-256 uses the file key as is. */
export function objectKey(lib: Rc4Lib, params: SecurityParams, fileKey: Uint8Array, method: CryptMethod, num: number, gen: number) {
  if (params.revision === 6) return fileKey;
  const salt = method === "aes" ? Uint8Array.of(0x73, 0x41, 0x6c, 0x54) : new Uint8Array();
  const id = Uint8Array.of(num & 0xff, (num >> 8) & 0xff, (num >> 16) & 0xff, gen & 0xff, (gen >> 8) & 0xff);
  return lib.md5(concat(fileKey, id, salt)).subarray(0, Math.min(fileKey.length + 5, 16));
}

export async function decryptBytes(lib: Rc4Lib, method: CryptMethod, key: Uint8Array, data: Uint8Array) {
  if (method === "none") return data;
  if (method === "rc4") return new lib.RC4(key).process(data);
  return aesDecrypt(key, data);
}
