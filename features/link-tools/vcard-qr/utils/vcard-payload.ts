/** Builds a vCard 3.0 contact, the version phone cameras import most reliably. */

export type ContactDetails = {
  firstName: string;
  lastName: string;
  organization: string;
  title: string;
  phone: string;
  email: string;
  website: string;
  address: string;
};

export const EMPTY_CONTACT: ContactDetails = {
  firstName: "",
  lastName: "",
  organization: "",
  title: "",
  phone: "",
  email: "",
  website: "",
  address: "",
};

/** Escapes per RFC 2426: backslash, comma, semicolon and line breaks. */
export function escapeVcard(value: string): string {
  return value
    .trim()
    .replace(/\\/g, "\\\\")
    .replace(/([,;])/g, "\\$1")
    .replace(/\r?\n/g, "\\n");
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ContactCheck =
  | { ok: true; payload: string; displayName: string }
  | { ok: false; field: keyof ContactDetails; error: string };

export function buildVcard(contact: ContactDetails): ContactCheck {
  const first = contact.firstName.trim();
  const last = contact.lastName.trim();
  const org = contact.organization.trim();
  if (!first && !last && !org) return { ok: false, field: "firstName", error: "Enter a name or an organization." };
  if (contact.email.trim() && !EMAIL_PATTERN.test(contact.email.trim())) {
    return { ok: false, field: "email", error: "Enter an email like name@example.com." };
  }
  if (contact.phone.trim() && !/^[+\d][\d\s().-]{2,}$/.test(contact.phone.trim())) {
    return { ok: false, field: "phone", error: "Use digits, spaces and an optional leading +." };
  }

  const displayName = [first, last].filter(Boolean).join(" ") || org;
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:${escapeVcard(last)};${escapeVcard(first)};;;`, `FN:${escapeVcard(displayName)}`];
  if (org) lines.push(`ORG:${escapeVcard(org)}`);
  if (contact.title.trim()) lines.push(`TITLE:${escapeVcard(contact.title)}`);
  if (contact.phone.trim()) lines.push(`TEL;TYPE=CELL:${contact.phone.trim()}`);
  if (contact.email.trim()) lines.push(`EMAIL;TYPE=INTERNET:${contact.email.trim()}`);
  if (contact.website.trim()) lines.push(`URL:${escapeVcard(contact.website)}`);
  if (contact.address.trim()) lines.push(`ADR;TYPE=WORK:;;${escapeVcard(contact.address)};;;;`);
  lines.push("END:VCARD");
  return { ok: true, payload: lines.join("\r\n"), displayName };
}
