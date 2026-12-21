import type { ToolGuideContent } from "@/components/shared/tool-structured-data";

export const SIGNATURE_MAKER_GUIDE: ToolGuideContent = {
  howToTitle: "How to make a signature online",
  steps: [
    { title: "Type or draw", body: "Type your name and pick a style, or draw with a mouse, pen or finger." },
    { title: "Pick the ink", body: "Choose black or blue ink to match how you usually sign." },
    { title: "Download the PNG", body: "Save a transparent PNG you can add to documents, emails and forms." },
  ],
  faq: [
    {
      q: "Is my signature uploaded or stored?",
      a: "No. Your signature is made in your browser and never sent to us. Close the tab and it’s gone.",
    },
    {
      q: "Why a transparent PNG?",
      a: "A transparent background lets the signature sit on top of lines and text without a white box around it.",
    },
    {
      q: "Is an image of my signature legally binding?",
      a: "It depends on where you are and what you’re signing. Many everyday documents accept it, but an image alone isn’t a verified digital signature. Check what the recipient requires.",
    },
    {
      q: "Can I put it straight on a PDF?",
      a: "Yes. Use Sign PDF to make or upload a signature and place it on any page, also without an account.",
    },
  ],
};

export const SIGNATURE_MAKER_RELATED = ["sign", "fill-sign", "passport-photo", "resize-image"] as const;
