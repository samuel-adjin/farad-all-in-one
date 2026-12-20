import {
  CircleCheck,
  ClipboardPen,
  Droplet,
  FileText,
  Hash,
  Highlighter,
  Image,
  Layers,
  Lock,
  LockOpen,
  Merge,
  RotateCw,
  Rows3,
  Send,
  Shrink,
  Signature,
  Split,
  SquarePen,
  Table,
  Tag,
  Type,
  type LucideIcon,
} from "lucide-react";
import { ROUTES } from "./routes";

export type ToolCategory = "Organize" | "Convert" | "Edit" | "Sign" | "Secure";

export type Tool = {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  icon: LucideIcon;
  /** Runs entirely in the browser; the file never leaves the device. */
  local: boolean;
  premium: boolean;
  /** Only built tools have a route. */
  href?: string;
};

export const TOOL_CATEGORIES: readonly ToolCategory[] = [
  "Organize",
  "Convert",
  "Edit",
  "Sign",
  "Secure",
];

export const TOOLS: readonly Tool[] = [
  { id: "merge", name: "Merge PDF", description: "Combine files in any order", category: "Organize", icon: Merge, local: true, premium: false, href: ROUTES.mergePdf },
  { id: "split", name: "Split PDF", description: "Extract pages or ranges", category: "Organize", icon: Split, local: true, premium: false, href: ROUTES.splitPdf },
  { id: "compress", name: "Compress PDF", description: "Shrink for email and upload", category: "Organize", icon: Shrink, local: true, premium: false, href: ROUTES.compressPdf },
  { id: "rotate", name: "Rotate pages", description: "Fix sideways scans", category: "Organize", icon: RotateCw, local: true, premium: false, href: ROUTES.rotatePdf },
  { id: "reorder", name: "Reorder pages", description: "Drag pages into place", category: "Organize", icon: Layers, local: true, premium: false, href: ROUTES.reorderPdf },
  { id: "pdf-to-word", name: "PDF to Word", description: "Editable .docx, layout kept", category: "Convert", icon: FileText, local: false, premium: false },
  { id: "word-to-pdf", name: "Word to PDF", description: "From .docx, .doc or .odt", category: "Convert", icon: FileText, local: false, premium: false },
  { id: "pdf-to-jpg", name: "PDF to JPG", description: "Every page as an image", category: "Convert", icon: Image, local: true, premium: false },
  { id: "jpg-to-pdf", name: "JPG to PDF", description: "Photos and scans to PDF", category: "Convert", icon: Image, local: true, premium: false },
  { id: "pdf-to-excel", name: "PDF to Excel", description: "Tables to .xlsx", category: "Convert", icon: Table, local: false, premium: false },
  { id: "edit", name: "Edit PDF", description: "Change text and images", category: "Edit", icon: SquarePen, local: true, premium: false, href: ROUTES.editPdf },
  { id: "add-text", name: "Add text", description: "Type anywhere on a page", category: "Edit", icon: Type, local: true, premium: false, href: ROUTES.addText },
  { id: "page-numbers", name: "Page numbers", description: "Bates or simple numbering", category: "Edit", icon: Hash, local: true, premium: false, href: ROUTES.pageNumbers },
  { id: "watermark", name: "Watermark", description: "Stamp text or a logo", category: "Edit", icon: Droplet, local: true, premium: false, href: ROUTES.watermark },
  { id: "annotate", name: "Annotate", description: "Highlight, comment, draw", category: "Edit", icon: Highlighter, local: true, premium: false, href: ROUTES.annotatePdf },
  { id: "sign", name: "Sign PDF", description: "Sign yourself, no account", category: "Sign", icon: Signature, local: true, premium: false, href: ROUTES.signPdf },
  { id: "fill-sign", name: "Fill & sign", description: "Complete PDF forms", category: "Sign", icon: ClipboardPen, local: true, premium: false, href: ROUTES.fillSign },
  { id: "request-signatures", name: "Request signatures", description: "Track who has signed", category: "Sign", icon: Send, local: false, premium: true },
  { id: "audit-certificate", name: "Audit certificate", description: "Proof of every signature", category: "Sign", icon: CircleCheck, local: false, premium: true },
  { id: "protect", name: "Protect PDF", description: "Add a password", category: "Secure", icon: Lock, local: true, premium: false, href: ROUTES.protectPdf },
  { id: "unlock", name: "Unlock PDF", description: "Remove a known password", category: "Secure", icon: LockOpen, local: true, premium: false, href: ROUTES.unlockPdf },
  { id: "redact", name: "Redact PDF", description: "Black out text for good", category: "Secure", icon: Rows3, local: true, premium: false, href: ROUTES.redactPdf },
  { id: "remove-metadata", name: "Remove metadata", description: "Strip author and history", category: "Secure", icon: Tag, local: true, premium: false, href: ROUTES.removeMetadata },
];

export function getTool(id: string): Tool | undefined {
  return TOOLS.find((tool) => tool.id === id);
}
