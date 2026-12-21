import { ImageResponse } from "next/og";

// Satori can't read CSS variables, so the brand colours from globals.css are inlined.
const BRAND_PRIMARY = "#2348d8";
const BRAND_ON_PRIMARY = "#ffffff";

/** The app icon: a white "I" on the brand blue. Maskable-safe, as the letter sits well inside the centre. */
export function brandIcon(size: number) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: BRAND_PRIMARY,
          color: BRAND_ON_PRIMARY,
          fontSize: size * 0.56,
          fontWeight: 700,
          letterSpacing: -size * 0.02,
        }}
      >
        I
      </div>
    ),
    { width: size, height: size },
  );
}
