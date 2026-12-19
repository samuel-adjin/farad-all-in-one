/**
 * Browser-side password protection. pdf-lib re-saves the file, then
 * pdf-encrypt-lite adds a standard RC4 128-bit security handler. Both load
 * lazily so they only download once a user protects a file.
 */

import { loadDocument } from "@/features/pdf-tools/shared/utils/pdf-document";
import type { ProtectOptions } from "./protect-options";

export class ProtectError extends Error {
  constructor(readonly code: "encrypted" | "unreadable" | "aborted" | "bad-password" | "failed") {
    super(code);
    this.name = "ProtectError";
  }
}

/**
 * Without an owner password, a random one is used so the open password
 * doesn't double as the owner password.
 */
function randomOwnerPassword() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function protectPdf(
  source: ArrayBuffer,
  options: ProtectOptions,
  { signal }: { signal?: AbortSignal } = {},
): Promise<Uint8Array> {
  const throwIfAborted = () => {
    if (signal?.aborted) throw new ProtectError("aborted");
  };
  throwIfAborted();

  const loaded = await loadDocument(source);
  if (loaded.status !== "ready") throw new ProtectError(loaded.status);
  throwIfAborted();

  const [{ encryptPDF, PasswordEncodingError }, saved] = await Promise.all([
    import("@pdfsmaller/pdf-encrypt-lite"),
    loaded.doc.save({ useObjectStreams: false }),
  ]);
  throwIfAborted();

  const owner = options.ownerPassword !== "";
  // Permissions mean nothing without an owner password: anyone who opens the
  // file could lift them. They are applied only alongside one.
  const allow = owner ? options.allow : { printing: true, copying: true, modifying: true };

  try {
    const bytes = await encryptPDF(saved, options.password, {
      ownerPassword: owner ? options.ownerPassword : randomOwnerPassword(),
      allowPrinting: allow.printing,
      allowHighQualityPrint: allow.printing,
      allowCopying: allow.copying,
      allowModifying: allow.modifying,
      allowAnnotating: allow.modifying,
      allowFillingForms: allow.modifying,
      allowAssembly: allow.modifying,
      // Kept on so screen readers can still read a protected file.
      allowExtraction: true,
    });
    throwIfAborted();
    return bytes;
  } catch (error) {
    if (error instanceof ProtectError) throw error;
    if (error instanceof PasswordEncodingError) throw new ProtectError("bad-password");
    throw new ProtectError("failed");
  }
}
