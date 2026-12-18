import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makePdfFile } from "@/test/fixtures/pdf";
import { SplitTool } from "./split-tool";

// jsdom has no canvas, so previews are unavailable; the tool must still work.
vi.mock("@/features/pdf-tools/shared/utils/render-pdf-page", () => ({
  openPreviewDocument: () => Promise.reject(new Error("no canvas in jsdom")),
}));

// jsdom lacks object URLs.
URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

async function setup(file: File) {
  const user = userEvent.setup();
  const view = render(<SplitTool />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  await user.upload(input, file);
  return { user, ...view };
}

describe("SplitTool", () => {
  it("starts with an accessible file chooser", () => {
    render(<SplitTool />);
    expect(screen.getByRole("button", { name: "Choose file" })).toBeInTheDocument();
  });

  it("splits by ranges into one download per range", async () => {
    const { user } = await setup(await makePdfFile("report.pdf", 6));
    await screen.findByText(/6 pages ·/);
    const button = screen.getByRole("button", { name: "Split PDF" });
    expect(button).toHaveAttribute("aria-disabled", "true");

    await user.type(screen.getByLabelText("Pages to extract"), "1-2, 5-");
    expect(screen.getByText("2 files: pages 1–2, 5–6")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Split into 2 files" }));

    expect(await screen.findByRole("heading", { name: "2 PDFs are ready" })).toHaveFocus();
    const list = screen.getByRole("list", { name: "Split files" });
    expect(within(list).getByRole("link", { name: "Download report-pages-1-2.pdf" })).toHaveAttribute(
      "download",
      "report-pages-1-2.pdf",
    );
    expect(within(list).getByRole("link", { name: "Download report-pages-5-6.pdf" })).toBeInTheDocument();
  });

  it("explains invalid ranges and does not split", async () => {
    const { user } = await setup(await makePdfFile("a.pdf", 3));
    await screen.findByText(/3 pages ·/);
    const input = screen.getByLabelText("Pages to extract");
    await user.type(input, "2-9");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(/goes past the last page/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Split PDF" }));
    expect(screen.queryByRole("heading", { name: /ready/ })).not.toBeInTheDocument();
  });

  it("splits every page and picks pages with the keyboard", async () => {
    const { user } = await setup(await makePdfFile("a.pdf", 3));
    await screen.findByText(/3 pages ·/);

    await user.click(screen.getByRole("radio", { name: /Every page/ }));
    expect(screen.getByRole("button", { name: "Split into 3 files" })).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /Pick pages/ }));
    screen.getByRole("checkbox", { name: "Select page 3" }).focus();
    await user.keyboard(" ");
    expect(screen.getByRole("status")).toHaveTextContent("Page 3 selected. 1 selected.");
    await user.click(screen.getByRole("button", { name: "Extract 1 page" }));
    expect(await screen.findByRole("link", { name: "Download a-page-3.pdf" })).toBeInTheDocument();
  });

  it("rejects non-PDFs and explains password-protected files", async () => {
    await setup(makeFakePdfFile("fake.pdf"));
    expect(await screen.findByRole("alert")).toHaveTextContent("isn’t a PDF");
    await setup(await makeEncryptedPdfFile("locked.pdf"));
    expect(await screen.findByText(/locked\.pdf is password-protected/)).toBeInTheDocument();
  });
});
