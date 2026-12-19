import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makePdfFile } from "@/test/fixtures/pdf";
import { RedactError } from "../utils/apply-redactions";
import { RedactTool } from "./redact-tool";

// Test mock: jsdom has no canvas or PDF.js worker, so page structure is supplied directly.
vi.mock("@/features/pdf-tools/shared/utils/render-pdf-page", () => ({
  openPreviewDocument: () => Promise.reject(new Error("no canvas in jsdom")),
  openStructureDocument: () =>
    Promise.resolve({
      pageCount: 2,
      readPage: (pageIndex: number) =>
        Promise.resolve({
          view: [0, 0, 200, 200],
          rotate: 0,
          textItems:
            pageIndex === 0
              ? [{ str: "Account 12345 for Jane", transform: [12, 0, 0, 12, 20, 150], width: 130, fontName: "f1" }]
              : [{ str: "Ref 12345", transform: [12, 0, 0, 12, 20, 100], width: 60, fontName: "f1" }],
          fonts: { f1: { name: "Helvetica", family: "sans-serif" } },
          fnArray: [],
          argsArray: [],
          ops: {},
        }),
      destroy: () => undefined,
    }),
}));

// Test mock: the real output is covered by apply-redactions.test.ts and the e2e test.
const applyMock = vi.hoisted(() => vi.fn());
vi.mock("@/features/pdf-tools/redact/utils/apply-redactions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/apply-redactions")>()),
  applyRedactions: applyMock,
}));

// jsdom lacks object URLs.
URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

async function setup(file: File) {
  const user = userEvent.setup();
  const view = render(<RedactTool />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  await user.upload(input, file);
  return { user, ...view };
}

/** Waits until the first page's text has been read, so the page can be marked. */
async function pageReady() {
  await screen.findByRole("group", { name: /^Page 1\./ });
  await waitFor(() => expect(screen.queryByText("Reading page…")).not.toBeInTheDocument());
}

const list = () => screen.getByRole("region", { name: "Redactions on this page" });
const redactButton = () => screen.getByRole("button", { name: "Redact PDF" });

beforeEach(() => {
  applyMock.mockReset();
});

describe("RedactTool", () => {
  it("starts with an accessible file chooser", () => {
    render(<RedactTool />);
    expect(screen.getByRole("button", { name: "Choose file" })).toBeInTheDocument();
  });

  it("rejects files that aren't PDFs", async () => {
    await setup(makeFakePdfFile());
    expect(await screen.findByRole("alert")).toHaveTextContent("This isn’t a PDF file.");
  });

  it("points password-protected files to Unlock PDF", async () => {
    await setup(await makeEncryptedPdfFile("locked.pdf"));
    expect(await screen.findByRole("link", { name: "Unlock it first" })).toHaveAttribute("href", "/unlock-pdf");
  });

  it("adds, moves and removes a box from the keyboard", async () => {
    const { user } = await setup(await makePdfFile("report.pdf", 2));
    await pageReady();
    expect(redactButton()).toHaveAttribute("aria-disabled", "true");

    await user.click(await screen.findByRole("button", { name: "Add box" }));
    const box = await screen.findByRole("button", { name: /^Redaction box 1\./ });
    expect(within(list()).getByText("Box 1")).toBeInTheDocument();
    expect(redactButton()).toHaveAttribute("aria-disabled", "false");

    const before = box.style.left;
    box.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: /^Redaction box 1\./ }).style.left).not.toBe(before);

    await user.keyboard("{Delete}");
    expect(screen.queryByRole("button", { name: /^Redaction box 1\./ })).not.toBeInTheDocument();
    expect(within(list()).getByText("Nothing marked on this page yet.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.getByRole("button", { name: /^Redaction box 1\./ })).toBeInTheDocument();
  });

  it("finds text on every page and redacts all matches", async () => {
    const { user } = await setup(await makePdfFile("report.pdf", 2));
    await pageReady();

    await user.type(screen.getByLabelText("Word or phrase"), "12345");
    await user.click(screen.getByRole("button", { name: "Find" }));
    const panel = screen.getByRole("region", { name: "Find text to redact" });
    expect(await within(panel).findByText(/2 matches on 2 pages/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Redact all 2 matches" }));
    expect(within(list()).getByText("“12345”")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Redact all/ })).not.toBeInTheDocument();
    expect(within(panel).getByText(/2 already marked/)).toBeInTheDocument();
  });

  it("says when nothing matches", async () => {
    const { user } = await setup(await makePdfFile("report.pdf", 2));
    await pageReady();
    await user.type(screen.getByLabelText("Word or phrase"), "nowhere");
    await user.click(screen.getByRole("button", { name: "Find" }));
    expect(await within(screen.getByRole("region", { name: "Find text to redact" })).findByText(/No matches for “nowhere”/)).toBeInTheDocument();
  });

  it("shows the result and moves focus to it", async () => {
    applyMock.mockResolvedValue({ bytes: new Uint8Array([37, 80, 68, 70]), pageCount: 2, flattenedPages: [0] });
    const { user } = await setup(await makePdfFile("report.pdf", 2));
    await pageReady();
    await user.click(screen.getByRole("button", { name: "Add box" }));
    await user.click(redactButton());

    expect(await screen.findByRole("heading", { name: "Your redacted PDF is ready" })).toHaveFocus();
    expect(screen.getByText(/Page 1 is now an image/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Download report-redacted.pdf" })).toHaveAttribute("download", "report-redacted.pdf");
  });

  it("explains when searched text survived, and saves nothing", async () => {
    applyMock.mockRejectedValue(new RedactError("leftover", [1]));
    const { user } = await setup(await makePdfFile("report.pdf", 2));
    await pageReady();
    await user.click(screen.getByRole("button", { name: "Add box" }));
    await user.click(redactButton());

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("still in the file on page 2, so nothing was saved");
    expect(screen.queryByRole("heading", { name: "Your redacted PDF is ready" })).not.toBeInTheDocument();
  });
});
