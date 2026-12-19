import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makePdfFile } from "@/test/fixtures/pdf";
import { AnnotateTool } from "./annotate-tool";

// Test mock: jsdom has no canvas or PDF.js worker, so page structure is supplied directly.
vi.mock("@/features/pdf-tools/shared/utils/render-pdf-page", () => {
  const ops = {
    save: 10,
    restore: 11,
    transform: 12,
    paintImageXObject: 85,
    paintInlineImageXObject: 86,
    paintImageMaskXObject: 83,
    paintFormXObjectBegin: 74,
    paintFormXObjectEnd: 75,
  };
  return {
    openPreviewDocument: () => Promise.reject(new Error("no canvas in jsdom")),
    openStructureDocument: () =>
      Promise.resolve({
        pageCount: 2,
        readPage: (pageIndex: number) =>
          Promise.resolve({
            view: [0, 0, 200, 200],
            rotate: 0,
            textItems:
              pageIndex === 0 ? [{ str: "Invoice total", transform: [12, 0, 0, 12, 20, 150], width: 80, fontName: "f1" }] : [],
            fonts: { f1: { name: "Helvetica", family: "sans-serif" } },
            fnArray: [],
            argsArray: [],
            ops,
          }),
        destroy: () => undefined,
      }),
  };
});

// jsdom lacks object URLs.
URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

async function setup(file: File) {
  const user = userEvent.setup();
  const view = render(<AnnotateTool />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  await user.upload(input, file);
  return { user, ...view };
}

const list = () => screen.getByRole("region", { name: "Annotations on this page" });

describe("AnnotateTool", () => {
  it("starts with an accessible file chooser", () => {
    render(<AnnotateTool />);
    expect(screen.getByRole("button", { name: "Choose file" })).toBeInTheDocument();
  });

  it("won't save until something is annotated", async () => {
    const { user } = await setup(await makePdfFile("report.pdf", 2));
    await screen.findByText(/2 pages ·/);
    const save = screen.getByRole("button", { name: "Save annotated PDF" });
    expect(save).toHaveAttribute("aria-disabled", "true");
    await user.click(save);
    expect(screen.queryByRole("heading", { name: /ready/ })).not.toBeInTheDocument();
  });

  it("highlights a line from the keyboard, with undo and redo", async () => {
    const { user } = await setup(await makePdfFile("report.pdf", 2));
    await user.click(await screen.findByText("Highlight a line without dragging"));
    await user.click(screen.getByRole("button", { name: "Invoice total" }));
    expect(screen.getByRole("status")).toHaveTextContent("Highlighted “Invoice total”.");
    expect(within(list()).getByText("Highlight: “Invoice total”")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(within(list()).getByText("No annotations on this page yet.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Redo" }));
    expect(within(list()).getByText("Highlight: “Invoice total”")).toBeInTheDocument();
  });

  it("adds, moves, edits and deletes a comment with the keyboard", async () => {
    const { user } = await setup(await makePdfFile("report.pdf", 2));
    await user.click(await screen.findByRole("button", { name: "Comment" }));
    const pageSurface = await screen.findByRole("group", { name: /Press Enter to add a comment/ });
    pageSurface.focus();
    await user.keyboard("{Enter}");

    const field = screen.getByRole("textbox", { name: "Comment" });
    expect(field).toHaveFocus();
    await user.type(field, "Please confirm");
    await user.click(screen.getByRole("button", { name: "Save comment" }));
    expect(screen.getByRole("status")).toHaveTextContent("Comment saved.");

    const marker = screen.getByRole("button", { name: /^Comment: Please confirm/ });
    const before = marker.style.left;
    marker.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: /^Comment: Please confirm/ }).style.left).not.toBe(before);

    await user.click(within(list()).getByRole("button", { name: "Edit Comment: “Please confirm”" }));
    await user.clear(screen.getByRole("textbox", { name: "Comment" }));
    await user.type(screen.getByRole("textbox", { name: "Comment" }), "Approved");
    await user.click(screen.getByRole("button", { name: "Save comment" }));
    expect(within(list()).getByText("Comment: “Approved”")).toBeInTheDocument();

    screen.getByRole("button", { name: /^Comment: Approved/ }).focus();
    await user.keyboard("{Delete}");
    expect(screen.getByRole("status")).toHaveTextContent("Comment removed.");
    expect(within(list()).getByText("No annotations on this page yet.")).toBeInTheDocument();
  });

  it("drops a comment closed before anything was typed", async () => {
    const { user } = await setup(await makePdfFile("report.pdf", 2));
    await user.click(await screen.findByRole("button", { name: "Comment" }));
    (await screen.findByRole("group", { name: /Press Enter/ })).focus();
    await user.keyboard("{Enter}");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("textbox", { name: "Comment" })).not.toBeInTheDocument();
    expect(within(list()).getByText("No annotations on this page yet.")).toBeInTheDocument();
  });

  it("saves a new file and offers it for download", async () => {
    const { user } = await setup(await makePdfFile("report.pdf", 2));
    await user.click(await screen.findByText("Highlight a line without dragging"));
    await user.click(screen.getByRole("button", { name: "Invoice total" }));
    await user.click(screen.getByRole("button", { name: "Save annotated PDF" }));
    expect(await screen.findByRole("heading", { name: "Your annotated PDF is ready" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Download report-annotated.pdf" })).toBeInTheDocument();
  });

  it("explains files it can't open", async () => {
    await setup(await makeEncryptedPdfFile("locked.pdf"));
    expect(await screen.findByText(/locked.pdf is password-protected/)).toBeInTheDocument();
  });

  it("rejects files that aren't PDFs", async () => {
    await setup(makeFakePdfFile("notes.pdf"));
    expect(await screen.findByRole("alert")).toHaveTextContent("notes.pdf wasn’t added. This isn’t a PDF file.");
  });
});
