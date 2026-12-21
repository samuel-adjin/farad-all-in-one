import type { ToolGuideContent } from "@/components/shared/tool-structured-data";

export const PASSPORT_PHOTO_GUIDE: ToolGuideContent = {
  howToTitle: "How to make a passport photo",
  steps: [
    { title: "Choose a photo", body: "Use a clear, front-facing photo with a plain, light background. Nothing is uploaded." },
    { title: "Pick the size", body: "Choose a passport, visa or lottery size, or enter your own. We find your face and fit it automatically; fine-tune with the head size slider." },
    { title: "Download", body: "Get the digital photo for online forms and a 4 × 6 in print sheet for any photo printer." },
  ],
  faq: [
    {
      q: "Is my photo uploaded?",
      a: "No. Cropping and resizing happen in your browser, so your photo never leaves your device.",
    },
    {
      q: "Will my photo be accepted?",
      a: "We size and crop the photo to the dimensions you choose, but we can’t check lighting, background, expression or glasses. Each country publishes its own rules, so check them before you submit.",
    },
    {
      q: "Can I print it at a shop?",
      a: "Yes. Download the print sheet and print it at 100% on 4 × 6 in (10 × 15 cm) photo paper, at home or at a photo kiosk. Then cut along the grey lines.",
    },
    {
      q: "The form says the file must be under 50 KB. What do I pick?",
      a: "Choose 50 KB under Upload size limit. We keep the exact pixel size and lower the JPEG quality until it fits.",
    },
    {
      q: "Can you remove or change the background?",
      a: "Yes. Choose white, light grey, light blue or any colour. Background removal runs on your device, so the photo is still never uploaded. Check the edges around your hair before you submit.",
    },
    {
      q: "Can I use a size that isn’t listed?",
      a: "Yes. Choose Custom size and enter the width and height in millimetres, inches or pixels, plus the resolution if the form asks for one.",
    },
  ],
};

export const PASSPORT_PHOTO_RELATED = ["resize-image", "signature-maker", "jpg-to-pdf", "merge"] as const;
