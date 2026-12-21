import type { FaceDetector, ImageSegmenter } from "@mediapipe/tasks-vision";
import type { FaceBox } from "../utils/auto-fit";

/**
 * On-device face detection and person segmentation (MediaPipe, Apache-2.0).
 * The runtime and models are served from this site, so photos never leave
 * the browser. The library is loaded only when someone picks a photo.
 */

/** Must match the installed @mediapipe/tasks-vision version; see scripts/copy-mediapipe.mjs. */
export const MEDIAPIPE_VERSION = "1.5.0";
const WASM_PATH = `/mediapipe/${MEDIAPIPE_VERSION}/wasm`;
const FACE_MODEL = "/models/blaze_face_short_range-v1.tflite";
const SEGMENT_MODEL = "/models/selfie_segmenter-v1.tflite";

export class VisionUnavailableError extends Error {
  constructor(cause?: unknown) {
    super("On-device photo analysis is not available in this browser.", { cause });
    this.name = "VisionUnavailableError";
  }
}

type Vision = { faces: FaceDetector; segmenter: ImageSegmenter };

let loading: Promise<Vision> | null = null;

export function loadVision(): Promise<Vision> {
  loading ??= (async () => {
    const { FilesetResolver, FaceDetector, ImageSegmenter } = await import("@mediapipe/tasks-vision");
    const fileset = await FilesetResolver.forVisionTasks(WASM_PATH);
    const [faces, segmenter] = await Promise.all([
      FaceDetector.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: FACE_MODEL, delegate: "CPU" },
        runningMode: "IMAGE",
        minDetectionConfidence: 0.5,
      }),
      ImageSegmenter.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: SEGMENT_MODEL, delegate: "CPU" },
        runningMode: "IMAGE",
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      }),
    ]);
    return { faces, segmenter };
  })().catch((error: unknown) => {
    // Allow a retry on the next photo.
    loading = null;
    throw new VisionUnavailableError(error);
  });
  return loading;
}

/** The largest face in the photo, in image pixels, or null when none is found. */
export function detectFace(vision: Vision, image: ImageBitmap): FaceBox | null {
  const { detections } = vision.faces.detect(image);
  let best: FaceBox | null = null;
  for (const detection of detections) {
    const box = detection.boundingBox;
    if (!box || (best && box.width * box.height <= best.width * best.height)) continue;
    // BlazeFace keypoints: 0 = right eye, 1 = left eye (normalised).
    const [right, left] = detection.keypoints;
    best = {
      x: box.originX,
      y: box.originY,
      width: box.width,
      height: box.height,
      eyes:
        right && left ? { x: ((right.x + left.x) / 2) * image.width, y: ((right.y + left.y) / 2) * image.height } : undefined,
    };
  }
  return best;
}

/** Person mask: alpha 255 on the person, 0 on the background. */
export function segmentPerson(vision: Vision, image: ImageBitmap): HTMLCanvasElement | null {
  const result = vision.segmenter.segment(image);
  try {
    const mask = result.confidenceMasks?.[0];
    if (!mask) return null;
    const confidence = mask.getAsFloat32Array();
    const canvas = document.createElement("canvas");
    canvas.width = mask.width;
    canvas.height = mask.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const pixels = ctx.createImageData(mask.width, mask.height);
    for (let i = 0; i < confidence.length; i++) {
      pixels.data[i * 4 + 3] = Math.round(Math.min(1, Math.max(0, confidence[i] ?? 0)) * 255);
    }
    ctx.putImageData(pixels, 0, 0);
    return canvas;
  } finally {
    result.close();
  }
}
