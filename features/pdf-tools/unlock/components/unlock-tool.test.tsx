import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { makeRc4Pdf } from "@/test/fixtures/encrypted-pdf";
import { makeFakePdfFile, makePdfFile } from "@/test/fixtures/pdf";
import { UnlockTool } from "./unlock-tool";

URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

const asFile = (bytes: Uint8Array, name: string) => new File([bytes.slice().buffer], name, { type: "application/pdf" });

async function setup(file: File) {
  const user = userEvent.setup();
  const view = render(<UnlockTool />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  await user.upload(input, file);
  return { user, ...view };
}

describe("UnlockTool", () => {
  it("starts with an accessible file chooser", () => {
    render(<UnlockTool />);
    expect(screen.getByRole("button", { name: "Choose file" })).toBeInTheDocument();
  });

  it("asks for the password, rejects a wrong one, then unlocks", async () => {
    const { user } = await setup(asFile(await makeRc4Pdf({ user: "open-sesame", owner: "boss-key" }), "locked.pdf"));
    await screen.findByText(/Password-protected ·/);
    const unlock = screen.getByRole("button", { name: "Unlock PDF" });
    expect(unlock).toHaveAttribute("aria-disabled", "true");

    const field = screen.getByLabelText("Password");
    await user.type(field, "guess{Enter}");
    expect(await screen.findByText("That password is incorrect. Check it and try again.")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Password")).toHaveFocus();

    await user.clear(screen.getByLabelText("Password"));
    await user.type(screen.getByLabelText("Password"), "open-sesame");
    expect(screen.getByLabelText("Password")).not.toHaveAttribute("aria-invalid");
    await user.click(screen.getByRole("button", { name: "Unlock PDF" }));
    expect(await screen.findByRole("heading", { name: "Your unlocked PDF is ready" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Download locked-unlocked.pdf" })).toHaveAttribute("download", "locked-unlocked.pdf");
  });

  it("removes restrictions without asking for a password", async () => {
    const { user } = await setup(asFile(await makeRc4Pdf({ user: "", owner: "boss-key" }), "limited.pdf"));
    await screen.findByText(/Restricted ·/);
    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Unlock PDF" }));
    expect(await screen.findByText(/restrictions are removed/)).toBeInTheDocument();
  });

  it("toggles password visibility", async () => {
    const { user } = await setup(asFile(await makeRc4Pdf({ user: "a", owner: "b" }), "locked.pdf"));
    const field = await screen.findByLabelText("Password");
    expect(field).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(field).toHaveAttribute("type", "text");
  });

  it("explains a PDF that has no password", async () => {
    await setup(await makePdfFile("open.pdf", 1));
    expect(await screen.findByText(/open\.pdf isn’t password-protected/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add a password instead" })).toHaveAttribute("href", "/protect-pdf");
  });

  it("rejects non-PDFs by content", async () => {
    await setup(makeFakePdfFile("notes.pdf"));
    expect(await screen.findByText(/This isn’t a PDF file/)).toBeInTheDocument();
  });
});
