import { PDFDict, PDFDocument, PDFName, PDFString, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makeRc4Pdf } from "@/test/fixtures/encrypted-pdf";
import { countRevisions, describeRemovals, hasMetadata, MetadataError, readMetadata, stripMetadata } from "./strip-metadata";

const XMP = '<x:xmpmeta xmlns:x="adobe:ns:meta/"><dc:creator>Jane Secret</dc:creator></x:xmpmeta>';
const buffer = (bytes: Uint8Array) => bytes.slice().buffer;
const latin1 = (bytes: Uint8Array) => new TextDecoder("latin1").decode(bytes);

/** A synthetic PDF carrying every kind of metadata the tool removes. */
async function makeTaggedPdf({ incremental = false } = {}) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([300, 300]);
  page.drawText("Visible body text", { x: 20, y: 150, font: await doc.embedFont(StandardFonts.Helvetica) });
  doc.setTitle("Merger plan");
  doc.setAuthor("Jane Secret");
  doc.setKeywords(["confidential"]);
  doc.setCreationDate(new Date("2024-03-01T10:00:00Z"));
  doc.context.lookup(doc.context.trailerInfo.Info, PDFDict).set(PDFName.of("Department"), PDFString.of("Legal"));
  const xmp = doc.context.stream(XMP, { Type: "Metadata", Subtype: "XML" });
  doc.catalog.set(PDFName.of("Metadata"), doc.context.register(xmp));
  page.node.set(PDFName.of("PieceInfo"), doc.context.obj({ Illustrator: { Private: "state" } }));
  doc.context.trailerInfo.ID = doc.context.obj([PDFString.of("abc"), PDFString.of("abc")]);
  let bytes = await doc.save({ useObjectStreams: false });
  if (incremental) {
    // Simulates an appended save, which leaves the previous version in the file.
    const tail = new TextEncoder().encode("\n%% later edit\nstartxref\n0\n%%EOF\n");
    const joined = new Uint8Array(bytes.length + tail.length);
    joined.set(bytes);
    joined.set(tail, bytes.length);
    bytes = joined;
  }
  return bytes;
}

describe("readMetadata", () => {
  it("lists information fields, XMP, ID, app data and revisions", async () => {
    const report = await readMetadata(buffer(await makeTaggedPdf({ incremental: true })));
    const byKey = Object.fromEntries(report.fields.map((field) => [field.key, field]));
    expect(byKey.Author?.value).toBe("Jane Secret");
    expect(byKey.Title?.value).toBe("Merger plan");
    expect(byKey.Department?.value).toBe("Legal");
    expect(byKey.CreationDate?.label).toBe("Created");
    expect(byKey.CreationDate?.value).toMatch(/2024/);
    expect(report).toMatchObject({ pageCount: 1, hasXmp: true, hasDocumentId: true, hasPieceInfo: true, revisions: 2 });
    expect(hasMetadata(report)).toBe(true);
    expect(describeRemovals(report)).toEqual(expect.arrayContaining(["Author", "XMP metadata", "Document ID", "Editing app data", "1 earlier saved version"]));
  });

  it("rejects encrypted and unreadable files", async () => {
    await expect(readMetadata(buffer(await makeRc4Pdf({ user: "a", owner: "b" })))).rejects.toMatchObject({ code: "encrypted" });
    await expect(readMetadata(buffer(new TextEncoder().encode("not a pdf")))).rejects.toBeInstanceOf(MetadataError);
  });
});

describe("stripMetadata", () => {
  it("removes all metadata and history but keeps the pages", async () => {
    const source = await makeTaggedPdf({ incremental: true });
    const result = await stripMetadata(buffer(source));
    const text = latin1(result.bytes);

    expect(result.pageCount).toBe(1);
    expect(result.removed).toContain("Author");
    expect(text).not.toMatch(/Jane Secret|Merger plan|Legal|confidential|Illustrator|xmpmeta/);
    expect(text).not.toMatch(/\/Info\b|\/Metadata\b|\/ID\b|\/PieceInfo\b|\/Producer\b|\/ModDate\b/);
    expect(countRevisions(result.bytes)).toBe(1);

    const report = await readMetadata(buffer(result.bytes));
    expect(hasMetadata(report)).toBe(false);
    const reloaded = await PDFDocument.load(result.bytes);
    expect(reloaded.getPageCount()).toBe(1);
    expect(reloaded.getPage(0).getSize()).toEqual({ width: 300, height: 300 });
  });

  it("stops when aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(stripMetadata(buffer(await makeTaggedPdf()), { signal: controller.signal })).rejects.toMatchObject({ code: "aborted" });
  });
});

describe("countRevisions", () => {
  it("does not count the extra end marker of a linearized file", () => {
    const bytes = new TextEncoder().encode("%PDF-1.7\n1 0 obj <</Linearized 1>> endobj\n%%EOF\n...\n%%EOF\n");
    expect(countRevisions(bytes)).toBe(1);
  });
});
