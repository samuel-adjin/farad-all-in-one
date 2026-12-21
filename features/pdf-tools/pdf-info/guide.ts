import type { ToolGuideContent } from "@/components/shared/tool-structured-data";

export const PDF_INFO_GUIDE: ToolGuideContent = {
  howToTitle: "How to check a PDF’s details",
  steps: [
    { title: "Choose a PDF", body: "Pick a file or drop it on the page. It’s read on your device, never uploaded." },
    { title: "See the details", body: "Page count, page sizes, PDF version, form fields and the author, title and dates." },
    { title: "Check another", body: "Drop the next file to compare, or open one of the related tools to fix what you found." },
  ],
  faq: [
    {
      q: "Is my file uploaded?",
      a: "No. Everything is read in your browser, so the file stays on your device.",
    },
    {
      q: "How do I count the pages in a PDF?",
      a: "Choose the file and the page count appears straight away, along with how many pages use each paper size.",
    },
    {
      q: "Can I see who made a PDF?",
      a: "If the creator saved it, you’ll see the author, the app it was made with and when. Many files leave these empty. To remove them from your own files, use Remove metadata.",
    },
    {
      q: "Why is a password-protected PDF missing details?",
      a: "Its contents are locked. We show what’s readable without the password: size, version and that it’s protected.",
    },
  ],
};

export const PDF_INFO_RELATED = ["remove-metadata", "compress", "split", "unlock"] as const;
