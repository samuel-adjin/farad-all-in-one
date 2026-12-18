import { PDFDocument, degrees } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makeEncryptedPdfFile } from "@/test/fixtures/pdf";
import { RotateError, rotatePdf } from "./rotate-pdf";
import type { Rotations } from "./rotation";

async function pdf(pages: number, existing: Record<number, number> = {}) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) {
    const page = doc.addPage([200 + i, 300]);
    const angle = existing[i];
    if (angle !== undefined) page.setRotation(degrees(angle));
  }
  return (await doc.save()).slice().buffer;
}

const angles = async (bytes: Uint8Array) =>
  (await PDFDocument.load(bytes)).getPages().map((page) => page.getRotation().angle);

describe("rotatePdf", () => {
  it("sets /Rotate on changed pages only and keeps page order and size", async () => {
    const progress: number[] = [];
    const rotations: Rotations = new Map([
      [0, 90],
      [2, 270],
    ]);
    const out = await rotatePdf(await pdf(3), rotations, { onProgress: (p) => progress.push(p.pagesDone) });
    expect(await angles(out)).toEqual([90, 0, 270]);
    const widths = (await PDFDocument.load(out)).getPages().map((p) => p.getWidth());
    expect(widths).toEqual([200, 201, 202]);
    expect(progress).toEqual([1, 2]);
  });

  it("adds to a page's existing rotation", async () => {
    const out = await rotatePdf(await pdf(2, { 0: 90, 1: 270 }), new Map([[0, 270], [1, 180]]));
    expect(await angles(out)).toEqual([0, 90]);
  });

  it("stops when aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(rotatePdf(await pdf(1), new Map([[0, 90]]), { signal: controller.signal })).rejects.toMatchObject({
      code: "aborted",
    });
  });

  it("rejects encrypted and unreadable input, and pages out of range", async () => {
    const encrypted = await (await makeEncryptedPdfFile("e.pdf")).arrayBuffer();
    await expect(rotatePdf(encrypted, new Map([[0, 90]]))).rejects.toMatchObject({ code: "encrypted" });
    await expect(rotatePdf(new TextEncoder().encode("nope").buffer, new Map([[0, 90]]))).rejects.toBeInstanceOf(
      RotateError,
    );
    await expect(rotatePdf(await pdf(1), new Map([[4, 90]]))).rejects.toMatchObject({ code: "unreadable" });
  });
});
