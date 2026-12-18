import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makePdfFile } from "@/test/fixtures/pdf";
import { PageNumbersTool } from "./page-numbers-tool";

// jsdom has no canvas, so previews are unavailable; the tool must still work.
vi.mock("@/features/pdf-tools/shared/utils/render-pdf-page", () => ({
  openPreviewDocument: () => Promise.reject(new Error("no canvas in jsdom")),
}));

URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

async function setup(file: File) {
  const user = userEvent.setup();
  const view = render(<PageNumbersTool />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  await user.upload(input, file);
  return { user, ...view };
}

describe("PageNumbersTool", () => {
  it("starts with an accessible file chooser", () => {
    render(<PageNumbersTool />);
    expect(screen.getByRole("button", { name: "Choose file" })).toBeInTheDocument();
  });

  it("switches to Bates, moves the default position and previews the label", async () => {
    const { user } = await setup(await makePdfFile("brief.pdf", 3));
    await screen.findByText(/3 pages ·/);
    expect(screen.getByRole("radio", { name: "Bottom centre" })).toBeChecked();

    await user.click(screen.getByRole("radio", { name: /Bates/ }));
    expect(screen.getByRole("status")).toHaveTextContent("Bates numbering selected.");
    expect(screen.getByRole("radio", { name: "Bottom right" })).toBeChecked();
    await user.type(screen.getByLabelText("Prefix"), "ACME");
    expect(screen.getByText("ACME000001", { selector: "figcaption span" })).toBeInTheDocument();
  });

  it("moves the position with arrow keys", async () => {
    const { user } = await setup(await makePdfFile("brief.pdf", 1));
    await screen.findByText(/1 page ·/);
    screen.getByRole("radio", { name: "Bottom centre" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Bottom right" })).toBeChecked();
  });

  it("blocks saving while settings are invalid, then saves", async () => {
    const { user } = await setup(await makePdfFile("brief.pdf", 2));
    await screen.findByText(/2 pages ·/);
    const save = screen.getByRole("button", { name: "Add page numbers" });

    await user.clear(screen.getByLabelText("To page"));
    await user.type(screen.getByLabelText("To page"), "5");
    expect(screen.getByRole("alert")).toHaveTextContent("Choose pages between 1 and 2");
    expect(save).toHaveAttribute("aria-disabled", "true");
    await user.click(save);
    expect(screen.queryByRole("heading", { name: /ready/ })).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText("To page"));
    await user.type(screen.getByLabelText("To page"), "2");
    expect(save).toHaveAttribute("aria-disabled", "false");
    await user.click(save);
    expect(await screen.findByRole("heading", { name: "Your numbered PDF is ready" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Download brief-numbered.pdf" })).toHaveAttribute("download", "brief-numbered.pdf");
  });

  it("rejects non-PDFs and explains password-protected files", async () => {
    await setup(makeFakePdfFile("fake.pdf"));
    expect(await screen.findByRole("alert")).toHaveTextContent("isn’t a PDF");
    await setup(await makeEncryptedPdfFile("locked.pdf"));
    expect(await screen.findByText(/locked\.pdf is password-protected/)).toBeInTheDocument();
  });
});
