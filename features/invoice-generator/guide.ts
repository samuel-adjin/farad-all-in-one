import type { ToolGuideContent } from "@/components/shared/tool-structured-data";

export const INVOICE_GUIDE: ToolGuideContent = {
  howToTitle: "How to make an invoice",
  steps: [
    { title: "Add who and when", body: "Enter your details, your client’s, the invoice number, dates and currency." },
    { title: "List the work", body: "Add each item with a quantity and price. Discount and tax are worked out for you." },
    { title: "Download the PDF", body: "Create a clean, printable invoice PDF and send it to your client." },
  ],
  faq: [
    {
      q: "Is it really free, with no watermark?",
      a: "Yes. There’s no sign-up, no watermark and no limit on how many invoices you make.",
    },
    {
      q: "Are my invoice details stored?",
      a: "No. The PDF is made in your browser and nothing is sent to us. That also means nothing is saved, so download the PDF before closing the tab.",
    },
    {
      q: "How is tax calculated?",
      a: "Tax is applied after any discount, on the discounted subtotal. You can rename it to VAT, GST or sales tax.",
    },
    {
      q: "Why does my currency show as a code, like NGN?",
      a: "The PDF uses a standard font that can draw $, €, £ and ¥. Other currencies use their three-letter code so the amount is always clear.",
    },
    {
      q: "Can I use other alphabets?",
      a: "The PDF font covers Western European languages. Characters it can’t draw, such as Chinese or Arabic, are replaced with a question mark.",
    },
  ],
};

export const INVOICE_RELATED = ["sign", "merge", "compress", "signature-maker"] as const;
