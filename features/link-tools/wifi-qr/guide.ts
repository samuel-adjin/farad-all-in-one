import type { ToolGuideContent } from "@/components/shared/tool-structured-data";

export const WIFI_QR_GUIDE: ToolGuideContent = {
  howToTitle: "How to make a Wi-Fi QR code",
  steps: [
    { title: "Enter your network", body: "Type the network name and password exactly as they appear on your router." },
    { title: "Pick the security type", body: "Most home and office networks use WPA. Choose No password for open networks." },
    { title: "Download and print", body: "Save the code as a PNG or SVG and put it where guests can scan it." },
  ],
  faq: [
    {
      q: "Is my Wi-Fi password sent anywhere?",
      a: "No. The QR code is drawn in your browser. Your network name and password never leave your device.",
    },
    {
      q: "Which phones can scan it?",
      a: "The camera app on iPhone (iOS 11 and later) and most Android phones join the network straight from the code.",
    },
    {
      q: "Which security type do I choose?",
      a: "Pick WPA/WPA2/WPA3 for almost every modern router. WEP is only for very old equipment. Check your router’s label or settings if unsure.",
    },
    {
      q: "Do I need a new code if I change my password?",
      a: "Yes. The password is stored inside the code, so make a new one whenever it changes.",
    },
  ],
};

export const WIFI_QR_RELATED = ["link-to-qr", "vcard-qr", "signature-maker", "jpg-to-pdf"] as const;
