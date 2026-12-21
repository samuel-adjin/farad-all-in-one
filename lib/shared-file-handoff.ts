/**
 * Passes a file shared from another app to the tool the user picks next.
 * Held in memory only, for one client-side navigation; never persisted.
 */

let pending: File | null = null;

export function setSharedFile(file: File | null): void {
  pending = file;
}

/** Whether a file matches an <input accept> string, e.g. "application/pdf,.pdf" or "image/*". */
export function matchesAccept(file: Pick<File, "name" | "type">, accept?: string): boolean {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean)
    .some((token) => {
      if (token.startsWith(".")) return name.endsWith(token);
      if (token.endsWith("/*")) return type.startsWith(token.slice(0, -1));
      return type === token;
    });
}

/** Takes the pending file if this picker accepts it; it can only be taken once. */
export function takeSharedFile(accept?: string): File | null {
  if (!pending || !matchesAccept(pending, accept)) return null;
  const file = pending;
  pending = null;
  return file;
}
