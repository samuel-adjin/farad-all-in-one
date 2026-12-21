import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WifiQrTool } from "./wifi-qr-tool";

const generateQr = vi.hoisted(() =>
  vi.fn(async () => ({ pngDataUrl: "data:image/png;base64,AAAA", svgDataUrl: "data:image/svg+xml,%3Csvg%3E" })),
);
vi.mock("@/features/link-tools/link-to-qr/utils/generate-qr", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/link-tools/link-to-qr/utils/generate-qr")>()),
  generateQr,
}));

describe("WifiQrTool", () => {
  it("flags a too-short WPA password once the field is left", async () => {
    const user = userEvent.setup();
    render(<WifiQrTool />);
    await user.type(screen.getByLabelText("Network name (SSID)"), "Home");
    await user.type(screen.getByLabelText("Password"), "short");
    expect(screen.queryByText(/at least 8 characters/)).not.toBeInTheDocument();
    await user.tab();
    expect(screen.getByText("WPA passwords are at least 8 characters.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download PNG" })).toBeDisabled();
  });

  it("encodes the network and offers downloads named after it", async () => {
    const user = userEvent.setup();
    render(<WifiQrTool />);
    await user.type(screen.getByLabelText("Network name (SSID)"), "Home Net");
    await user.type(screen.getByLabelText("Password"), "correct horse");
    expect(await screen.findByRole("link", { name: "Download PNG" })).toHaveAttribute("download", "wifi-home-net.png");
    expect(generateQr).toHaveBeenLastCalledWith("WIFI:T:WPA;S:Home Net;P:correct horse;;", expect.anything());
  });

  it("hides the password field for open networks and lets you reveal a password", async () => {
    const user = userEvent.setup();
    render(<WifiQrTool />);
    const toggle = screen.getByRole("button", { name: "Show password" });
    await user.click(toggle);
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("radio", { name: "No password" }));
    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
  });
});
