import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeFakePdfFile, makeFormPdfFile, makePdfFile, TINY_PNG } from "@/test/fixtures/pdf";
import { FillSignTool } from "./fill-sign-tool";

// Test mock: jsdom has no canvas or PDF.js worker, so page structure is supplied directly.
vi.mock("@/features/pdf-tools/shared/utils/render-pdf-page", () => ({
  openPreviewDocument: () => Promise.reject(new Error("no canvas in jsdom")),
  openStructureDocument: () =>
    Promise.resolve({
      pageCount: 2,
      readPage: () =>
        Promise.resolve({
          view: [0, 0, 300, 400],
          rotate: 0,
          textItems: [],
          fonts: {},
          fnArray: [],
          argsArray: [],
          ops: { save: 10, restore: 11, transform: 12, paintImageXObject: 85, paintInlineImageXObject: 86, paintImageMaskXObject: 83, paintFormXObjectBegin: 74, paintFormXObjectEnd: 75 },
        }),
      destroy: () => undefined,
    }),
}));

// Test mock: jsdom can't draw on a canvas, so a typed signature renders as a fixed tiny PNG.
vi.mock("@/features/pdf-tools/sign/utils/signature-image", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/pdf-tools/sign/utils/signature-image")>();
  const rendered = () => Promise.resolve({ blob: new Blob([TINY_PNG.slice().buffer], { type: "image/png" }), width: 3, height: 1 });
  return { ...actual, renderTypedSignature: vi.fn(rendered), renderDrawnSignature: vi.fn(rendered) };
});

// jsdom lacks object URLs.
URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

async function setup(file: File) {
  const user = userEvent.setup();
  const view = render(<FillSignTool />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"][accept*="pdf"]');
  if (!input) throw new Error("file input not found");
  await user.upload(input, file);
  return { user, ...view };
}

const fieldList = () => screen.getByRole("list", { name: "Fields in this form" });

describe("FillSignTool", () => {
  it("rejects a file that isn't really a PDF", async () => {
    await setup(makeFakePdfFile("form.pdf"));
    expect(await screen.findByRole("alert")).toHaveTextContent("form.pdf wasn’t added. This isn’t a PDF file.");
  });

  it("says when a PDF has no fillable fields, and won't save with nothing done", async () => {
    await setup(await makePdfFile("plain.pdf", 2));
    expect(await screen.findByText(/This PDF has no fillable fields/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save filled PDF" })).toHaveAttribute("aria-disabled", "true");
  });

  it("turns on click-to-type for a flat form and types where the page is clicked", async () => {
    const { user } = await setup(await makePdfFile("plain.pdf", 2));
    expect(await screen.findByRole("button", { name: "Add text" })).toHaveAttribute("aria-pressed", "true");
    const layer = screen.getByTestId("text-layer");
    vi.spyOn(layer, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 300, 400));
    await user.click(layer);
    const box = screen.getByRole("textbox", { name: "Text to type on the page" });
    expect(box).toHaveFocus();
    await user.type(box, "Ada Lovelace{Enter}");
    expect(within(screen.getByRole("region", { name: "On this page" })).getByText("Text “Ada Lovelace”")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save filled PDF" })).not.toHaveAttribute("aria-disabled", "true");
  });

  it("adds, edits, cancels and undoes typed text from the keyboard", async () => {
    const { user } = await setup(await makePdfFile("plain.pdf", 2));
    const onPage = () => within(screen.getByRole("region", { name: "On this page" }));
    await user.click(await screen.findByRole("button", { name: "Add text box" }));
    await user.keyboard("First{Enter}");
    expect(onPage().getByText("Text “First”")).toBeInTheDocument();

    screen.getByRole("button", { name: /^Text “First”\. Enter edits it/ }).focus();
    await user.keyboard("{Enter}");
    const edit = screen.getByRole("textbox", { name: "Edit text" });
    await user.clear(edit);
    await user.type(edit, "Second{Enter}");
    expect(onPage().getByText("Text “Second”")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add text box" }));
    await user.keyboard("Dropped{Escape}");
    expect(onPage().queryByText("Text “Dropped”")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(onPage().getByText("Text “First”")).toBeInTheDocument();
  });

  it("explains text standard fonts can't show, right by the box", async () => {
    const { user } = await setup(await makePdfFile("plain.pdf", 2));
    await user.click(await screen.findByRole("button", { name: "Add text box" }));
    await user.keyboard("名前{Enter}");
    expect(screen.getByRole("alert")).toHaveTextContent("These characters can’t be added");
    expect(screen.getByRole("textbox", { name: "Text to type on the page" })).toHaveAttribute("aria-invalid", "true");
  });

  it("leaves click-to-type off when the form has fields, until turned on", async () => {
    const { user } = await setup(await makeFormPdfFile("form.pdf"));
    await screen.findByRole("textbox", { name: "Full name" });
    const toggle = screen.getByRole("button", { name: "Add text" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("button", { name: "Add text box" })).not.toBeInTheDocument();
    await user.click(toggle);
    expect(screen.getByRole("button", { name: "Add text box" })).toBeInTheDocument();
  });

  it("fills fields on the page from the keyboard and counts them", async () => {
    const { user } = await setup(await makeFormPdfFile("form.pdf"));
    const name = await screen.findByRole("textbox", { name: "Full name" });
    expect(name).toBeRequired();
    await user.type(name, "Ada Lovelace");

    const agree = screen.getByRole("checkbox", { name: "Agree" });
    agree.focus();
    await user.keyboard(" ");
    expect(agree).toBeChecked();

    await user.click(screen.getByRole("radio", { name: "Plan: Plus" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Country" }), "Mexico");
    expect(screen.getByRole("region", { name: "Form fields" })).toHaveTextContent("4 of 5 filled");
    expect(within(fieldList()).getByRole("button", { name: /Full name.*filled/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save filled PDF" })).not.toHaveAttribute("aria-disabled", "true");
  });

  it("jumps to a field on another page from the list", async () => {
    const { user } = await setup(await makeFormPdfFile("form.pdf"));
    await screen.findByRole("textbox", { name: "Full name" });
    await user.click(within(fieldList()).getByRole("button", { name: /^Signature/ }));
    expect(await screen.findByRole("button", { name: /Signature\. Create your signature first/ })).toHaveFocus();
  });

  it("marks text standard fonts can't show and explains why saving failed", async () => {
    const { user } = await setup(await makeFormPdfFile("form.pdf"));
    const name = await screen.findByRole("textbox", { name: "Full name" });
    await user.type(name, "名前");
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(/Change the fields marked in red/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save filled PDF" }));
    expect(await screen.findByText(/Some text uses characters standard PDF fonts can’t show/)).toBeInTheDocument();
  });

  it("signs a signature field and saves the filled PDF", async () => {
    const { user } = await setup(await makeFormPdfFile("form.pdf"));
    await user.type(await screen.findByRole("textbox", { name: "Full name" }), "Ada");
    await user.type(screen.getByRole("textbox", { name: "Your name" }), "Ada Lovelace");
    await user.click(screen.getByRole("button", { name: "Use this signature" }));
    await user.click(within(fieldList()).getByRole("button", { name: /^Signature/ }));
    await user.click(await screen.findByRole("button", { name: "Sign here: Signature" }));
    expect(within(screen.getByRole("region", { name: "On this page" })).getByText("Signature")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save filled PDF" }));
    expect(await screen.findByRole("heading", { name: "Your filled PDF is ready" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Download form-filled.pdf" })).toBeInTheDocument();
  });
});
