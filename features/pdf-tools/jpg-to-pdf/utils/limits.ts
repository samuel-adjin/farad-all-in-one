import { PLANS } from "@/config/plans";

export const MAX_IMAGES = 50;
/** Each image is checked against the free plan's per-file limit. */
export const MAX_IMAGE_BYTES = PLANS.free.maxFileBytes;
export const IMAGE_ACCEPT = "image/jpeg,image/png,.jpg,.jpeg,.png";
