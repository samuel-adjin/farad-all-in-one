import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makePdfFile, makePngFile } from "@/test/fixtures/pdf";
import { EditTool } from "./edit-tool";

const pageSetup = vi.hoisted(() => ({ rotate: 0 }));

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
            rotate: pageSetup.rotate,
            textItems:
              pageIndex === 0 ? [{ str: "Invoice total", transform: [12, 0, 0, 12, 20, 150], width: 80, fontName: "f1" }] : [],
            fonts: { f1: { name: "Helvetica", family: "sans-serif" } },
            fnArray: pageIndex === 0 ? [ops.save, ops.transform, ops.paintImageXObject, ops.restore] : [],
            argsArray: pageIndex === 0 ? [null, [60, 0, 0, 40, 100, 20], ["img"], null] : [],
            ops,
          }),
        destroy: () => undefined,
      }),
  };
});

// jsdom lacks object URLs.
URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

async function setup(file: File, props: Parameters<typeof EditTool>[0] = {}) {
  const user = userEvent.setup();
  const view = render(<EditTool {...props} />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"][accept*="pdf"]');
  if (!input) throw new Error("file input not found");
  await user.upload(input, file);
  return { user, ...view };
}

const imageInput = (container: HTMLElement) => {
  const input = container.querySelector<HTMLInputElement>('input[type="file"][accept*="image"]');
  if (!input) throw new Error("image input not found");
  return input;
};

describe("EditTool", () => {
  it("starts with an accessible file chooser", () => {
    render(<EditTool />);
    expect(screen.getByRole("button", { name: "Choose file" })).toBeInTheDocument();
  });

  it("does not save until something changes, and warns that originals stay underneath", async () => {
    const { user } = await setup(await makePdfFile("invoice.pdf", 2));
    await screen.findByText(/2 pages ·/);
    expect(screen.getByText(/original text and images stay in the file underneath/)).toBeInTheDocument();
    const save = screen.getByRole("button", { name: "Save edited PDF" });
    expect(save).toHaveAttribute("aria-disabled", "true");
    await user.click(save);
    expect(screen.queryByRole("heading", { name: /ready/ })).not.toBeInTheDocument();
  });

  it("edits text with the keyboard, supports undo and redo, and saves a new file", async () => {
    const { user } = await setup(await makePdfFile("invoice.pdf", 2));
    const line = await screen.findByRole("button", { name: "Edit text: “Invoice total”" });
    line.focus();
    await user.keyboard("{Enter}");

    const field = screen.getByRole("textbox", { name: "Replacement for “Invoice total”" });
    expect(field).toHaveFocus();
    await user.clear(field);
    await user.type(field, "Grand total{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("Text changed to “Grand total”.");
    expect(screen.getByRole("button", { name: "Edit text: “Grand total”" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.getByRole("button", { name: "Edit text: “Invoice total”" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Redo" }));
    expect(screen.getByRole("button", { name: "Page 1, edited" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save edited PDF" }));
    expect(await screen.findByRole("heading", { name: "Your edited PDF is ready" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Download invoice-edited.pdf" })).toHaveAttribute("download", "invoice-edited.pdf");
  });

  it("blocks characters standard fonts can't draw", async () => {
    const { user } = await setup(await makePdfFile("invoice.pdf", 1));
    await user.click(await screen.findByRole("button", { name: "Edit text: “Invoice total”" }));
    await user.type(screen.getByRole("textbox"), " ✓");
    expect(screen.getByRole("alert")).toHaveTextContent("can’t be used with standard PDF fonts: ✓");
    expect(screen.getByRole("button", { name: "Apply" })).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("adds, moves and removes an image, and replaces or covers existing ones", async () => {
    const { user, container } = await setup(await makePdfFile("invoice.pdf", 1));
    await screen.findByRole("button", { name: "Image 1 on page 1" });

    await user.upload(imageInput(container), makePngFile("logo.png"));
    expect(screen.getByRole("status")).toHaveTextContent("logo.png added to page 1.");
    const added = screen.getByRole("button", { name: /^Added image 1/ });
    added.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("status")).toHaveTextContent("Image moved.");
    await user.click(screen.getByRole("button", { name: "Larger" }));
    expect(screen.getByRole("status")).toHaveTextContent("Image made larger.");
    screen.getByRole("button", { name: /^Added image 1/ }).focus();
    await user.keyboard("{Delete}");
    expect(screen.queryByRole("button", { name: /^Added image 1/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Image 1 on page 1" }));
    await user.click(screen.getByRole("button", { name: "Remove image" }));
    expect(screen.getByRole("button", { name: "Image 1 on page 1 (removed)" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Image 1 on page 1 (removed)" }));
    await user.click(screen.getByRole("button", { name: "Replace image" }));
    await user.upload(imageInput(container), makePngFile("new.png"));
    expect(screen.getByRole("button", { name: "Image 1 on page 1 (replaced)" })).toBeInTheDocument();
    expect(screen.getByText("1", { selector: "span.font-mono" })).toBeInTheDocument();
  });

  it("explains rejected images and files", async () => {
    const { user, container } = await setup(await makePdfFile("invoice.pdf", 1));
    await screen.findByRole("button", { name: "Image 1 on page 1" });
    await user.upload(imageInput(container), new File(["nope"], "photo.png", { type: "image/png" }));
    expect(screen.getByRole("alert")).toHaveTextContent("photo.png isn’t a PNG or JPG image.");

    await setup(makeFakePdfFile("fake.pdf"));
    expect(within(screen.getAllByRole("alert").at(-1) ?? document.body).getByText(/isn’t a PDF/)).toBeInTheDocument();
  });

  it("explains password-protected files", async () => {
    await setup(await makeEncryptedPdfFile("locked.pdf"));
    expect(await screen.findByText(/locked\.pdf is password-protected/)).toBeInTheDocument();
  });

  it("moves between pages", async () => {
    const { user } = await setup(await makePdfFile("invoice.pdf", 2));
    await screen.findByRole("button", { name: "Edit text: “Invoice total”" });
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText(/No editable text or images on this page/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
  });

  describe("adding text", () => {
    it("places text on the page, styles it and saves", async () => {
      const { user } = await setup(await makePdfFile("invoice.pdf", 1));
      await screen.findByRole("button", { name: "Edit text: “Invoice total”" });

      await user.click(screen.getByRole("button", { name: "Add text" }));
      expect(screen.getByRole("button", { name: "Add text" })).toHaveAttribute("aria-pressed", "true");
      await user.click(screen.getByRole("button", { name: "Place text on page 1" }));

      const field = screen.getByRole("textbox", { name: "New text" });
      expect(field).toHaveFocus();
      await user.type(field, "Paid{Enter}Thanks{Control>}{Enter}{/Control}");
      expect(screen.getByRole("status")).toHaveTextContent("Text “Paid” added to page 1.");
      const added = screen.getByRole("button", { name: /^Added text 1: “Paid/ });
      expect(added).toHaveTextContent("Paid Thanks");
      expect(screen.getByRole("button", { name: "Add text" })).toHaveAttribute("aria-pressed", "false");

      await user.click(screen.getByRole("button", { name: "Bold" }));
      expect(screen.getByRole("status")).toHaveTextContent("Text style changed.");
      expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true");
      await user.selectOptions(screen.getByRole("combobox", { name: "Font" }), "Serif");
      expect(screen.getByRole("combobox", { name: "Font" })).toHaveValue("TimesRoman");

      await user.click(screen.getByRole("button", { name: "Save edited PDF" }));
      expect(await screen.findByRole("heading", { name: "Your edited PDF is ready" })).toBeInTheDocument();
    });

    it("works from the keyboard: place, move, edit and delete", async () => {
      const { user } = await setup(await makePdfFile("invoice.pdf", 1), { initialTool: "add-text" });
      const layer = await screen.findByRole("button", { name: "Place text on page 1" });
      layer.focus();
      await user.keyboard("{Enter}");
      await user.keyboard("Note{Control>}{Enter}{/Control}");

      const added = screen.getByRole("button", { name: /^Added text 1: “Note”/ });
      added.focus();
      await user.keyboard("{ArrowDown}");
      expect(screen.getByRole("status")).toHaveTextContent("Text moved.");

      screen.getByRole("button", { name: /^Added text 1/ }).focus();
      await user.keyboard("{Enter}");
      const field = screen.getByRole("textbox", { name: "New text" });
      await user.clear(field);
      await user.type(field, "Memo{Control>}{Enter}{/Control}");
      expect(screen.getByRole("status")).toHaveTextContent("Text updated.");

      screen.getByRole("button", { name: /^Added text 1: “Memo”/ }).focus();
      await user.keyboard("{Delete}");
      expect(screen.queryByRole("button", { name: /^Added text/ })).not.toBeInTheDocument();
      expect(screen.getByRole("status")).toHaveTextContent("Added text removed.");
    });

    it("adds nothing when the box is cancelled or left empty", async () => {
      const { user } = await setup(await makePdfFile("invoice.pdf", 1), { initialTool: "add-text" });
      await user.click(await screen.findByRole("button", { name: "Place text on page 1" }));
      await user.type(screen.getByRole("textbox", { name: "New text" }), "Draft{Escape}");
      expect(screen.queryByRole("textbox", { name: "New text" })).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Add text" }));
      await user.click(screen.getByRole("button", { name: "Place text on page 1" }));
      await user.click(screen.getByRole("button", { name: "Apply" }));
      expect(screen.queryByRole("button", { name: /^Added text/ })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Save edited PDF" })).toHaveAttribute("aria-disabled", "true");
    });

    it("applies typed text when focus moves away, and blocks unsupported characters", async () => {
      const { user } = await setup(await makePdfFile("invoice.pdf", 1), { initialTool: "add-text" });
      await user.click(await screen.findByRole("button", { name: "Place text on page 1" }));
      await user.type(screen.getByRole("textbox", { name: "New text" }), "✓");
      expect(screen.getByRole("alert")).toHaveTextContent("can’t be used with standard PDF fonts: ✓");
      expect(screen.getByRole("button", { name: "Apply" })).toHaveAttribute("aria-disabled", "true");

      await user.clear(screen.getByRole("textbox", { name: "New text" }));
      await user.type(screen.getByRole("textbox", { name: "New text" }), "Signed");
      await user.click(screen.getByRole("button", { name: "Undo" }));
      // The blur applied the text; Undo then took it back off.
      expect(screen.queryByRole("button", { name: /^Added text/ })).not.toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Redo" }));
      expect(screen.getByRole("button", { name: /^Added text 1: “Signed”/ })).toBeInTheDocument();
    });

    it("is unavailable on rotated pages", async () => {
      pageSetup.rotate = 90;
      try {
        await setup(await makePdfFile("invoice.pdf", 1), { initialTool: "add-text" });
        expect(await screen.findByText(/can’t be edited or added yet/)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Add text" })).toBeDisabled();
        expect(screen.queryByRole("button", { name: "Place text on page 1" })).not.toBeInTheDocument();
      } finally {
        pageSetup.rotate = 0;
      }
    });
  });
});
