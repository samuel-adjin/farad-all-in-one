import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { makeJpegFile } from "@/test/fixtures/images";
import { makePngFile } from "@/test/fixtures/pdf";
import { JpgToPdfTool } from "./jpg-to-pdf-tool";

// jsdom lacks object URLs.
URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

async function setup(files: File[]) {
  // Uploads are filtered by `accept` unless disabled; the tool must check bytes itself.
  const user = userEvent.setup({ applyAccept: false });
  const view = render(<JpgToPdfTool />);
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  await user.upload(input, files);
  return { user, ...view };
}

const order = () =>
  within(screen.getByRole("list", { name: "Images, in page order" }))
    .getAllByRole("listitem")
    .map((item) => item.textContent?.match(/[a-z]+\.(jpg|png)/)?.[0]);

describe("JpgToPdfTool", () => {
  it("starts with an accessible file chooser", () => {
    render(<JpgToPdfTool />);
    expect(screen.getByRole("button", { name: "Choose images" })).toBeInTheDocument();
  });

  it("reorders with buttons, then builds and downloads the PDF", async () => {
    const { user } = await setup([makeJpegFile("beach.jpg"), makePngFile("logo.png"), makeJpegFile("city.jpg")]);
    expect(await screen.findByText(/3 pages/)).toBeInTheDocument();
    expect(order()).toEqual(["beach.jpg", "logo.png", "city.jpg"]);

    screen.getByRole("button", { name: "Move city.jpg up" }).focus();
    await user.keyboard("{Enter}");
    expect(order()).toEqual(["beach.jpg", "city.jpg", "logo.png"]);
    expect(screen.getByRole("status")).toHaveTextContent("Moved to position 2 of 3.");
    expect(screen.getByRole("button", { name: "Move beach.jpg up" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Remove logo.png" }));
    expect(order()).toEqual(["beach.jpg", "city.jpg"]);

    await user.click(screen.getByRole("radio", { name: /A4/ }));
    await user.click(screen.getByRole("button", { name: "Convert to PDF" }));
    expect(await screen.findByRole("heading", { name: "Your PDF is ready" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Download beach.pdf" })).toHaveAttribute("download", "beach.pdf");
  });

  it("explains files that are not JPG or PNG, whatever their name", async () => {
    await setup([new File(["not an image"], "fake.jpg", { type: "image/jpeg" })]);
    expect(await screen.findByRole("alert")).toHaveTextContent("fake.jpg wasn’t added. Only JPG and PNG images can be added.");
  });
});
