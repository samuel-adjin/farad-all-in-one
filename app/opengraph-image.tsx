import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/seo/site";

export const alt = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Satori can't read CSS variables, so the brand colors are inlined here.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 96,
          background: "#fafaf9",
          color: "#18181a",
        }}
      >
        <div style={{ fontSize: 96, fontWeight: 700, color: "#2348d8", letterSpacing: -4 }}>{SITE_NAME}</div>
        <div style={{ marginTop: 24, fontSize: 48, color: "#5c5c57" }}>{SITE_TAGLINE}</div>
        <div style={{ marginTop: 48, fontSize: 32, color: "#5c5c57" }}>
          Merge · Split · Compress · Convert · Edit · Sign — no sign-up
        </div>
      </div>
    ),
    size,
  );
}
