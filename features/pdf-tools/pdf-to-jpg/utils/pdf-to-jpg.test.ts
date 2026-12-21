import { beforeEach, describe, expect, it, vi } from "vitest";
import { PdfToJpgError, convertPdfToJpg } from "./pdf-to-jpg";

const destroy = vi.fn();
const renderPageJpeg = vi.fn();
let openFails = false;

vi.mock("@/features/pdf-tools/shared/utils/render-pdf-page", () => ({
  openRasterDocument: () =>
    openFails
      ? Promise.reject(new Error("bad pdf"))
      : Promise.resolve({
          pageCount: 3,
          getPageSize: () => Promise.resolve({ width: 612, height: 792 }),
          renderPageJpeg,
          destroy,
        }),
}));

beforeEach(() => {
  openFails = false;
  destroy.mockClear();
  renderPageJpeg.mockReset();
  renderPageJpeg.mockImplementation((pageIndex: number) =>
    Promise.resolve({ jpeg: new Blob([`page ${pageIndex}`], { type: "image/jpeg" }), width: 612, height: 792 }),
  );
});

describe("convertPdfToJpg", () => {
  it("renders every page at the requested DPI and reports progress", async () => {
    const onProgress = vi.fn();
    const pages = await convertPdfToJpg(new Blob(), { dpi: 144, quality: 0.8, onProgress });
    expect(pages.map((page) => page.pageIndex)).toEqual([0, 1, 2]);
    expect(renderPageJpeg).toHaveBeenCalledWith(0, 2, 0.8, undefined);
    expect(onProgress).toHaveBeenLastCalledWith({ pagesDone: 3, pagesTotal: 3 });
    expect(destroy).toHaveBeenCalledOnce();
  });

  it("stops when cancelled and still releases the document", async () => {
    const controller = new AbortController();
    renderPageJpeg.mockImplementationOnce(() => {
      controller.abort();
      return Promise.resolve({ jpeg: new Blob(), width: 1, height: 1 });
    });
    await expect(convertPdfToJpg(new Blob(), { dpi: 72, quality: 0.8, signal: controller.signal })).rejects.toEqual(
      new PdfToJpgError("aborted"),
    );
    expect(renderPageJpeg).toHaveBeenCalledOnce();
    expect(destroy).toHaveBeenCalledOnce();
  });

  it("reports unreadable files and failed pages", async () => {
    openFails = true;
    await expect(convertPdfToJpg(new Blob(), { dpi: 72, quality: 0.8 })).rejects.toMatchObject({ code: "unreadable" });
    openFails = false;
    renderPageJpeg.mockRejectedValueOnce(new Error("render failed"));
    await expect(convertPdfToJpg(new Blob(), { dpi: 72, quality: 0.8 })).rejects.toMatchObject({ code: "unreadable" });
    expect(destroy).toHaveBeenCalledOnce();
  });
});
