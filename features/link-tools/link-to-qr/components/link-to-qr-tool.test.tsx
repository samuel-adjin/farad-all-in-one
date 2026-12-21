import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LinkToQrTool } from "./link-to-qr-tool";

vi.mock("../utils/generate-qr", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/generate-qr")>()),
  generateQr: vi.fn(async () => ({ pngDataUrl: "data:image/png;base64,AAAA", svgDataUrl: "data:image/svg+xml,%3Csvg%3E" })),
}));

describe("LinkToQrTool", () => {
  it("disables downloads until a valid link is entered", async () => {
    const user = userEvent.setup();
    render(<LinkToQrTool />);
    expect(screen.getByRole("button", { name: "Download PNG" })).toBeDisabled();

    await user.type(screen.getByLabelText("Link"), "example.com");
    const png = await screen.findByRole("link", { name: "Download PNG" });
    expect(png).toHaveAttribute("download", "qr-example-com.png");
    expect(screen.getByRole("link", { name: "Download SVG" })).toHaveAttribute("download", "qr-example-com.svg");
    expect(screen.getByRole("img", { name: "QR code for https://example.com/" })).toBeInTheDocument();
  });

  it("shows an error for unsupported links once the field is left", async () => {
    const user = userEvent.setup();
    render(<LinkToQrTool />);
    await user.type(screen.getByLabelText("Link"), "javascript:alert(1)");
    expect(screen.queryByText(/Only http and https/)).not.toBeInTheDocument();
    await user.tab();
    expect(screen.getByLabelText("Link")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Only http and https links are supported.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download PNG" })).toBeDisabled();
  });

  it("changes options with the keyboard", async () => {
    const user = userEvent.setup();
    render(<LinkToQrTool />);
    await user.click(screen.getByRole("radio", { name: /Medium/ }));
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: /Large/ })).toBeChecked();
  });
});
