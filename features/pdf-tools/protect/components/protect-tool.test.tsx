import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makePdfFile } from "@/test/fixtures/pdf";
import { ProtectTool } from "./protect-tool";

URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

async function setup(file: File) {
  const user = userEvent.setup();
  const view = render(<ProtectTool />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  await user.upload(input, file);
  return { user, ...view };
}

describe("ProtectTool", () => {
  it("starts with an accessible file chooser", () => {
    render(<ProtectTool />);
    expect(screen.getByRole("button", { name: "Choose file" })).toBeInTheDocument();
  });

  it("blocks saving until the passwords match, then protects", async () => {
    const { user } = await setup(await makePdfFile("brief.pdf", 2));
    await screen.findByText(/2 pages ·/);
    const save = screen.getByRole("button", { name: "Protect PDF" });
    expect(save).toHaveAttribute("aria-disabled", "true");

    await user.type(screen.getByLabelText("Password"), "open-sesame");
    await user.type(screen.getByLabelText("Confirm password"), "open-sesamx");
    await user.tab();
    expect(screen.getByText("Passwords don’t match.")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm password")).toHaveAttribute("aria-invalid", "true");
    await user.click(save);
    expect(screen.queryByRole("heading", { name: /ready/ })).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText("Confirm password"));
    await user.type(screen.getByLabelText("Confirm password"), "open-sesame");
    expect(save).toHaveAttribute("aria-disabled", "false");
    await user.click(save);
    expect(await screen.findByRole("heading", { name: "Your protected PDF is ready" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Download brief-protected.pdf" })).toHaveAttribute("download", "brief-protected.pdf");

    // Passwords are cleared once the file is made.
    await user.click(screen.getByRole("button", { name: "Change password" }));
    expect(screen.getByLabelText("Password")).toHaveValue("");
  });

  it("toggles password visibility", async () => {
    const { user } = await setup(await makePdfFile("brief.pdf", 1));
    await screen.findByText(/1 page ·/);
    const field = screen.getByLabelText("Password");
    expect(field).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(field).toHaveAttribute("type", "text");
  });

  it("enables permissions only with an owner password", async () => {
    const { user } = await setup(await makePdfFile("brief.pdf", 1));
    await screen.findByText(/1 page ·/);
    const printing = screen.getByRole("checkbox", { name: "Allow printing" });
    expect(printing).toBeDisabled();
    await user.type(screen.getByLabelText("Owner password"), "boss-key");
    expect(printing).toBeEnabled();
    await user.click(printing);
    expect(printing).not.toBeChecked();
  });

  it("rejects non-PDFs by content", async () => {
    await setup(makeFakePdfFile("notes.pdf"));
    expect(await screen.findByText(/This isn’t a PDF file/)).toBeInTheDocument();
  });

  it("explains a file that already has a password", async () => {
    await setup(await makeEncryptedPdfFile("locked.pdf"));
    expect(await screen.findByText(/locked\.pdf is password-protected already/)).toBeInTheDocument();
  });
});
