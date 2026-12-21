import type { ToolGuideContent } from "@/components/shared/tool-structured-data";
import { PLANS } from "@/config/plans";
import { GuideFaq, GuideHowTo, GuideRelatedTools } from "@/features/pdf-tools/sign";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";

const STEPS = [
  { title: "Add your PDF form", body: "Choose a PDF, or drop it on the page. Fillable fields are found for you. Nothing is uploaded." },
  {
    title: "Fill it in and sign",
    body: "Type into the fields, tick the boxes and pick from the lists. Add your signature, the date or text anywhere, even on forms without fields.",
  },
  { title: "Download", body: "Your filled PDF is saved as a new file on your device. The original stays as it was." },
];

const FAQ = [
  {
    q: "Do I need an account to fill a PDF form?",
    a: "No. Filling and signing a form yourself is free and needs no account or email address.",
  },
  {
    q: "Is my form uploaded?",
    a: "No. Everything runs in your browser using your device’s memory. Your PDF, what you type and your signature stay on your computer or phone, and closing the tab clears them.",
  },
  {
    q: "What if my PDF has no fillable fields?",
    a: "You can still complete it: type text or the date and place it on the lines, and add your signature where it’s needed. Use the keyboard or drag to line things up.",
  },
  {
    q: "What does “Flatten form” do?",
    a: "It turns the fields into part of the page, so what you typed can’t be changed in a PDF reader. Leave it off if you or someone else needs to edit the form later.",
  },
  {
    q: "Is this a legally binding signature?",
    a: "This adds a picture of your signature to the page, like signing a printout. It isn’t a certificate-based digital signature and doesn’t prove who signed. Check what the person asking for the form needs.",
  },
  {
    q: "Which forms can’t be filled here?",
    a: "Forms built only in Adobe’s XFA format, and forms that rely on scripts to calculate totals or check answers. Scripts don’t run here, so check calculated fields yourself. Characters outside standard PDF fonts, such as Chinese or emoji, can’t be typed into fields yet.",
  },
  {
    q: "Is there a size limit?",
    a: `Filling takes PDFs up to ${formatBytes(PLANS.free.maxFileBytes)}. Password-protected PDFs need their password removed first.`,
  },
];

const RELATED = ["sign", "request-signatures", "edit", "add-text", "protect"];

export const FillSignHowTo = () => <GuideHowTo id="fill-sign-howto" title="How to fill and sign a PDF form" steps={STEPS} />;
export const FillSignFaq = () => <GuideFaq id="fill-sign-faq" items={FAQ} />;
export const FillSignRelatedTools = () => <GuideRelatedTools id="fill-sign-related" tools={RELATED} />;

export const FILL_SIGN_GUIDE: ToolGuideContent = {
  howToTitle: "How to fill and sign a PDF form",
  steps: STEPS,
  faq: FAQ,
};
