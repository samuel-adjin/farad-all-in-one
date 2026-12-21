/** How-to articles. Each answers one common question and links to the tool that solves it. */

export type GuideSection = {
  heading: string;
  paragraphs?: readonly string[];
  /** Rendered as a numbered list. */
  steps?: readonly string[];
  /** Rendered as a bulleted list. */
  bullets?: readonly string[];
};

export type GuideArticle = {
  slug: string;
  title: string;
  description: string;
  /** ISO date the content was last reviewed. */
  updated: string;
  readingMinutes: number;
  intro: string;
  /** The main tool this guide leads to. */
  toolId: string;
  sections: readonly GuideSection[];
  relatedToolIds: readonly string[];
};

export const GUIDES: readonly GuideArticle[] = [
  {
    slug: "reduce-pdf-size-for-email",
    title: "How to reduce PDF size for email",
    description: "Why PDFs get too big to send, and four ways to make them small enough for Gmail, Outlook and upload forms, free.",
    updated: "2026-12-21",
    readingMinutes: 4,
    intro:
      "Most email services cap attachments at 20–25 MB, and many upload forms allow far less. Here’s why PDFs get large and how to shrink them without ruining them.",
    toolId: "compress",
    sections: [
      {
        heading: "Why PDFs get so big",
        bullets: [
          "Scanned pages are photos, often saved at high resolution.",
          "Embedded images are kept at full size even if they display small.",
          "Fonts, form fields and editing history add to the file.",
        ],
      },
      {
        heading: "Compress the PDF",
        paragraphs: [
          "Compression is the quickest fix. Lossless compression tidies the file’s structure and keeps text selectable. Stronger compression redraws pages as images at a lower resolution, which can cut a scanned PDF by 80% or more.",
        ],
        steps: [
          "Open Compress PDF and choose your file.",
          "Start with Strong for email. Use Extreme only if it’s still too big.",
          "Download the smaller copy and check that it reads well before sending.",
        ],
      },
      {
        heading: "Have a strict limit? Compress to an exact size",
        paragraphs: [
          "If a form says “maximum 200 KB”, use a target-size page such as Compress PDF to 200 KB. It tries the gentlest settings first and stops as soon as the file fits.",
        ],
      },
      {
        heading: "Still too big? Split it",
        paragraphs: [
          "Very long documents may never fit one limit. Split the PDF into parts and send them separately, or remove pages the recipient doesn’t need.",
        ],
      },
      {
        heading: "Keep your documents private",
        paragraphs: [
          "Many online compressors upload your file to their servers. Inkwell compresses in your browser, so contracts, payslips and ID scans never leave your device.",
        ],
      },
    ],
    relatedToolIds: ["compress", "split", "pdf-info", "merge"],
  },
  {
    slug: "combine-pdf-files",
    title: "How to combine PDF files into one",
    description: "Merge several PDFs into a single document in the order you want, on a computer or phone, without installing anything.",
    updated: "2026-12-21",
    readingMinutes: 3,
    intro:
      "Sending one tidy PDF beats attaching five. Merging takes under a minute, works on any device and doesn’t need Adobe Acrobat.",
    toolId: "merge",
    sections: [
      {
        heading: "Merge PDFs in your browser",
        steps: [
          "Open Merge PDF and add two or more files, or drop them on the page.",
          "Drag the files into the order you want. Switch to Pages to leave pages out or move single pages.",
          "Select Merge and download your combined PDF.",
        ],
      },
      {
        heading: "Tips for a clean result",
        bullets: [
          "Rotate sideways scans first with Rotate pages, so everything reads the same way.",
          "Add page numbers after merging so the final order is numbered correctly.",
          "Compress the merged file if it’s going by email.",
        ],
      },
      {
        heading: "Have photos instead of PDFs?",
        paragraphs: ["Turn JPG or PNG photos into a PDF with JPG to PDF first, then merge them with your other documents."],
      },
    ],
    relatedToolIds: ["merge", "reorder", "page-numbers", "jpg-to-pdf"],
  },
  {
    slug: "sign-a-pdf-without-printing",
    title: "How to sign a PDF without printing it",
    description: "Add your signature to a PDF on a computer or phone in a minute: no printer, scanner or account needed.",
    updated: "2026-12-21",
    readingMinutes: 3,
    intro: "Printing, signing and scanning a document takes ten minutes and a printer. Signing the PDF directly takes one.",
    toolId: "sign",
    sections: [
      {
        heading: "Sign in three steps",
        steps: [
          "Open Sign PDF and choose your document.",
          "Type your name in a handwriting style, draw your signature, or upload a picture of it.",
          "Place it on the page, add the date if needed, and download the signed copy.",
        ],
      },
      {
        heading: "Need forms filled in too?",
        paragraphs: ["Use Fill & sign to complete form fields and sign in one go."],
      },
      {
        heading: "Make a reusable signature image",
        paragraphs: [
          "If you sign often, make a transparent PNG with the Signature maker and keep it handy for documents and email signatures.",
        ],
      },
      {
        heading: "Is it legally valid?",
        paragraphs: [
          "Many everyday documents accept a signature added this way, but rules vary by country and document type. An image of a signature isn’t a verified digital signature, so check what the recipient requires for contracts with legal weight.",
        ],
      },
    ],
    relatedToolIds: ["sign", "fill-sign", "signature-maker", "merge"],
  },
  {
    slug: "make-a-passport-photo-at-home",
    title: "How to make a passport photo at home",
    description: "Take, crop and print a passport or visa photo yourself, with tips that help it get accepted.",
    updated: "2026-12-21",
    readingMinutes: 5,
    intro:
      "A phone camera and a plain wall are enough for a passport photo. The tricky parts are lighting and the exact crop, so here’s how to get both right.",
    toolId: "passport-photo",
    sections: [
      {
        heading: "Take the photo",
        bullets: [
          "Stand about half a metre in front of a plain white or off-white wall.",
          "Face a window for soft, even light, with no shadows on your face or the wall.",
          "Have someone else take it at eye level, from about 1.5 metres away. Don’t use a selfie.",
          "Look straight at the camera with a neutral expression and your mouth closed. Remove glasses.",
        ],
      },
      {
        heading: "Crop it to the right size",
        steps: [
          "Open the Passport photo maker and choose your photo.",
          "Pick your country’s size, such as 2 × 2 in for the US or 35 × 45 mm for the UK and EU.",
          "Fit your head inside the dashed oval, then make the photo.",
        ],
      },
      {
        heading: "Print it",
        paragraphs: [
          "Download the 4 × 6 in print sheet and print it at 100% scale (“actual size”) on photo paper at home, or send it to a photo kiosk. Cut along the grey lines.",
        ],
      },
      {
        heading: "Applying online?",
        paragraphs: [
          "Upload the digital photo instead. If the form has a file size limit, such as 50 KB, choose it under Upload size limit and we’ll keep the exact pixel size.",
          "Always check the official guidance for your country before you submit, as requirements change.",
        ],
      },
    ],
    relatedToolIds: ["passport-photo", "resize-image", "signature-maker"],
  },
  {
    slug: "resize-image-for-online-forms",
    title: "How to resize a photo for online forms",
    description: "Get a photo or signature scan under limits like 20 KB, 50 KB or 100 KB and to exact pixel sizes, without losing too much quality.",
    updated: "2026-12-21",
    readingMinutes: 4,
    intro:
      "Exam, job and government portals often reject photos that are a few kilobytes too big or the wrong dimensions. Here’s how to hit both limits in one go.",
    toolId: "resize-image",
    sections: [
      {
        heading: "Read the requirements first",
        bullets: [
          "File size: for example “between 10 KB and 50 KB”.",
          "Dimensions: for example “200 × 230 pixels”.",
          "Format: usually JPG. PNG files are larger for photos.",
        ],
      },
      {
        heading: "Resize to fit",
        steps: [
          "Open Resize image and choose your photo.",
          "Choose the maximum file size, or type an exact number of KB.",
          "If the form asks for pixels, type the width and height and untick Keep proportions for an exact size.",
          "Keep JPG selected, resize and download.",
        ],
      },
      {
        heading: "Why quality comes first",
        paragraphs: [
          "We lower JPEG quality before touching the dimensions, because a slightly softer image at full size usually looks better than a sharp, tiny one. Dimensions only shrink when quality alone can’t reach the limit.",
        ],
      },
      {
        heading: "Scanning a signature?",
        paragraphs: [
          "Sign on white paper with a dark pen, photograph it in good light, then resize it. Or make one with the Signature maker.",
        ],
      },
    ],
    relatedToolIds: ["resize-image", "passport-photo", "signature-maker", "jpg-to-pdf"],
  },
  {
    slug: "share-wifi-with-a-qr-code",
    title: "How to share your Wi-Fi with a QR code",
    description: "Let guests join your Wi-Fi by scanning a code with their phone camera: no reading out long passwords.",
    updated: "2026-12-21",
    readingMinutes: 3,
    intro:
      "A Wi-Fi QR code lets anyone with an iPhone or Android phone join your network by pointing their camera at it. It’s ideal for homes, offices, cafés and holiday rentals.",
    toolId: "wifi-qr",
    sections: [
      {
        heading: "Make the code",
        steps: [
          "Open the Wi-Fi QR code generator.",
          "Type your network name and password exactly as they are on your router.",
          "Choose WPA/WPA2/WPA3 unless your router says otherwise, then download the PNG.",
        ],
      },
      {
        heading: "Where to put it",
        bullets: [
          "A framed print by the door or on the fridge.",
          "Table cards in a café or meeting room.",
          "The welcome guide of a holiday rental.",
        ],
      },
      {
        heading: "Security tips",
        paragraphs: [
          "Anyone who can see the code can join, so use a guest network for visitors if your router supports one. Make a new code whenever you change the password.",
        ],
      },
    ],
    relatedToolIds: ["wifi-qr", "vcard-qr", "link-to-qr"],
  },
  {
    slug: "make-an-invoice",
    title: "How to make an invoice as a freelancer",
    description: "What to put on an invoice, how to handle tax and discounts, and how to make a professional PDF for free.",
    updated: "2026-12-21",
    readingMinutes: 5,
    intro:
      "A clear invoice gets paid faster. Here’s what every invoice needs and how to make one in a couple of minutes without paid software.",
    toolId: "invoice-generator",
    sections: [
      {
        heading: "What an invoice should include",
        bullets: [
          "Your name or business name and contact details.",
          "Your client’s name and address.",
          "A unique invoice number, such as INV-0001, INV-0002.",
          "The issue date and the payment due date.",
          "Each item or service, with quantity, unit price and amount.",
          "Subtotal, any discount, tax and the total due, with the currency.",
          "How to pay you: bank details or a payment link.",
        ],
      },
      {
        heading: "Make the PDF",
        steps: [
          "Open the Invoice generator and fill in your details and your client’s.",
          "Add your line items. Totals update as you type.",
          "Add a discount or tax if needed, and your payment terms in Notes.",
          "Create the invoice PDF and send it.",
        ],
      },
      {
        heading: "Tax and discounts",
        paragraphs: [
          "Discounts are taken off the subtotal first, then tax is added to the discounted amount. Rename the tax to VAT, GST or sales tax to match where you work. Tax rules vary, so check with an accountant if you’re unsure what to charge.",
        ],
      },
      {
        heading: "Keep your numbering consistent",
        paragraphs: [
          "Nothing is saved after you close the tab, so keep a copy of each PDF and note the last number you used.",
        ],
      },
    ],
    relatedToolIds: ["invoice-generator", "sign", "merge", "signature-maker"],
  },
  {
    slug: "password-protect-a-pdf",
    title: "How to password-protect a PDF",
    description: "Lock a PDF with a password so only people you trust can open it, and what to do if you need to remove it later.",
    updated: "2026-12-21",
    readingMinutes: 3,
    intro:
      "Sending a payslip, ID scan or contract? A password means anyone who gets hold of the file can’t simply open it. Use a long, unique password for anything sensitive.",
    toolId: "protect",
    sections: [
      {
        heading: "Add a password",
        steps: [
          "Open Protect PDF and choose your file.",
          "Type a strong password and confirm it.",
          "Download the protected copy.",
        ],
      },
      {
        heading: "Share the password safely",
        paragraphs: [
          "Don’t send the password in the same email as the file. Text it, say it on a call, or use a different app.",
        ],
      },
      {
        heading: "Need to remove it later?",
        paragraphs: ["If you know the password, Unlock PDF removes it so the file opens without one."],
      },
      {
        heading: "Hiding parts of a document instead?",
        paragraphs: ["Use Redact PDF to black out text for good before sharing, rather than relying on a password."],
      },
    ],
    relatedToolIds: ["protect", "unlock", "redact", "remove-metadata"],
  },
];

export function getGuide(slug: string): GuideArticle | undefined {
  return GUIDES.find((guide) => guide.slug === slug);
}
