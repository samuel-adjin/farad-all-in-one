import type { ToolGuideContent } from "@/components/shared/tool-structured-data";

export const VCARD_QR_GUIDE: ToolGuideContent = {
  howToTitle: "How to make a contact QR code",
  steps: [
    { title: "Fill in your details", body: "Add your name and any of phone, email, company, website and address." },
    { title: "Check the preview", body: "The code updates as you type. Fewer fields make a simpler code that scans more easily." },
    { title: "Download", body: "Put the PNG or SVG on a business card, email signature, badge or slide." },
  ],
  faq: [
    {
      q: "Are my details stored?",
      a: "No. The contact card is built in your browser and stored only inside the QR code itself.",
    },
    {
      q: "What happens when someone scans it?",
      a: "Their phone offers to save you as a new contact, with every field you filled in.",
    },
    {
      q: "Why is my code so dense?",
      a: "Every field adds data. For small prints, keep to name, phone and email, or choose Sturdy error correction and print it larger.",
    },
    {
      q: "Which format is this?",
      a: "A standard vCard 3.0, which iPhone and Android contact apps both read.",
    },
  ],
};

export const VCARD_QR_RELATED = ["link-to-qr", "wifi-qr", "signature-maker", "passport-photo"] as const;
