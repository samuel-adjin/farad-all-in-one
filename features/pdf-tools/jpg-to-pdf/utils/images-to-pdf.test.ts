import { PDFDocument } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import { TINY_PNG } from "@/test/fixtures/pdf";
import { makeJpeg } from "@/test/fixtures/images";
import { ImagesToPdfError, imagesToPdf, outputFileName, type SourceImage } from "./images-to-pdf";

const jpg = (width: number, height: number, rotation: SourceImage["rotation"] = 0): SourceImage => ({
  bytes: makeJpeg({ width, height }).slice().buffer,
  format: "jpg",
  rotation,
});
const png: SourceImage = { bytes: TINY_PNG.slice().buffer, format: "png", rotation: 0 };

describe("imagesToPdf", () => {
  it("makes one page per image, in order, sized to each image", async () => {
    const onProgress = vi.fn();
    const bytes = await imagesToPdf([jpg(960, 480), png, jpg(96, 192)], { pageSize: "fit", margin: "none", onProgress });
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPages().map((page) => [page.getWidth(), page.getHeight()])).toEqual([
      [720, 360],
      [0.75, 0.75],
      [72, 144],
    ]);
    expect(onProgress).toHaveBeenLastCalledWith({ imagesDone: 3, imagesTotal: 3 });
  });

  it("applies EXIF rotation so sideways photos come out upright", async () => {
    const bytes = await imagesToPdf([jpg(960, 480, 90)], { pageSize: "fit", margin: "none" });
    const [page] = (await PDFDocument.load(bytes)).getPages();
    expect([page?.getWidth(), page?.getHeight()]).toEqual([360, 720]);
  });

  it("uses paper sizes when asked", async () => {
    const bytes = await imagesToPdf([jpg(400, 300), jpg(300, 400)], { pageSize: "letter", margin: "small" });
    const pages = (await PDFDocument.load(bytes)).getPages();
    expect(pages.map((page) => [page.getWidth(), page.getHeight()])).toEqual([
      [792, 612],
      [612, 792],
    ]);
  });

  it("names the image that cannot be embedded", async () => {
    const broken: SourceImage = { bytes: new Uint8Array([0xff, 0xd8, 0xff, 0x00]).buffer, format: "jpg", rotation: 0 };
    await expect(imagesToPdf([png, broken], { pageSize: "fit", margin: "none" })).rejects.toEqual(
      new ImagesToPdfError("unreadable", 1),
    );
  });

  it("stops when cancelled", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      imagesToPdf([png], { pageSize: "fit", margin: "none", signal: controller.signal }),
    ).rejects.toMatchObject({ code: "aborted" });
  });
});

describe("outputFileName", () => {
  it("uses the first image's name", () => {
    expect(outputFileName("holiday.JPEG")).toBe("holiday.pdf");
    expect(outputFileName(undefined)).toBe("images.pdf");
  });
});
