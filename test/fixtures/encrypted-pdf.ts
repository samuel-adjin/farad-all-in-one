/**
 * Builds synthetic password-protected PDFs for the unlock tests. RC4 files
 * come from pdf-encrypt-lite (the library Protect uses); AES-128 (R4) and
 * AES-256 (R6) files are encrypted here, because no installed library writes
 * them. Tests confirm these fixtures open in pdf.js, so they don't only agree
 * with our own decryptor.
 */

import { deflateSync } from "node:zlib";
import * as rc4 from "@pdfsmaller/pdf-encrypt-lite";
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFParser,
  PDFRawStream,
  PDFString,
  PDFWriter,
  StandardFonts,
  type PDFContext,
  type PDFObject,
  type PDFRef,
} from "pdf-lib";
import {
  aesEncryptNoPad,
  concat,
  hardenedHash,
  int32le,
  legacyFileKey,
  pad,
  PADDING,
  objectKey,
  type SecurityParams,
} from "@/features/pdf-tools/unlock/utils/pdf-security";

export const FIXTURE_TEXT = "Quarterly figures";
export const FIXTURE_TITLE = "Synthetic report";

type Passwords = { user: string; owner: string };

/** A small PDF with a title and a line of text, so string and stream decryption can be checked. */
export async function makeTextPdf(pages = 2, { objectStreams = false } = {}) {
  const doc = await PDFDocument.create();
  doc.setTitle(FIXTURE_TITLE);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < pages; i++) doc.addPage([300, 200]).drawText(FIXTURE_TEXT, { x: 20, y: 100, size: 14, font });
  return doc.save({ useObjectStreams: objectStreams });
}

export async function makeRc4Pdf({ user, owner }: Passwords, pages = 2) {
  return rc4.encryptPDF(await makeTextPdf(pages), user, { ownerPassword: owner, allowPrinting: false });
}

const random = (length: number) => crypto.getRandomValues(new Uint8Array(length));
const hex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

async function aesEncrypt(key: Uint8Array, data: Uint8Array) {
  const iv = random(16);
  const cryptoKey = await crypto.subtle.importKey("raw", key.slice(), { name: "AES-CBC" }, false, ["encrypt"]);
  return concat(iv, new Uint8Array(await crypto.subtle.encrypt({ name: "AES-CBC", iv }, cryptoKey, data.slice())));
}

const legacyPassword = (password: string) => rc4.encodePasswordLegacy(password);
const modernPassword = (password: string) => new TextEncoder().encode(password);

/** Algorithm 3 (R3/R4 owner entry). */
function ownerEntry({ user, owner }: Passwords) {
  let hash = rc4.md5(pad(legacyPassword(owner || user)));
  for (let i = 0; i < 50; i++) hash = rc4.md5(hash);
  let out: Uint8Array = pad(legacyPassword(user));
  for (let i = 0; i <= 19; i++) out = new rc4.RC4(hash.map((byte) => byte ^ i)).process(out);
  return out;
}

async function securityFor(revision: 4 | 6, passwords: Passwords, fileId: Uint8Array) {
  const permissions = -4;
  const base = { revision, keyLength: 16, permissions, fileId, encryptMetadata: true, streams: "aes", strings: "aes" } as const;

  if (revision === 4) {
    const owner = ownerEntry(passwords);
    const params: SecurityParams = { ...base, owner, user: new Uint8Array(32) };
    const key = legacyFileKey(rc4, params, legacyPassword(passwords.user));
    let check = new rc4.RC4(key).process(rc4.md5(concat(PADDING, fileId)));
    for (let i = 1; i <= 19; i++) check = new rc4.RC4(key.map((byte) => byte ^ i)).process(check);
    const user = concat(check, random(16));
    return { key, params: { ...params, user }, entries: { O: owner, U: user } };
  }

  const key = random(32);
  const zero = new Uint8Array(16);
  const [uValidation, uKey, oValidation, oKey] = [random(8), random(8), random(8), random(8)];
  const userPw = modernPassword(passwords.user);
  const ownerPw = modernPassword(passwords.owner);
  const user = concat(await hardenedHash(userPw, uValidation, new Uint8Array()), uValidation, uKey);
  const userKey = await aesEncryptNoPad(await hardenedHash(userPw, uKey, new Uint8Array()), zero, key);
  const owner = concat(await hardenedHash(ownerPw, oValidation, user), oValidation, oKey);
  const ownerKey = await aesEncryptNoPad(await hardenedHash(ownerPw, oKey, user), zero, key);
  const permsBlock = concat(int32le(permissions), Uint8Array.of(0xff, 0xff, 0xff, 0xff, 0x54, 0x61, 0x64, 0x62), random(4));
  const perms = await aesEncryptNoPad(key, zero, permsBlock);
  const params: SecurityParams = { ...base, owner, user, ownerKey, userKey };
  return { key, params, entries: { O: owner, U: user, OE: ownerKey, UE: userKey, Perms: perms } };
}

async function encryptValue(value: PDFObject, encrypt: (bytes: Uint8Array) => Promise<Uint8Array>): Promise<PDFObject> {
  if (value instanceof PDFString || value instanceof PDFHexString) return PDFHexString.of(hex(await encrypt(value.asBytes())));
  if (value instanceof PDFArray) {
    for (let i = 0; i < value.size(); i++) value.set(i, await encryptValue(value.get(i), encrypt));
  } else if (value instanceof PDFDict) {
    for (const [name, entry] of value.entries()) value.set(name, await encryptValue(entry, encrypt));
  }
  return value;
}

/**
 * Moves every plain dictionary into one Flate-compressed object stream, as
 * Acrobat does. Their strings stay unencrypted: the stream covers them.
 */
function packObjectStream(context: PDFContext) {
  const packed = context.enumerateIndirectObjects().filter(([, object]) => object instanceof PDFDict);
  const bodies = packed.map(([, object]) => `${object.toString()}\n`);
  let offset = 0;
  const header = packed
    .map(([ref], i) => {
      const entry = `${ref.objectNumber} ${offset}`;
      offset += new TextEncoder().encode(bodies[i]).length;
      return entry;
    })
    .join(" ") + "\n";
  const first = new TextEncoder().encode(header).length;
  const contents = new Uint8Array(deflateSync(new TextEncoder().encode(header + bodies.join(""))));
  for (const [ref] of packed) context.delete(ref);
  const dict = context.obj({ Type: PDFName.of("ObjStm"), N: packed.length, First: first, Filter: PDFName.of("FlateDecode") });
  context.register(PDFRawStream.of(dict, contents));
}

async function encryptContext(context: PDFContext, revision: 4 | 6, key: Uint8Array, params: SecurityParams) {
  const objects: [PDFRef, PDFObject][] = context.enumerateIndirectObjects();
  for (const [ref, object] of objects) {
    const objKey = objectKey(rc4, params, key, "aes", ref.objectNumber, ref.generationNumber);
    const encrypt = (bytes: Uint8Array) => aesEncrypt(revision === 6 ? key : objKey, bytes);
    if (object instanceof PDFRawStream) {
      await encryptValue(object.dict, encrypt);
      context.assign(ref, PDFRawStream.of(object.dict, await encrypt(object.contents)));
    } else {
      await encryptValue(object, encrypt);
    }
  }
}

export async function makeAesPdf(revision: 4 | 6, passwords: Passwords, pages = 2, { objectStreams = false } = {}) {
  const context = await PDFParser.forBytesWithOptions(await makeTextPdf(pages)).parseDocument();
  if (objectStreams) packObjectStream(context);
  const fileId = random(16);
  const { key, params, entries } = await securityFor(revision, passwords, fileId);
  await encryptContext(context, revision, key, params);

  const strings = Object.fromEntries(Object.entries(entries).map(([name, bytes]) => [name, PDFHexString.of(hex(bytes))]));
  const filter = revision === 4 ? { CFM: PDFName.of("AESV2"), Length: 16 } : { CFM: PDFName.of("AESV3"), Length: 32 };
  const encrypt = context.obj({
    Filter: PDFName.of("Standard"),
    V: revision === 4 ? 4 : 5,
    R: revision,
    Length: revision === 4 ? 128 : 256,
    P: params.permissions,
    CF: { StdCF: { ...filter, AuthEvent: PDFName.of("DocOpen") } },
    StmF: PDFName.of("StdCF"),
    StrF: PDFName.of("StdCF"),
    ...strings,
  });
  context.trailerInfo.Encrypt = context.register(encrypt);
  context.trailerInfo.ID = context.obj([PDFHexString.of(hex(fileId)), PDFHexString.of(hex(fileId))]);
  return PDFWriter.forContext(context, 50).serializeToBuffer();
}
