import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CUSTOM_SPEC_ID, DEFAULT_CUSTOM_SIZE, getPhotoSpec, parseCustomSpec, type CustomSizeInput } from "../utils/photo-specs";
import { SizePicker } from "./size-picker";

function Harness() {
  const [specId, setSpecId] = useState("us");
  const [custom, setCustom] = useState<CustomSizeInput>(DEFAULT_CUSTOM_SIZE);
  const parsed = parseCustomSpec(custom);
  const spec = specId === CUSTOM_SPEC_ID && parsed.ok ? parsed.spec : getPhotoSpec(specId);
  return (
    <SizePicker
      specId={specId}
      spec={spec}
      customSize={custom}
      customError={specId === CUSTOM_SPEC_ID && !parsed.ok ? parsed : null}
      onSpecChange={setSpecId}
      onCustomChange={setCustom}
    />
  );
}

describe("SizePicker", () => {
  it("groups passport, visa and lottery presets", () => {
    render(<Harness />);
    expect(screen.getByRole("group", { name: "Visa" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /US DV lottery/ })).toBeInTheDocument();
  });

  it("takes a custom pixel size and reports invalid values", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.selectOptions(screen.getByLabelText("Photo size"), CUSTOM_SPEC_ID);

    await user.selectOptions(screen.getByLabelText("Unit"), "px");
    await user.clear(screen.getByLabelText("Width"));
    await user.type(screen.getByLabelText("Width"), "600");
    await user.clear(screen.getByLabelText("Height"));
    await user.type(screen.getByLabelText("Height"), "800");
    expect(screen.getByText("600 × 800 px at 300 dpi")).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Width"));
    await user.type(screen.getByLabelText("Width"), "20");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a width of 100–3000 px.");
    expect(screen.getByLabelText("Width")).toHaveAttribute("aria-invalid", "true");
  });
});
