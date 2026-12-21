import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setSharedFile } from "@/lib/shared-file-handoff";
import { makePdfFile } from "@/test/fixtures/pdf";
import { CompressTool } from "./compress-tool";

// jsdom has no canvas, so only the lossless pass can run here.
vi.mock("@/features/pdf-tools/shared/utils/render-pdf-page", () => ({
  openRasterDocument: () => Promise.reject(new Error("no canvas in jsdom")),
}));

URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

afterEach(() => setSharedFile(null));

describe("CompressTool with a target size", () => {
  it("replaces the level choice with the target and reports when it fits", async () => {
    const user = userEvent.setup();
    const view = render(<CompressTool targetBytes={1024 * 1024} />);
    const input = view.container.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error("file input not found");
    await user.upload(input, await makePdfFile("report.pdf", 2));

    await screen.findByText(/2 pages ·/);
    expect(screen.queryByRole("radio", { name: /Strong/ })).not.toBeInTheDocument();
    expect(screen.getByText(/This file is already under that size/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Compress to 1 MB" }));

    expect(await screen.findByRole("heading", { name: "Under 1 MB" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try another level" })).not.toBeInTheDocument();
  });

  it("opens a file shared from another app straight away", async () => {
    setSharedFile(await makePdfFile("shared.pdf", 1));
    render(<CompressTool />);
    expect(await screen.findByText("shared.pdf")).toBeInTheDocument();
  });
});
