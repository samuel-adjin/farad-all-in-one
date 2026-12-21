import type { ToolGuideContent } from "@/components/shared/tool-structured-data";

export const RESIZE_IMAGE_GUIDE: ToolGuideContent = {
  howToTitle: "How to resize an image",
  steps: [
    { title: "Choose your image", body: "Pick a JPG, PNG or WebP photo, or drop it on the page. Nothing is uploaded." },
    {
      title: "Set the size",
      body: "Pick a maximum file size like 50 KB, type exact pixel dimensions, or both. Choose JPG, PNG or WebP.",
    },
    { title: "Download", body: "Your resized image is made on your device in seconds, ready to upload wherever you need it." },
  ],
  faq: [
    {
      q: "Is my photo uploaded?",
      a: "No. Resizing happens in your browser. Your image stays on your device and is cleared when you close the tab.",
    },
    {
      q: "How do I get an image under 20 KB, 50 KB or 100 KB?",
      a: "Pick the size under Maximum file size, or type an exact number. We lower the quality first and only shrink the dimensions if quality alone isn’t enough.",
    },
    {
      q: "Which format should I choose?",
      a: "JPG gives the smallest files for photos and is accepted almost everywhere. PNG keeps transparency and sharp edges. WebP is smaller than JPG but not every site accepts it.",
    },
    {
      q: "Will my phone photo come out sideways?",
      a: "No. We read the photo’s rotation information and save it upright.",
    },
    {
      q: "Is my original changed?",
      a: "No. Your original image is never modified. The resized copy is saved as a new file.",
    },
  ],
};

export const RESIZE_IMAGE_RELATED = ["passport-photo", "jpg-to-pdf", "compress", "signature-maker"] as const;
