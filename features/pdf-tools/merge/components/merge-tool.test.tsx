import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makePdfFile } from "@/test/fixtures/pdf";
import { MergeTool } from "./merge-tool";

// jsdom has no canvas, so previews are unavailable; the tool must still work.
vi.mock("@/features/pdf-tools/shared/utils/render-pdf-page", () => ({
  openPreviewDocument: () => Promise.reject(new Error("no canvas in jsdom")),
}));

function fileInput(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  return input;
}

async function setup(files: File[]) {
  const user = userEvent.setup();
  const view = render(<MergeTool />);
  await user.upload(fileInput(view.container), files);
  return { user, ...view };
}

const orderedNames = () =>
  within(screen.getByRole("list", { name: /files to merge/i }))
    .getAllByRole("listitem")
    .map((item) => within(item).getByText(/\.pdf$/).textContent);

describe("MergeTool", () => {
  it("starts with an accessible file chooser", () => {
    render(<MergeTool />);
    expect(screen.getByRole("button", { name: "Choose files" })).toBeInTheDocument();
    expect(screen.getByText(/files never leave your device/i)).toBeInTheDocument();
  });

  it("lists added PDFs with page counts and enables merging", async () => {
    await setup([await makePdfFile("a.pdf", 2), await makePdfFile("b.pdf", 3)]);
    expect(await screen.findByText(/2 pages ·/)).toBeInTheDocument();
    expect(await screen.findByText(/3 pages ·/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Merge 2 files" })).not.toHaveAttribute("aria-disabled", "true");
  });

  it("reorders with the keyboard and announces the move", async () => {
    const { user } = await setup([await makePdfFile("a.pdf", 1), await makePdfFile("b.pdf", 1)]);
    await screen.findAllByText(/1 page ·/);
    screen.getByRole("button", { name: /Reorder a\.pdf, position 1/ }).focus();
    await user.keyboard("{ArrowDown}");
    expect(orderedNames()).toEqual(["b.pdf", "a.pdf"]);
    expect(screen.getByRole("status")).toHaveTextContent("a.pdf moved to position 2 of 2.");
  });

  it("removes a file", async () => {
    const { user } = await setup([await makePdfFile("a.pdf", 1), await makePdfFile("b.pdf", 1)]);
    await user.click(screen.getByRole("button", { name: "Remove a.pdf" }));
    expect(orderedNames()).toEqual(["b.pdf"]);
    expect(screen.getByText("Add at least 2 PDFs to merge")).toBeInTheDocument();
  });

  it("rejects non-PDFs and files over the free limit, and offers Premium", async () => {
    const big = new File([new Uint8Array(26 * 1024 * 1024)], "huge-scan.pdf", { type: "application/pdf" });
    await setup([await makePdfFile("a.pdf", 1), makeFakePdfFile("notes.pdf"), big]);
    expect(await screen.findByText(/isn’t a PDF file/)).toBeInTheDocument();
    expect(screen.getByText(/26 MB — over the 25 MB free limit/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Merge files up to 200 MB with Premium/ })).toBeInTheDocument();
  });

  it("blocks merging and explains a password-protected file", async () => {
    await setup([await makePdfFile("a.pdf", 1), await makeEncryptedPdfFile("Scanned-ID.pdf")]);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Scanned-ID.pdf is password-protected");
    expect(screen.getByRole("button", { name: /^Merge/ })).toHaveAttribute("aria-disabled", "true");
  });

  it("merges and offers a download", async () => {
    const { user } = await setup([await makePdfFile("a.pdf", 1), await makePdfFile("b.pdf", 2)]);
    await screen.findByText(/2 pages ·/);
    await user.click(screen.getByRole("button", { name: "Merge 2 files" }));
    const download = await screen.findByRole("link", { name: /Download merged PDF/ }, { timeout: 5000 });
    expect(download).toHaveAttribute("download", "a-merged.pdf");
    expect(screen.getByText("2 files merged into one 3-page PDF.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("heading", { name: "Your PDF is ready" })).toHaveFocus());
  });

  describe("Pages view", () => {
    async function openPages() {
      const ctx = await setup([await makePdfFile("a.pdf", 2), await makePdfFile("b.pdf", 1)]);
      await screen.findByText(/2 pages ·/);
      await ctx.user.click(screen.getByRole("button", { name: "Pages" }));
      return ctx;
    }
    const pageOrder = () =>
      within(screen.getByRole("list", { name: /pages in the merged pdf/i }))
        .getAllByRole("checkbox")
        .map((box) => box.getAttribute("aria-label"));

    it("shows every page from every file, in order", async () => {
      await openPages();
      expect(pageOrder()).toEqual([
        "Include page 1 of a.pdf",
        "Include page 2 of a.pdf",
        "Include page 1 of b.pdf",
      ]);
      expect(screen.getByText("3 of 3 pages")).toBeInTheDocument();
    });

    it("excludes a page and merges without it", async () => {
      const { user } = await openPages();
      await user.click(screen.getByRole("checkbox", { name: "Include page 2 of a.pdf" }));
      expect(screen.getByRole("status")).toHaveTextContent("Page 2 of a.pdf excluded.");
      expect(screen.getByText("2 of 3 pages · 1 excluded")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Merge 2 pages" }));
      await screen.findByRole("link", { name: /Download merged PDF/ }, { timeout: 5000 });
      expect(screen.getByText("2 files merged into one 2-page PDF.")).toBeInTheDocument();
    });

    it("moves a page to the end with the keyboard", async () => {
      const { user } = await openPages();
      screen.getByRole("button", { name: /^Move A page 1,/ }).focus();
      await user.keyboard("{End}");
      expect(pageOrder()).toEqual([
        "Include page 2 of a.pdf",
        "Include page 1 of b.pdf",
        "Include page 1 of a.pdf",
      ]);
      expect(screen.getByRole("status")).toHaveTextContent("Page 1 of a.pdf moved to position 3 of 3.");
    });

    it("moves a page with the actions menu", async () => {
      const { user } = await openPages();
      await user.click(screen.getByRole("button", { name: "Actions for B page 1" }));
      await user.click(await screen.findByRole("menuitem", { name: "Move to start" }));
      expect(pageOrder()[0]).toBe("Include page 1 of b.pdf");
    });

    it("keeps exclusions in the Files view and warns about mixed pages", async () => {
      const { user } = await openPages();
      await user.click(screen.getByRole("checkbox", { name: "Include page 2 of a.pdf" }));
      screen.getByRole("button", { name: /^Move A page 1,/ }).focus();
      await user.keyboard("{End}");
      await user.click(screen.getByRole("button", { name: "Files" }));
      expect(screen.getByText(/1 of 2 pages ·/)).toBeInTheDocument();
      expect(screen.getByText(/You’ve mixed pages from different files/)).toBeInTheDocument();
    });

    it("opens one file's pages from the Files view", async () => {
      const { user } = await setup([await makePdfFile("a.pdf", 2), await makePdfFile("b.pdf", 1)]);
      await user.click(await screen.findByRole("button", { name: "Preview pages of b.pdf" }));
      expect(pageOrder()).toEqual(["Include page 1 of b.pdf"]);
      expect(screen.getByRole("button", { name: "Only b.pdf" })).toHaveAttribute("aria-pressed", "true");
    });

    it("blocks merging when every page is excluded", async () => {
      const { user } = await openPages();
      for (const name of ["Include page 1 of a.pdf", "Include page 2 of a.pdf", "Include page 1 of b.pdf"]) {
        await user.click(screen.getByRole("checkbox", { name }));
      }
      expect(screen.getByRole("alert")).toHaveTextContent("Every page is excluded");
      expect(screen.getByRole("button", { name: /^Merge/ })).toHaveAttribute("aria-disabled", "true");
    });

    it("previews a page larger and can exclude it from there", async () => {
      const { user } = await openPages();
      await user.click(screen.getByRole("button", { name: "Preview page 2 of a.pdf" }));
      const dialog = await screen.findByRole("dialog");
      expect(dialog).toHaveTextContent("page 2 of 3 in the merged PDF");
      await user.click(within(dialog).getByRole("button", { name: "Exclude this page" }));
      expect(dialog).toHaveTextContent("excluded from the merged PDF");
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.getByRole("checkbox", { name: "Include page 2 of a.pdf" })).not.toBeChecked();
    });
  });
});
