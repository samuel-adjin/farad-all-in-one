import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makeRc4Pdf } from "@/test/fixtures/encrypted-pdf";
import { makeFakePdfFile } from "@/test/fixtures/pdf";
import { RemoveMetadataTool } from "./remove-metadata-tool";

URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

const asFile = (bytes: Uint8Array, name: string) => new File([bytes.slice().buffer], name, { type: "application/pdf" });

async function taggedPdf(name: string) {
  const doc = await PDFDocument.create();
  doc.addPage([200, 200]);
  doc.setAuthor("Jane Secret");
  doc.setTitle("Merger plan");
  return asFile(await doc.save(), name);
}

/** A PDF with no information dictionary or ID at all. */
async function bareCleanPdf(name: string) {
  const doc = await PDFDocument.create({ updateMetadata: false });
  doc.addPage([200, 200]);
  return asFile(await doc.save(), name);
}

async function setup(file: File) {
  const user = userEvent.setup();
  const view = render(<RemoveMetadataTool />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  await user.upload(input, file);
  return { user, ...view };
}

describe("RemoveMetadataTool", () => {
  it("starts with an accessible file chooser", () => {
    render(<RemoveMetadataTool />);
    expect(screen.getByRole("button", { name: "Choose file" })).toBeInTheDocument();
  });

  it("shows what was found, then removes it", async () => {
    const { user } = await setup(await taggedPdf("plan.pdf"));
    await screen.findByText(/Has metadata ·/);
    expect(screen.getByText("Jane Secret")).toBeInTheDocument();
    expect(screen.getByText("Merger plan")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove metadata" }));
    expect(await screen.findByRole("heading", { name: "Your clean PDF is ready" })).toHaveFocus();
    expect(screen.getByText(/Removed: .*Author/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Download plan-clean.pdf" })).toHaveAttribute("download", "plan-clean.pdf");
  });

  it("submits with the keyboard", async () => {
    const { user } = await setup(await taggedPdf("plan.pdf"));
    await screen.findByText(/Has metadata ·/);
    screen.getByRole("button", { name: "Remove metadata" }).focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("heading", { name: "Your clean PDF is ready" })).toBeInTheDocument();
  });

  it("explains a file with nothing to remove", async () => {
    const { user } = await setup(await bareCleanPdf("clean.pdf"));
    expect(await screen.findByText(/has no author, dates, history or other metadata/)).toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Remove metadata" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    await user.click(button);
    expect(screen.queryByRole("heading", { name: "Your clean PDF is ready" })).not.toBeInTheDocument();
  });

  it("points password-protected files to Unlock", async () => {
    await setup(asFile(await makeRc4Pdf({ user: "a", owner: "b" }), "locked.pdf"));
    expect(await screen.findByRole("link", { name: "Unlock it first" })).toHaveAttribute("href", "/unlock-pdf");
  });

  it("rejects non-PDFs by content", async () => {
    await setup(makeFakePdfFile("notes.pdf"));
    expect(await screen.findByText(/This isn’t a PDF file/)).toBeInTheDocument();
  });
});
