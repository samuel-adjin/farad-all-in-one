import type { Metadata } from "next";
import { ToolPage } from "@/components/layouts/tool-page";
import { ROUTES } from "@/config/routes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { WifiQrTool, WIFI_QR_GUIDE, WIFI_QR_RELATED } from "@/features/link-tools/wifi-qr";

const SEO = {
  title: "Wi-Fi QR code generator — share your Wi-Fi with a scan, free",
  description: "Create a QR code that connects phones to your Wi-Fi network with one scan. Works with iPhone and Android cameras. Free, and your password never leaves your device.",
  path: ROUTES.wifiQr,
};

export const metadata: Metadata = createPageMetadata(SEO);

export default function Page() {
  return (
    <ToolPage
      path={SEO.path}
      name="Wi-Fi QR code generator"
      description={SEO.description}
      category="QR codes"
      heading="Wi-Fi QR code"
      intro="Make a QR code guests scan to join your Wi-Fi, no typing. Free, no account."
      guide={WIFI_QR_GUIDE}
      relatedToolIds={WIFI_QR_RELATED}
    >
      <WifiQrTool />
    </ToolPage>
  );
}
