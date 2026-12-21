import { PDFDocument, degrees } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makeFormPdf } from "@/test/fixtures/pdf";
import { describePageSize, readPdfInfo, readPdfVersion } from "./read-pdf-info";

const asFile = (bytes: Uint8Array, name = "doc.pdf") => new File([bytes.slice().buffer], name, { type: "application/pdf" });

describe("describePageSize", () => {
  it("names common sizes with orientation", () => {
    expect(describePageSize(595.28, 841.89)).toBe("A4 portrait · 210 × 297 mm");
    expect(describePageSize(792, 612)).toBe("Letter landscape · 279 × 216 mm");
  });
  it("falls back to millimetres for other sizes", () => {
    expect(describePageSize(300, 300)).toBe("106 × 106 mm");
  });
});

describe("readPdfVersion", () => {
  it("reads the header version", () => {
    expect(readPdfVersion(new TextEncoder().encode("%PDF-1.7\n%..."))).toBe("1.7");
    expect(readPdfVersion(new TextEncoder().encode("hello"))).toBeNull();
  });
});

describe("readPdfInfo", () => {
  it("reports pages grouped by size, metadata and form fields", async () => {
    const doc = await PDFDocument.create();
    doc.addPage([595.28, 841.89]);
    doc.addPage([595.28, 841.89]);
    doc.addPage([612, 792]).setRotation(degrees(90));
    doc.setTitle("Quarterly report");
    doc.setAuthor("Finance team");
    const info = await readPdfInfo(asFile(await doc.save()));

    expect(info.encrypted).toBe(false);
    expect(info.pageCount).toBe(3);
    expect(info.pageSizes).toEqual([
      expect.objectContaining({ label: "A4 portrait · 210 × 297 mm", pages: 2 }),
      expect.objectContaining({ label: "Letter landscape · 279 × 216 mm", pages: 1 }),
    ]);
    expect(info.metadata).toEqual(
      expect.arrayContaining([
        { label: "Title", value: "Quarterly report" },
        { label: "Author", value: "Finance team" },
      ]),
    );
    expect(info.formFields).toBe(0);

    const form = await readPdfInfo(asFile(await makeFormPdf()));
    expect(form.formFields).toBeGreaterThan(0);
  });

  it("reports only basic facts for password-protected files", async () => {
    const info = await readPdfInfo(await makeEncryptedPdfFile("locked.pdf"));
    expect(info).toMatchObject({ encrypted: true });
    expect(info.pageCount).toBeUndefined();
  });

  it("rejects files that aren't PDFs", async () => {
    await expect(readPdfInfo(makeFakePdfFile())).rejects.toMatchObject({ code: "not-pdf" });
  });
});
