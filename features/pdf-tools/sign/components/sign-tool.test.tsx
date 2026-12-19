import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makePdfFile, makePngFile, TINY_PNG } from "@/test/fixtures/pdf";
import { SignTool } from "./sign-tool";

// Test mock: jsdom has no canvas or PDF.js worker, so page structure is supplied directly.
vi.mock("@/features/pdf-tools/shared/utils/render-pdf-page", () => ({
  openPreviewDocument: () => Promise.reject(new Error("no canvas in jsdom")),
  openStructureDocument: () =>
    Promise.resolve({
      pageCount: 2,
      readPage: () =>
        Promise.resolve({
          view: [0, 0, 200, 200],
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
vi.mock("../utils/signature-image", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../utils/signature-image")>();
  const rendered = () => Promise.resolve({ blob: new Blob([TINY_PNG.slice().buffer], { type: "image/png" }), width: 3, height: 1 });
  return { ...actual, renderTypedSignature: vi.fn(rendered), renderDrawnSignature: vi.fn(rendered) };
});

// jsdom lacks object URLs.
URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

async function setup(file: File) {
  const user = userEvent.setup();
  const view = render(<SignTool />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"][accept*="pdf"]');
  if (!input) throw new Error("file input not found");
  await user.upload(input, file);
  return { user, ...view };
}

const onPage = () => screen.getByRole("region", { name: "On this page" });

async function typeSignature(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByRole("textbox", { name: "Your name" }), "Ada Lovelace");
  await user.click(screen.getByRole("button", { name: "Use this signature" }));
  return screen.findByRole("button", { name: "Place on page 1" });
}

describe("SignTool", () => {
  it("rejects a file that isn't really a PDF", async () => {
    await setup(makeFakePdfFile("contract.pdf"));
    expect(await screen.findByRole("alert")).toHaveTextContent("contract.pdf wasn’t added. This isn’t a PDF file.");
  });

  it("explains password-protected files", async () => {
    await setup(await makeEncryptedPdfFile("locked.pdf"));
    expect(await screen.findByRole("alert")).toHaveTextContent("locked.pdf is password-protected");
  });

  it("asks for a name before making a typed signature, and won't save with nothing placed", async () => {
    const { user } = await setup(await makePdfFile("lease.pdf", 2));
    await user.click(await screen.findByRole("button", { name: "Use this signature" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Type your name to make a signature.");
    expect(screen.getByRole("button", { name: "Save signed PDF" })).toHaveAttribute("aria-disabled", "true");
  });

  it("places, moves, resizes and removes a signature from the keyboard, with undo", async () => {
    const { user } = await setup(await makePdfFile("lease.pdf", 2));
    await user.click(await typeSignature(user));
    expect(within(onPage()).getByText("Signature")).toBeInTheDocument();

    const item = screen.getByRole("button", { name: /^Signature\. Arrow keys move it/ });
    const before = item.style.left;
    item.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("status")).toHaveTextContent("Signature moved.");
    expect(screen.getByRole("button", { name: /^Signature\. Arrow keys/ }).style.left).not.toBe(before);

    await user.click(screen.getByRole("button", { name: "Make Signature larger" }));
    expect(screen.getByRole("status")).toHaveTextContent("Signature made larger.");

    screen.getByRole("button", { name: /^Signature\. Arrow keys/ }).focus();
    await user.keyboard("{Delete}");
    expect(within(onPage()).getByText("Nothing added to this page yet.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(within(onPage()).getByText("Signature")).toBeInTheDocument();
  });

  it("refuses text standard fonts can't show", async () => {
    const { user } = await setup(await makePdfFile("lease.pdf", 2));
    const field = await screen.findByRole("textbox", { name: "Text to add" });
    await user.clear(field);
    await user.type(field, "名前");
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByRole("alert")).toHaveTextContent("These characters can’t be added");
  });

  it("rejects an upload that isn't an image", async () => {
    const { user, container } = await setup(await makePdfFile("lease.pdf", 2));
    await user.click(await screen.findByText("Upload"));
    const input = container.querySelector<HTMLInputElement>('input[type="file"][accept*="image"]');
    if (!input) throw new Error("image input not found");
    await user.upload(input, new File(["nope"], "sig.png", { type: "image/png" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("sig.png isn’t a PNG or JPG image.");
    await user.upload(input, makePngFile("sig.png"));
    expect(await screen.findByRole("button", { name: "Place on page 1" })).toBeInTheDocument();
  });

  it("saves a signed PDF with the signature and date", async () => {
    const { user } = await setup(await makePdfFile("lease.pdf", 2));
    await user.click(await typeSignature(user));
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(within(onPage()).getAllByRole("listitem")).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Save signed PDF" }));
    expect(await screen.findByRole("heading", { name: "Your signed PDF is ready" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Download lease-signed.pdf" })).toBeInTheDocument();
  });
});
