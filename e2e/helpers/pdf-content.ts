import { inflateSync } from "node:zlib";
import { PDFArray, PDFDocument, PDFName, PDFRawStream } from "pdf-lib";

/** The first page's content streams, decompressed and joined, for checking what was drawn. */
export async function pageContent(bytes: Buffer) {
  const doc = await PDFDocument.load(bytes);
  const page = doc.getPage(0);
  const contents = page.node.Contents();
  const refs = contents instanceof PDFArray ? contents.asArray() : contents ? [contents] : [];
  return refs
    .map((ref) => {
      const stream = doc.context.lookup(ref);
      if (!(stream instanceof PDFRawStream)) return "";
      const flate = stream.dict.get(PDFName.of("Filter"))?.toString() === "/FlateDecode";
      return Buffer.from(flate ? inflateSync(stream.contents) : stream.contents).toString("latin1");
    })
    .join("\n");
}

export const hex = (text: string) => Buffer.from(text, "latin1").toString("hex").toUpperCase();
