/**
 * Landing pages for specific searches, each backed by a real tool preset.
 * Every page has its own heading, steps and questions so it is useful on its
 * own, not a duplicate of the main tool page.
 */

import type { ToolGuideContent } from "@/components/shared/tool-structured-data";
import { ROUTES } from "@/config/routes";

export type LandingTool =
  | { kind: "compress-target"; targetBytes: number }
  | { kind: "resize-target"; targetKb: number }
  | { kind: "passport"; specId: string }
  | { kind: "merge" }
  | { kind: "compress" }
  | { kind: "sign" };

export type LandingPage = {
  slug: string;
  title: string;
  description: string;
  name: string;
  category: string;
  heading: string;
  intro: string;
  tool: LandingTool;
  guide: ToolGuideContent;
  related: readonly string[];
  /** The main tool page this variant belongs to, linked from the page. */
  parent: { href: string; label: string };
  /** Groups variants so sibling pages can link to each other. */
  family: "compress-size" | "resize-size" | "passport-country" | "device";
};

const KB = 1024;
const MB = 1024 * KB;

// --- Compress PDF to a size -------------------------------------------------

const COMPRESS_SIZES: readonly { label: string; slug: string; bytes: number; use: string }[] = [
  { label: "100 KB", slug: "100kb", bytes: 100 * KB, use: "job portals and government forms" },
  { label: "200 KB", slug: "200kb", bytes: 200 * KB, use: "online applications and exam registrations" },
  { label: "300 KB", slug: "300kb", bytes: 300 * KB, use: "university and visa applications" },
  { label: "500 KB", slug: "500kb", bytes: 500 * KB, use: "upload forms with a 500 KB limit" },
  { label: "1 MB", slug: "1mb", bytes: 1 * MB, use: "email attachments and support tickets" },
  { label: "2 MB", slug: "2mb", bytes: 2 * MB, use: "portals with a 2 MB upload limit" },
];

const compressPages: LandingPage[] = COMPRESS_SIZES.map(({ label, slug, bytes, use }) => ({
  slug: `compress-pdf-to-${slug}`,
  title: `Compress PDF to ${label} — reduce PDF size online, free`,
  description: `Shrink a PDF to under ${label} for ${use}. Free, no sign-up, and your file is compressed on your device, never uploaded.`,
  name: `Compress PDF to ${label}`,
  category: "Organize",
  heading: `Compress PDF to ${label}`,
  intro: `Get your PDF under ${label} for ${use}. Free, no account.`,
  tool: { kind: "compress-target", targetBytes: bytes },
  family: "compress-size",
  parent: { href: ROUTES.compressPdf, label: "Compress PDF" },
  related: ["compress", "split", "resize-image", "pdf-info"],
  guide: {
    howToTitle: `How to compress a PDF to ${label}`,
    steps: [
      { title: "Choose your PDF", body: "Pick the file or drop it on the page. It stays on your device." },
      {
        title: `We fit it under ${label}`,
        body: "We try lossless compression first, then lower image quality step by step, stopping as soon as it fits.",
      },
      { title: "Download", body: `Save the compressed copy and upload it wherever ${label} is the limit.` },
    ],
    faq: [
      {
        q: `How do I reduce a PDF to ${label}?`,
        a: `Choose your file above and select Compress to ${label}. We keep as much quality as the size allows and tell you the final size.`,
      },
      {
        q: "Is my file uploaded?",
        a: "No. Compression runs in your browser, so the PDF never leaves your computer or phone.",
      },
      {
        q: `What if it still won’t go under ${label}?`,
        a: "Very long or image-heavy PDFs may not fit. We’ll give you the smallest version we could make. Splitting the PDF into parts usually solves it.",
      },
      {
        q: "Will the text still be selectable?",
        a: "If lossless compression is enough, yes. To reach smaller sizes, pages are saved as images, so text can no longer be selected or searched.",
      },
    ],
  },
}));

// --- Resize image to a size -------------------------------------------------

const RESIZE_SIZES = [
  { kb: 20, use: "exam forms and signature uploads" },
  { kb: 50, use: "passport and visa application photos" },
  { kb: 100, use: "job applications and profile pictures" },
  { kb: 200, use: "online forms and email" },
] as const;

const resizePages: LandingPage[] = RESIZE_SIZES.map(({ kb, use }) => ({
  slug: `resize-image-to-${kb}kb`,
  title: `Resize image to ${kb} KB — reduce photo size online, free`,
  description: `Compress a JPG, PNG or WebP photo to under ${kb} KB for ${use}. Free, no sign-up, and your image never leaves your device.`,
  name: `Resize image to ${kb} KB`,
  category: "Image",
  heading: `Resize image to ${kb} KB`,
  intro: `Get any photo under ${kb} KB for ${use}. Free, no account.`,
  tool: { kind: "resize-target", targetKb: kb },
  family: "resize-size",
  parent: { href: ROUTES.resizeImage, label: "Resize image" },
  related: ["resize-image", "passport-photo", "signature-maker", "jpg-to-pdf"],
  guide: {
    howToTitle: `How to reduce an image to ${kb} KB`,
    steps: [
      { title: "Choose your photo", body: "Pick a JPG, PNG or WebP image. Nothing is uploaded." },
      { title: `Keep ${kb} KB selected`, body: "Optionally type exact pixel dimensions if the form asks for them." },
      { title: "Resize and download", body: `We lower quality first, then dimensions only if needed, to land under ${kb} KB.` },
    ],
    faq: [
      {
        q: `How do I compress a photo to ${kb} KB?`,
        a: `Choose your image above. ${kb} KB is already selected, so just press Resize image and download the result.`,
      },
      {
        q: "Will my photo look blurry?",
        a: "We keep the highest quality that fits. Very small limits on large photos may need smaller dimensions, which we only reduce when quality alone can’t reach the size.",
      },
      {
        q: "Is my photo uploaded?",
        a: "No. Resizing happens in your browser and your photo never leaves your device.",
      },
      {
        q: "The form also needs exact pixels. Can I set both?",
        a: "Yes. Type the width and height under Dimensions; we resize first, then fit the file size.",
      },
    ],
  },
}));

// --- Passport photos by country ----------------------------------------------

const PASSPORT_COUNTRIES = [
  { slug: "us-passport-photo", specId: "us", country: "US", document: "passport", size: "2 × 2 inch" },
  { slug: "uk-passport-photo", specId: "uk-eu", country: "UK", document: "passport", size: "35 × 45 mm" },
  { slug: "india-passport-photo", specId: "india", country: "India", document: "passport", size: "35 × 45 mm" },
  { slug: "canada-passport-photo", specId: "canada", country: "Canada", document: "passport", size: "50 × 70 mm" },
  { slug: "schengen-visa-photo", specId: "schengen-visa", country: "Schengen", document: "visa", size: "35 × 45 mm" },
  { slug: "china-visa-photo", specId: "china", country: "China", document: "visa", size: "33 × 48 mm" },
  { slug: "us-visa-photo", specId: "us-visa", country: "US", document: "visa", size: "2 × 2 inch" },
  { slug: "indian-visa-photo", specId: "india-visa", country: "Indian", document: "visa", size: "2 × 2 inch" },
  { slug: "dv-lottery-photo", specId: "dv-lottery", country: "US DV", document: "lottery", size: "600 × 600 px" },
] as const;

const passportPages: LandingPage[] = PASSPORT_COUNTRIES.map(({ slug, specId, country, document, size }) => ({
  slug,
  title: `${country} ${document} photo — ${size}, free online maker`,
  description: `Make a ${size} ${country} ${document} photo online: crop to size, download a digital copy and a 4 × 6 in print sheet. Free, and your photo never leaves your device.`,
  name: `${country} ${document} photo maker`,
  category: "Image",
  heading: `${country} ${document} photo`,
  intro: `Crop your photo to the ${size} ${country} ${document} size and print it anywhere. Free, no account.`,
  tool: { kind: "passport", specId },
  family: "passport-country",
  parent: { href: ROUTES.passportPhoto, label: "Passport photo maker" },
  related: ["passport-photo", "resize-image", "signature-maker", "jpg-to-pdf"],
  guide: {
    howToTitle: `How to make a ${country} ${document} photo`,
    steps: [
      { title: "Choose a clear photo", body: "Face the camera, against a plain light background, with even lighting." },
      { title: "Frame your head", body: `The ${size} size is already selected. We find your face and position it for you; adjust it if needed.` },
      { title: "Download or print", body: "Use the digital photo for online forms, or print the 4 × 6 in sheet and cut along the lines." },
    ],
    faq: [
      {
        q: `What size is a ${country} ${document} photo?`,
        a: `${size}. We crop and size your photo to that and place your head where the rules ask. Always check the official ${country} guidance, as rules can change.`,
      },
      {
        q: "Will it be accepted?",
        a: "We get the size and framing right, but we can’t check lighting, background, expression or glasses. Follow the official rules for those.",
      },
      {
        q: "Is my photo uploaded?",
        a: "No. Everything happens in your browser, so your photo stays on your device.",
      },
      {
        q: "Where can I print it?",
        a: "Print the 4 × 6 in sheet at 100% scale at home or at any photo kiosk, then cut out the photos.",
      },
    ],
  },
}));

// --- Phone pages -----------------------------------------------------------------

const DEVICES = [
  {
    id: "iphone",
    label: "iPhone",
    pick: "Tap Choose file, then Browse to open the Files app. PDFs from Mail or Messages can be saved to Files first.",
    save: "Tap Download, then open it from the Downloads folder in Files, or share it straight from there.",
  },
  {
    id: "android",
    label: "Android",
    pick: "Tap Choose file and pick from Files, Downloads or Google Drive.",
    save: "Tap Download. The file lands in your Downloads folder, ready to share or attach.",
  },
] as const;

const DEVICE_TOOLS = [
  { kind: "merge", verb: "Merge PDFs", object: "PDF files into one", parent: { href: ROUTES.mergePdf, label: "Merge PDF" }, related: ["split", "compress", "jpg-to-pdf"] },
  { kind: "compress", verb: "Compress a PDF", object: "your PDF", parent: { href: ROUTES.compressPdf, label: "Compress PDF" }, related: ["merge", "split", "resize-image"] },
  { kind: "sign", verb: "Sign a PDF", object: "your signature to a PDF", parent: { href: ROUTES.signPdf, label: "Sign PDF" }, related: ["fill-sign", "signature-maker", "merge"] },
] as const;

const devicePages: LandingPage[] = DEVICE_TOOLS.flatMap((tool) =>
  DEVICES.map((device) => {
    const verbLower = tool.verb.toLowerCase();
    const slugVerb = tool.kind === "merge" ? "merge-pdf" : `${tool.kind}-pdf`;
    return {
      slug: `${slugVerb}-on-${device.id}`,
      title: `${tool.verb} on ${device.label} — free, no app needed`,
      description: `${tool.verb} on your ${device.label} in the browser. No app to install, no sign-up, and your files never leave your phone.`,
      name: `${tool.verb} on ${device.label}`,
      category: tool.kind === "sign" ? "Sign" : "Organize",
      heading: `${tool.verb} on ${device.label}`,
      intro: `No app to install. Works in Safari, Chrome and other browsers, and your files stay on your ${device.label}.`,
      tool: { kind: tool.kind },
      family: "device",
      parent: tool.parent,
      related: tool.related,
      guide: {
        howToTitle: `How to ${verbLower} on ${device.label}`,
        steps: [
          { title: "Choose your file", body: device.pick },
          { title: "Make your changes", body: `Follow the steps on screen to ${tool.kind === "sign" ? "add" : tool.kind} ${tool.object}.` },
          { title: "Save it", body: device.save },
        ],
        faq: [
          {
            q: `Do I need an app to ${verbLower} on ${device.label}?`,
            a: "No. Everything works in your phone’s browser, so there’s nothing to install or sign up for.",
          },
          {
            q: "Are my files uploaded?",
            a: `No. The work happens on your ${device.label}, so your files never leave it.`,
          },
          {
            q: "Where does the finished file go?",
            a: device.save,
          },
          {
            q: "Is it free?",
            a: "Yes, completely free with no watermark and no limit on how often you use it.",
          },
        ],
      },
    } satisfies LandingPage;
  }),
);

export const LANDING_PAGES: readonly LandingPage[] = [...compressPages, ...resizePages, ...passportPages, ...devicePages];

export function getLandingPage(slug: string): LandingPage | undefined {
  return LANDING_PAGES.find((page) => page.slug === slug);
}

export function landingPath(page: Pick<LandingPage, "slug">): string {
  return `/${page.slug}`;
}

/** Pages in the same family, for "other sizes" links. */
export function landingSiblings(family: LandingPage["family"], exceptSlug?: string): LandingPage[] {
  return LANDING_PAGES.filter((page) => page.family === family && page.slug !== exceptSlug);
}
