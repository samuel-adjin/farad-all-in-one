import { ROUTES } from "@/config/routes";

export const guidePath = (guide: { slug: string }) => `${ROUTES.guides}/${guide.slug}`;
