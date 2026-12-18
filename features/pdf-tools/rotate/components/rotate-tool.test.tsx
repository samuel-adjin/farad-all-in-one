import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makePdfFile } from "@/test/fixtures/pdf";
import { RotateTool } from "./rotate-tool";

// jsdom has no canvas, so previews are unavailable; the tool must still work.
vi.mock("@/features/pdf-tools/shared/utils/render-pdf-page", () => ({
  openPreviewDocument: () => Promise.reject(new Error("no canvas in jsdom")),
}));

// jsdom lacks object URLs.
URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

async function setup(file: File) {
  const user = userEvent.setup();
  const view = render(<RotateTool />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  await user.upload(input, file);
  return { user, ...view };
}

/** The "N of M pages rotated" counter, whose numbers sit in their own spans. */
const counter = () =>
  screen.getByText((_, el) => el?.tagName === "SPAN" && /^\d+ of \d+ pages rotated$/.test(el.textContent ?? ""));

describe("RotateTool", () => {
  it("starts with an accessible file chooser", () => {
    render(<RotateTool />);
    expect(screen.getByRole("button", { name: "Choose file" })).toBeInTheDocument();
  });

  it("does not save until a page is rotated", async () => {
    const { user } = await setup(await makePdfFile("scan.pdf", 2));
    await screen.findByText(/2 pages ·/);
    const save = screen.getByRole("button", { name: "Save rotated PDF" });
    expect(save).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("Rotate at least 1 page")).toBeInTheDocument();
    await user.click(save);
    expect(screen.queryByRole("heading", { name: /ready/ })).not.toBeInTheDocument();
  });

  it("rotates pages with the keyboard, announces changes and downloads the result", async () => {
    const { user } = await setup(await makePdfFile("scan.pdf", 3));
    await screen.findByText(/3 pages ·/);

    screen.getByRole("button", { name: "Rotate page 2 right" }).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("Page 2 rotated to 90°.");
    await user.click(screen.getByRole("button", { name: "Rotate page 1 left" }));
    expect(screen.getByRole("status")).toHaveTextContent("Page 1 rotated to 270°.");
    expect(counter()).toHaveTextContent("2 of 3 pages rotated");

    await user.click(screen.getByRole("button", { name: "All right" }));
    expect(counter()).toHaveTextContent("2 of 3 pages rotated");
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(counter()).toHaveTextContent("0 of 3 pages rotated");

    await user.click(screen.getByRole("button", { name: "All left" }));
    await user.click(screen.getByRole("button", { name: "Save rotated PDF" }));
    expect(await screen.findByRole("heading", { name: "Your rotated PDF is ready" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Download scan-rotated.pdf" })).toHaveAttribute("download", "scan-rotated.pdf");
  });

  it("rejects non-PDFs and explains password-protected files", async () => {
    await setup(makeFakePdfFile("fake.pdf"));
    expect(await screen.findByRole("alert")).toHaveTextContent("isn’t a PDF");
    await setup(await makeEncryptedPdfFile("locked.pdf"));
    expect(await screen.findByText(/locked\.pdf is password-protected/)).toBeInTheDocument();
  });
});
