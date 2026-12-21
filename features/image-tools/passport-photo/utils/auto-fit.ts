import { cropRect, MAX_ZOOM, MIN_ZOOM, specPixels, type Crop, type PhotoSpec } from "./photo-specs";

/** A detected face in source-image pixels. */
export type FaceBox = {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Midpoint between the eyes, when the detector found them. */
  eyes?: { x: number; y: number };
};

/**
 * Face detectors box roughly brow-to-chin. Passport rules measure crown to
 * chin, so the box is stretched upwards to cover the top of the head.
 */
const CROWN_ABOVE_BOX = 0.4;
const CHIN_BELOW_BOX = 0.05;
/** Where the eyes sit between crown (0) and chin (1) on a typical head. */
export const EYES_DOWN_HEAD = 0.47;

export function headExtent(face: FaceBox) {
  const crown = face.y - face.height * CROWN_ABOVE_BOX;
  const chin = face.y + face.height * (1 + CHIN_BELOW_BOX);
  const eyesY = face.eyes?.y ?? crown + (chin - crown) * EYES_DOWN_HEAD;
  const centerX = face.eyes?.x ?? face.x + face.width / 2;
  return { crown, chin, height: chin - crown, eyesY, centerX };
}

const mid = ([low, high]: readonly [number, number]) => (low + high) / 2;

/** The crop that puts the head at the size and height the spec asks for. */
export function autoCrop(image: { width: number; height: number }, face: FaceBox, spec: PhotoSpec): Crop {
  const size = specPixels(spec);
  const aspect = size.width / size.height;
  const head = headExtent(face);
  const frameHeight = head.height / mid(spec.headRatio);
  const coverWidth = Math.min(image.width, image.height * aspect);
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, coverWidth / (frameHeight * aspect)));
  // The zoom may be clamped, so place the eyes using the real frame height.
  const realHeight = coverWidth / zoom / aspect;
  const frameTop = head.eyesY - (1 - mid(spec.eyeLine)) * realHeight;
  const centerY = frameTop + realHeight / 2;
  return cropRect(image, aspect, {
    zoom,
    offsetX: (head.centerX - image.width / 2) / image.width,
    offsetY: (centerY - image.height / 2) / image.height,
  }).crop;
}

export type HeadCheck = "ok" | "too-small" | "too-large";

/** Whether the head in the current crop falls within the spec's range. */
export function checkHeadSize(image: { width: number; height: number }, face: FaceBox, spec: PhotoSpec, crop: Crop): HeadCheck {
  const size = specPixels(spec);
  const rect = cropRect(image, size.width / size.height, crop);
  const ratio = headExtent(face).height / rect.height;
  // A small tolerance, because the crown is an estimate.
  if (ratio < spec.headRatio[0] - 0.03) return "too-small";
  if (ratio > spec.headRatio[1] + 0.03) return "too-large";
  return "ok";
}
