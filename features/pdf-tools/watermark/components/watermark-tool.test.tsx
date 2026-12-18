import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makePdfFile, makePngFile } from "@/test/fixtures/pdf";
import { WatermarkTool } from "./watermark-tool";

// jsdom has no canvas, so previews are unavailable; the tool must still work.
vi.mock("@/features/pdf-tools/shared/utils/render-pdf-page", () => ({
  openPreviewDocument: () => Promise.reject(new Error("no canvas in jsdom")),
}));

URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

async function setup(file: File) {
  const user = userEvent.setup();
  const view = render(<WatermarkTool />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  await user.upload(input, file);
  return { user, ...view };
}

describe("WatermarkTool", () => {
  it("starts with an accessible file chooser", () => {
    render(<WatermarkTool />);
    expect(screen.getByRole("button", { name: "Choose file" })).toBeInTheDocument();
  });

  it("blocks saving while text is empty, then saves", async () => {
    const { user } = await setup(await makePdfFile("brief.pdf", 2));
    await screen.findByText(/2 pages ·/);
    const save = screen.getByRole("button", { name: "Add watermark" });

    await user.clear(screen.getByLabelText("Text"));
    expect(screen.getByText("Enter the text to stamp.")).toBeInTheDocument();
    expect(save).toHaveAttribute("aria-disabled", "true");
    await user.click(save);
    expect(screen.queryByRole("heading", { name: /ready/ })).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("Text"), "DRAFT");
    expect(save).toHaveAttribute("aria-disabled", "false");
    await user.click(save);
    expect(await screen.findByRole("heading", { name: "Your watermarked PDF is ready" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Download brief-watermarked.pdf" })).toHaveAttribute(
      "download",
      "brief-watermarked.pdf",
    );
  });

  it("switches to a logo, rejects non-images by content and accepts a PNG", async () => {
    const { user } = await setup(await makePdfFile("brief.pdf", 1));
    await screen.findByText(/1 page ·/);

    await user.click(screen.getByRole("radio", { name: /Logo/ }));
    expect(screen.getByRole("status")).toHaveTextContent("Logo watermark selected.");
    expect(screen.getByText("Choose a PNG or JPG logo.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add watermark" })).toHaveAttribute("aria-disabled", "true");

    const logoInput = screen.getByLabelText("Logo image");
    await user.upload(logoInput, new File(["not an image"], "logo.png", { type: "image/png" }));
    expect(await screen.findByText("logo.png isn’t a PNG or JPG image.")).toBeInTheDocument();

    await user.upload(logoInput, makePngFile("mark.png"));
    expect(await screen.findByRole("button", { name: "Remove logo mark.png" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add watermark" })).toHaveAttribute("aria-disabled", "false");
  });

  it("changes layout with the keyboard", async () => {
    const { user } = await setup(await makePdfFile("brief.pdf", 1));
    await screen.findByText(/1 page ·/);
    screen.getByRole("radio", { name: "Once, centred" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Repeated pattern" })).toBeChecked();
  });

  it("rejects non-PDFs and explains password-protected files", async () => {
    await setup(makeFakePdfFile("fake.pdf"));
    expect(await screen.findByRole("alert")).toHaveTextContent("isn’t a PDF");
    await setup(await makeEncryptedPdfFile("locked.pdf"));
    expect(await screen.findByText(/locked\.pdf is password-protected/)).toBeInTheDocument();
  });
});
