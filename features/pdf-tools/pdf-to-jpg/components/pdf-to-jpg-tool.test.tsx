import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makePdfFile } from "@/test/fixtures/pdf";
import { PdfToJpgTool } from "./pdf-to-jpg-tool";

// jsdom has no canvas, so rendering is stubbed with one JPEG blob per page.
vi.mock("@/features/pdf-tools/shared/utils/render-pdf-page", () => ({
  openRasterDocument: () =>
    Promise.resolve({
      pageCount: 2,
      getPageSize: () => Promise.resolve({ width: 200, height: 200 }),
      renderPageJpeg: () => Promise.resolve({ jpeg: new Blob(["jpeg"], { type: "image/jpeg" }), width: 200, height: 200 }),
      destroy: () => undefined,
    }),
}));

URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

async function setup(file: File) {
  const user = userEvent.setup();
  const view = render(<PdfToJpgTool />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  await user.upload(input, file);
  return { user, ...view };
}

describe("PdfToJpgTool", () => {
  it("converts every page and offers one download per image", async () => {
    const { user } = await setup(await makePdfFile("report.pdf", 2));
    await screen.findByText(/2 pages ·/);
    await user.click(screen.getByRole("radio", { name: /High/ }));
    await user.click(screen.getByRole("button", { name: "Convert to JPG" }));

    expect(await screen.findByRole("heading", { name: "Your 2 images are ready" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Download report-page-1.jpg" })).toHaveAttribute("download", "report-page-1.jpg");
    expect(screen.getByRole("link", { name: "Download report-page-2.jpg" })).toBeInTheDocument();
  });

  it("rejects non-PDFs and explains password-protected files", async () => {
    await setup(makeFakePdfFile("fake.pdf"));
    expect(await screen.findByRole("alert")).toHaveTextContent("isn’t a PDF");
    await setup(await makeEncryptedPdfFile("locked.pdf"));
    expect(await screen.findByText(/locked\.pdf is password-protected/)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Convert to JPG" }).at(-1)).toHaveAttribute("aria-disabled", "true");
  });
});
