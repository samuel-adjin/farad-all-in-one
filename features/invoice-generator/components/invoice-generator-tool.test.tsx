import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { InvoiceGeneratorTool } from "./invoice-generator-tool";

URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

describe("InvoiceGeneratorTool", () => {
  it("explains what's missing instead of making an empty invoice", async () => {
    const user = userEvent.setup();
    render(<InvoiceGeneratorTool />);
    await user.click(screen.getByRole("button", { name: "Create invoice PDF" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Add at least one item with a description.");
    expect(screen.getByLabelText("Your name or business")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Enter who the invoice is for.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Download invoice PDF" })).not.toBeInTheDocument();
  });

  it("updates totals as you type and makes a downloadable PDF", async () => {
    const user = userEvent.setup();
    render(<InvoiceGeneratorTool />);
    await user.type(screen.getByLabelText("Your name or business"), "Studio Example");
    await user.type(screen.getByLabelText("Client name"), "Client Co");
    await user.type(screen.getByLabelText("Item 1 description"), "Logo design");
    await user.clear(screen.getByLabelText("Item 1 quantity"));
    await user.type(screen.getByLabelText("Item 1 quantity"), "2");
    await user.type(screen.getByLabelText("Item 1 unit price"), "150");
    await user.type(screen.getByLabelText("Tax %"), "10");

    expect(screen.getByText("$330.00")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Create invoice PDF" }));
    const link = await screen.findByRole("link", { name: "Download invoice PDF" });
    expect(link).toHaveAttribute("download", "invoice-INV-0001.pdf");
  });

  it("adds and removes items with buttons", async () => {
    const user = userEvent.setup();
    render(<InvoiceGeneratorTool />);
    expect(screen.getByRole("button", { name: "Remove item 1" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Add item" }));
    expect(screen.getByLabelText("Item 2 description")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove item 2" }));
    expect(screen.queryByLabelText("Item 2 description")).not.toBeInTheDocument();
  });
});
