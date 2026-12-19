/**
 * Browser-side password removal. pdf-lib can read but not decrypt, so the file
 * is parsed with its low-level parser, every string and stream is decrypted
 * with the key from ./pdf-security, and the result is written without an
 * /Encrypt dictionary. pdf-lib and pdf-encrypt-lite load lazily.
 */

import type { PDFContext, PDFDict, PDFObject, PDFRef } from "pdf-lib";
import { loadPdfLib } from "@/features/pdf-tools/shared/utils/pdf-document";
import { decryptBytes, objectKey, unlockKey, type CryptMethod, type SecurityParams } from "./pdf-security";

export type UnlockErrorCode = "not-encrypted" | "unreadable" | "wrong-password" | "unsupported" | "aborted" | "failed";

export class UnlockError extends Error {
  constructor(readonly code: UnlockErrorCode) {
    super(code);
    this.name = "UnlockError";
  }
}

export type UnlockResult = {
  bytes: Uint8Array;
  pageCount: number;
  /** False when the file opened without a password and only had restrictions. */
  hadOpenPassword: boolean;
};

type PdfLib = typeof import("pdf-lib");
type Rc4Lib = typeof import("@pdfsmaller/pdf-encrypt-lite");

const loadLibs = () => Promise.all([loadPdfLib(), import("@pdfsmaller/pdf-encrypt-lite")]);

async function parse(lib: PdfLib, bytes: Uint8Array) {
  try {
    return await lib.PDFParser.forBytesWithOptions(bytes).parseDocument();
  } catch {
    throw new UnlockError("unreadable");
  }
}

function stringBytes(lib: PdfLib, value: PDFObject | undefined) {
  if (value instanceof lib.PDFString || value instanceof lib.PDFHexString) return value.asBytes();
  return undefined;
}

function numberOf(lib: PdfLib, dict: PDFDict, key: string, fallback: number) {
  const value = dict.lookup(lib.PDFName.of(key));
  return value instanceof lib.PDFNumber ? value.asNumber() : fallback;
}

function cryptMethod(lib: PdfLib, encrypt: PDFDict, filterKey: "StmF" | "StrF"): CryptMethod {
  const name = encrypt.lookup(lib.PDFName.of(filterKey));
  if (!(name instanceof lib.PDFName) || name.asString() === "/Identity") return "none";
  const filters = encrypt.lookup(lib.PDFName.of("CF"));
  const filter = filters instanceof lib.PDFDict ? filters.lookup(name) : undefined;
  const cfm = filter instanceof lib.PDFDict ? filter.lookup(lib.PDFName.of("CFM")) : undefined;
  switch (cfm instanceof lib.PDFName ? cfm.asString() : "/None") {
    case "/None":
      return "none";
    case "/V2":
      return "rc4";
    case "/AESV2":
    case "/AESV3":
      return "aes";
    default:
      throw new UnlockError("unsupported");
  }
}

export function readSecurityParams(lib: PdfLib, context: PDFContext): SecurityParams {
  const encrypt = context.lookup(context.trailerInfo.Encrypt);
  if (!encrypt) throw new UnlockError("not-encrypted");
  if (!(encrypt instanceof lib.PDFDict)) throw new UnlockError("unreadable");

  const filter = encrypt.lookup(lib.PDFName.of("Filter"));
  if (!(filter instanceof lib.PDFName) || filter.asString() !== "/Standard") throw new UnlockError("unsupported");

  const version = numberOf(lib, encrypt, "V", 0);
  const revision = numberOf(lib, encrypt, "R", 0);
  // R5 was a pre-release AES-256 scheme; V3 is an unpublished algorithm.
  const supported = (version === 1 && revision === 2) || (version === 2 && (revision === 2 || revision === 3)) || (version === 4 && revision === 4) || (version === 5 && revision === 6);
  if (!supported) throw new UnlockError("unsupported");

  const owner = stringBytes(lib, encrypt.lookup(lib.PDFName.of("O")));
  const user = stringBytes(lib, encrypt.lookup(lib.PDFName.of("U")));
  const ids = context.lookup(context.trailerInfo.ID);
  const fileId = ids instanceof lib.PDFArray ? stringBytes(lib, ids.lookup(0)) : undefined;
  if (!owner || !user || (revision < 6 && !fileId)) throw new UnlockError("unreadable");

  const encryptMetadata = encrypt.lookup(lib.PDFName.of("EncryptMetadata"));
  const lengthBits = version === 1 ? 40 : numberOf(lib, encrypt, "Length", 40);
  const rc4 = version < 4;

  return {
    revision,
    keyLength: Math.min(16, Math.max(5, Math.floor(lengthBits / 8))),
    owner,
    user,
    ownerKey: stringBytes(lib, encrypt.lookup(lib.PDFName.of("OE"))),
    userKey: stringBytes(lib, encrypt.lookup(lib.PDFName.of("UE"))),
    // /P is a signed 32-bit integer.
    permissions: numberOf(lib, encrypt, "P", 0) | 0,
    fileId: fileId ?? new Uint8Array(),
    encryptMetadata: !(encryptMetadata instanceof lib.PDFBool) || encryptMetadata.asBoolean(),
    streams: rc4 ? "rc4" : cryptMethod(lib, encrypt, "StmF"),
    strings: rc4 ? "rc4" : cryptMethod(lib, encrypt, "StrF"),
  };
}

type Decryptor = {
  lib: PdfLib;
  rc4: Rc4Lib;
  params: SecurityParams;
  fileKey: Uint8Array;
};

const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

/** Decrypts every string inside `value`, replacing them in place. */
async function decryptStrings(d: Decryptor, value: PDFObject, ref: PDFRef): Promise<PDFObject> {
  const { lib } = d;
  if (value instanceof lib.PDFString || value instanceof lib.PDFHexString) {
    const key = objectKey(d.rc4, d.params, d.fileKey, d.params.strings, ref.objectNumber, ref.generationNumber);
    const plain = await decryptBytes(d.rc4, d.params.strings, key, value.asBytes());
    return lib.PDFHexString.of(toHex(plain));
  }
  if (value instanceof lib.PDFArray) {
    for (let i = 0; i < value.size(); i++) value.set(i, await decryptStrings(d, value.get(i), ref));
    return value;
  }
  if (value instanceof lib.PDFDict) {
    // Signature /Contents are never encrypted (ISO 32000-2 §7.6.2).
    const isSignature = value.has(lib.PDFName.of("ByteRange"));
    for (const [name, entry] of value.entries()) {
      if (isSignature && name.asString() === "/Contents") continue;
      value.set(name, await decryptStrings(d, entry, ref));
    }
    return value;
  }
  return value;
}

function hasCryptFilter(lib: PdfLib, dict: PDFDict) {
  const filter = dict.lookup(lib.PDFName.of("Filter"));
  const names = filter instanceof lib.PDFArray ? filter.asArray() : [filter];
  return names.some((name) => name instanceof lib.PDFName && name.asString() === "/Crypt");
}

/** An object stream pdf-lib couldn't parse (it was encrypted) is kept as raw bytes. */
function asRawStream(lib: PdfLib, context: PDFContext, object: PDFObject) {
  if (!(object instanceof lib.PDFInvalidObject)) return undefined;
  const bytes = new Uint8Array(object.sizeInBytes());
  object.copyBytesInto(bytes, 0);
  try {
    const parsed = lib.PDFObjectParser.forBytes(bytes, context).parseObject();
    return parsed instanceof lib.PDFRawStream ? parsed : undefined;
  } catch {
    return undefined;
  }
}

async function decryptContext(d: Decryptor, context: PDFContext, signal?: AbortSignal) {
  const { lib } = d;
  const encryptRef = context.trailerInfo.Encrypt;
  const objectStreams: [PDFRef, PDFDict, Uint8Array][] = [];

  for (const [ref, object] of context.enumerateIndirectObjects()) {
    if (signal?.aborted) throw new UnlockError("aborted");
    if (encryptRef instanceof lib.PDFRef && ref === encryptRef) continue;

    const stream = object instanceof lib.PDFRawStream ? object : asRawStream(lib, context, object);
    if (!stream) {
      await decryptStrings(d, object, ref);
      continue;
    }

    await decryptStrings(d, stream.dict, ref);
    const type = stream.dict.lookup(lib.PDFName.of("Type"));
    const typeName = type instanceof lib.PDFName ? type.asString() : "";
    if (typeName === "/XRef") continue;
    // Per-stream crypt filters are rare and not supported.
    if (hasCryptFilter(lib, stream.dict)) throw new UnlockError("unsupported");

    let contents = stream.contents;
    if (!(typeName === "/Metadata" && !d.params.encryptMetadata)) {
      const key = objectKey(d.rc4, d.params, d.fileKey, d.params.streams, ref.objectNumber, ref.generationNumber);
      contents = await decryptBytes(d.rc4, d.params.streams, key, stream.contents);
    }
    if (typeName === "/ObjStm") {
      objectStreams.push([ref, stream.dict, contents]);
    } else {
      context.assign(ref, lib.PDFRawStream.of(stream.dict, contents));
    }
  }

  // Objects inside an object stream are covered by the stream's encryption, so
  // they are unpacked only after the loop and never decrypted twice.
  for (const [ref, dict, contents] of objectStreams) {
    context.delete(ref);
    try {
      await lib.PDFObjectStreamParser.forStream(lib.PDFRawStream.of(dict, contents)).parseIntoContext();
    } catch {
      throw new UnlockError("failed");
    }
  }
}

/**
 * Removes the security handler when `password` is the open or owner password.
 * An owner-only file (opens without a password) unlocks with "".
 */
export async function unlockPdf(
  source: ArrayBuffer,
  password: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<UnlockResult> {
  const throwIfAborted = () => {
    if (signal?.aborted) throw new UnlockError("aborted");
  };
  throwIfAborted();

  const [lib, rc4] = await loadLibs();
  const context = await parse(lib, new Uint8Array(source));
  throwIfAborted();

  const params = readSecurityParams(lib, context);
  const opensFreely = (await unlockKey(rc4, params, "")) !== null;
  const unlocked = (await unlockKey(rc4, params, password)) ?? (opensFreely ? await unlockKey(rc4, params, "") : null);
  if (!unlocked) throw new UnlockError("wrong-password");
  throwIfAborted();

  try {
    await decryptContext({ lib, rc4, params, fileKey: unlocked.key }, context, signal);
    context.trailerInfo.Encrypt = undefined;
    const bytes = await lib.PDFWriter.forContext(context, 50).serializeToBuffer();
    throwIfAborted();
    // Reload to prove the output is a readable, unencrypted PDF.
    const doc = await lib.PDFDocument.load(bytes, { updateMetadata: false });
    return { bytes, pageCount: doc.getPageCount(), hadOpenPassword: !opensFreely };
  } catch (error) {
    if (error instanceof UnlockError) throw error;
    throw new UnlockError("failed");
  }
}

/** True when the file opens without a password (it only carries restrictions). */
export async function opensWithoutPassword(source: ArrayBuffer): Promise<boolean> {
  const [lib, rc4] = await loadLibs();
  const context = await parse(lib, new Uint8Array(source));
  return (await unlockKey(rc4, readSecurityParams(lib, context), "")) !== null;
}
