import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makePdfFile } from "@/test/fixtures/pdf";
import { CompressTool } from "./compress-tool";

// jsdom has no canvas, so the image levels can't render; only Basic runs here.
vi.mock("@/features/pdf-tools/shared/utils/render-pdf-page", () => ({
  openRasterDocument: () => Promise.reject(new Error("no canvas in jsdom")),
}));

// jsdom lacks object URLs.
URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

async function setup(file: File) {
  const user = userEvent.setup();
  const view = render(<CompressTool />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  await user.upload(input, file);
  return { user, ...view };
}

describe("CompressTool", () => {
  it("starts with an accessible file chooser", () => {
    render(<CompressTool />);
    expect(screen.getByRole("button", { name: "Choose file" })).toBeInTheDocument();
  });

  it("warns that image levels flatten text, and hides the warning on Basic", async () => {
    const { user } = await setup(await makePdfFile("report.pdf", 3));
    await screen.findByText(/3 pages ·/);
    const strong = screen.getByRole("radio", { name: /Strong/ });
    expect(strong).toBeChecked();
    expect(strong).toHaveAccessibleDescription(/text can’t be selected/);

    strong.focus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("radio", { name: /Basic/ })).toBeChecked();
    expect(screen.queryByText(/text can’t be selected/)).not.toBeInTheDocument();
  });

  it("compresses on Basic and offers a download", async () => {
    const { user } = await setup(await makePdfFile("report.pdf", 2));
    await screen.findByText(/2 pages ·/);
    await user.click(screen.getByRole("radio", { name: /Basic/ }));
    await user.click(screen.getByRole("button", { name: "Compress PDF" }));

    const heading = await screen.findByRole("heading", { level: 2, name: /smaller|compact|ready/ });
    expect(heading).toHaveFocus();
    expect(screen.getByRole("link", { name: /^Download report/ })).toHaveAttribute("href", expect.stringMatching(/^blob:/));
  });

  it("reports a failure on image levels and lets the user try again", async () => {
    const { user } = await setup(await makePdfFile("a.pdf", 1));
    await screen.findByText(/1 page ·/);
    await user.click(screen.getByRole("button", { name: "Compress PDF" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong while compressing");
    expect(screen.getByRole("button", { name: "Compress PDF" })).toHaveAttribute("aria-disabled", "false");
  });

  it("rejects non-PDFs and explains password-protected files", async () => {
    await setup(makeFakePdfFile("fake.pdf"));
    expect(await screen.findByRole("alert")).toHaveTextContent("isn’t a PDF");
    await setup(await makeEncryptedPdfFile("locked.pdf"));
    expect(await screen.findByText(/locked\.pdf is password-protected/)).toBeInTheDocument();
  });
});
