import {
  ClipboardPen,
  Contact,
  FileSearch,
  PenLine,
  ReceiptText,
  Scaling,
  SquareUser,
  Wifi,
  Droplet,
  Hash,
  Highlighter,
  Image,
  Layers,
  Lock,
  LockOpen,
  Merge,
  QrCode,
  RotateCw,
  Rows3,
  Shrink,
  Signature,
  Split,
  SquarePen,
  Tag,
  Type,
  type LucideIcon,
} from "lucide-react";
import { ROUTES } from "./routes";

export type ToolCategory = "Organize" | "Convert" | "Edit" | "Sign" | "Secure" | "Image" | "QR codes" | "Create";

export type Tool = {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  icon: LucideIcon;
  /** Runs entirely in the browser; the file never leaves the device. */
  local: boolean;
  /** Only built tools have a route. */
  href?: string;
};

export const TOOL_CATEGORIES: readonly ToolCategory[] = [
  "Organize",
  "Convert",
  "Edit",
  "Sign",
  "Secure",
  "Image",
  "QR codes",
  "Create",
];

export const TOOLS: readonly Tool[] = [
  { id: "merge", name: "Merge PDF", description: "Combine files in any order", category: "Organize", icon: Merge, local: true, href: ROUTES.mergePdf },
  { id: "split", name: "Split PDF", description: "Extract pages or ranges", category: "Organize", icon: Split, local: true, href: ROUTES.splitPdf },
  { id: "compress", name: "Compress PDF", description: "Shrink for email and upload", category: "Organize", icon: Shrink, local: true, href: ROUTES.compressPdf },
  { id: "rotate", name: "Rotate pages", description: "Fix sideways scans", category: "Organize", icon: RotateCw, local: true, href: ROUTES.rotatePdf },
  { id: "reorder", name: "Reorder pages", description: "Drag pages into place", category: "Organize", icon: Layers, local: true, href: ROUTES.reorderPdf },
  { id: "pdf-info", name: "PDF info", description: "Page count, sizes and details", category: "Organize", icon: FileSearch, local: true, href: ROUTES.pdfInfo },
  { id: "pdf-to-jpg", name: "PDF to JPG", description: "Every page as an image", category: "Convert", icon: Image, local: true, href: ROUTES.pdfToJpg },
  { id: "jpg-to-pdf", name: "JPG to PDF", description: "Photos and scans to PDF", category: "Convert", icon: Image, local: true, href: ROUTES.jpgToPdf },
  { id: "edit", name: "Edit PDF", description: "Change text and images", category: "Edit", icon: SquarePen, local: true, href: ROUTES.editPdf },
  { id: "add-text", name: "Add text", description: "Type anywhere on a page", category: "Edit", icon: Type, local: true, href: ROUTES.addText },
  { id: "page-numbers", name: "Page numbers", description: "Bates or simple numbering", category: "Edit", icon: Hash, local: true, href: ROUTES.pageNumbers },
  { id: "watermark", name: "Watermark", description: "Stamp text or a logo", category: "Edit", icon: Droplet, local: true, href: ROUTES.watermark },
  { id: "annotate", name: "Annotate", description: "Highlight, comment, draw", category: "Edit", icon: Highlighter, local: true, href: ROUTES.annotatePdf },
  { id: "sign", name: "Sign PDF", description: "Sign yourself, no account", category: "Sign", icon: Signature, local: true, href: ROUTES.signPdf },
  { id: "fill-sign", name: "Fill & sign", description: "Complete PDF forms", category: "Sign", icon: ClipboardPen, local: true, href: ROUTES.fillSign },
  { id: "protect", name: "Protect PDF", description: "Add a password", category: "Secure", icon: Lock, local: true, href: ROUTES.protectPdf },
  { id: "unlock", name: "Unlock PDF", description: "Remove a known password", category: "Secure", icon: LockOpen, local: true, href: ROUTES.unlockPdf },
  { id: "redact", name: "Redact PDF", description: "Black out text for good", category: "Secure", icon: Rows3, local: true, href: ROUTES.redactPdf },
  { id: "remove-metadata", name: "Remove metadata", description: "Strip author and history", category: "Secure", icon: Tag, local: true, href: ROUTES.removeMetadata },
  { id: "link-to-qr", name: "Link to QR code", description: "Turn any URL into a QR code", category: "QR codes", icon: QrCode, local: true, href: ROUTES.linkToQr },
  { id: "wifi-qr", name: "Wi-Fi QR code", description: "Guests join with one scan", category: "QR codes", icon: Wifi, local: true, href: ROUTES.wifiQr },
  { id: "vcard-qr", name: "Contact QR code", description: "Share your details as a vCard", category: "QR codes", icon: Contact, local: true, href: ROUTES.vcardQr },
  { id: "resize-image", name: "Resize image", description: "Exact pixels or under any KB", category: "Image", icon: Scaling, local: true, href: ROUTES.resizeImage },
  { id: "passport-photo", name: "Passport photo", description: "ID photo sizes and print sheet", category: "Image", icon: SquareUser, local: true, href: ROUTES.passportPhoto },
  { id: "signature-maker", name: "Signature maker", description: "Type or draw, get a PNG", category: "Create", icon: PenLine, local: true, href: ROUTES.signatureMaker },
  { id: "invoice-generator", name: "Invoice generator", description: "Free invoice PDF, no sign-up", category: "Create", icon: ReceiptText, local: true, href: ROUTES.invoiceGenerator },
];

export function getTool(id: string): Tool | undefined {
  return TOOLS.find((tool) => tool.id === id);
}
