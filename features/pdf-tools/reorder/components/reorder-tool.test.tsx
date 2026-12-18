import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makePdfFile } from "@/test/fixtures/pdf";
import { ReorderTool } from "./reorder-tool";

// jsdom has no canvas, so previews are unavailable; the tool must still work.
vi.mock("@/features/pdf-tools/shared/utils/render-pdf-page", () => ({
  openPreviewDocument: () => Promise.reject(new Error("no canvas in jsdom")),
}));

// jsdom lacks object URLs.
URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

async function setup(file: File) {
  const user = userEvent.setup();
  const view = render(<ReorderTool />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  await user.upload(input, file);
  return { user, ...view };
}

const handles = () => screen.getAllByRole("button", { name: /^Move page \d+, position/ }).map((b) => b.getAttribute("aria-label"));

describe("ReorderTool", () => {
  it("starts with an accessible file chooser", () => {
    render(<ReorderTool />);
    expect(screen.getByRole("button", { name: "Choose file" })).toBeInTheDocument();
  });

  it("does not save until a page is moved", async () => {
    const { user } = await setup(await makePdfFile("doc.pdf", 2));
    await screen.findByText(/2 pages ·/);
    const save = screen.getByRole("button", { name: "Save reordered PDF" });
    expect(save).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("Move at least 1 page")).toBeInTheDocument();
    await user.click(save);
    expect(screen.queryByRole("heading", { name: /ready/ })).not.toBeInTheDocument();
  });

  it("moves pages with the keyboard and buttons, announces moves and downloads the result", async () => {
    const { user } = await setup(await makePdfFile("doc.pdf", 3));
    await screen.findByText(/3 pages ·/);

    screen.getByRole("button", { name: "Move page 1, position 1 of 3" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("status")).toHaveTextContent("Page 1 moved to position 2 of 3.");
    expect(handles()).toEqual(["Move page 2, position 1 of 3", "Move page 1, position 2 of 3", "Move page 3, position 3 of 3"]);

    await user.click(screen.getByRole("button", { name: "Move page 3 earlier" }));
    expect(handles()[1]).toBe("Move page 3, position 2 of 3");
    expect(screen.getByRole("button", { name: "Move page 2 earlier" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(handles()[0]).toBe("Move page 1, position 1 of 3");
    expect(screen.getByRole("button", { name: "Reset" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Reverse" }));
    expect(handles()[0]).toBe("Move page 3, position 1 of 3");
    await user.click(screen.getByRole("button", { name: "Save reordered PDF" }));
    expect(await screen.findByRole("heading", { name: "Your reordered PDF is ready" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Download doc-reordered.pdf" })).toHaveAttribute("download", "doc-reordered.pdf");
  });

  it("rejects non-PDFs and explains password-protected files", async () => {
    await setup(makeFakePdfFile("fake.pdf"));
    expect(await screen.findByRole("alert")).toHaveTextContent("isn’t a PDF");
    await setup(await makeEncryptedPdfFile("locked.pdf"));
    expect(await screen.findByText(/locked\.pdf is password-protected/)).toBeInTheDocument();
  });
});
