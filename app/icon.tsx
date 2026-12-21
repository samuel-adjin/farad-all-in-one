import { brandIcon } from "@/lib/seo/brand-icon";

export const contentType = "image/png";

/** Sizes the web app manifest and browsers ask for. */
export function generateImageMetadata() {
  return [
    { id: "192", size: { width: 192, height: 192 }, contentType },
    { id: "512", size: { width: 512, height: 512 }, contentType },
  ];
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  return brandIcon(Number(await id));
}
