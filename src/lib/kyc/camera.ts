/**
 * The identity check takes its photos with the camera, live in the page:
 * there is no file upload, so a photo is always one taken just now. These
 * are the parts that don't need React: what went wrong when the camera
 * wouldn't open, and turning a video frame into a photo to upload.
 */

/** Why the camera didn't open. */
export type CameraProblem = "denied" | "no_camera" | "in_use" | "unsupported";

/** Sorts the browser's getUserMedia error into what the investor can do about it. */
export function cameraProblem(error: unknown): CameraProblem {
  const name = error && typeof error === "object" && "name" in error ? String((error as { name: unknown }).name) : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") return "denied";
  if (name === "NotFoundError" || name === "DevicesNotFoundError" || name === "OverconstrainedError") return "no_camera";
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") return "in_use";
  return "unsupported";
}

/**
 * What to ask the browser for, best first. Some webcams and older phones
 * refuse a large picture or a preferred side with an error instead of giving
 * what they have, so each next one asks for less.
 */
export const cameraRequests = (facing: "environment" | "user"): MediaStreamConstraints[] => [
  { audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } } },
  { audio: false, video: { facingMode: { ideal: facing } } },
  { audio: false, video: true },
];

/** What to tell the investor, and what to do next. */
export const cameraProblemText: Record<CameraProblem, { title: string; body: string }> = {
  denied: {
    title: "Allow the camera to continue",
    body: "Your browser blocked the camera. Tap the lock or camera icon next to the address, allow the camera, then try again.",
  },
  no_camera: {
    title: "We couldn't find a camera",
    body: "Take the photos on a phone or a computer with a camera. On a computer, scan the code below to carry on from your phone.",
  },
  in_use: {
    title: "The camera is busy",
    body: "Another app or tab may be using it. Close it, then try again.",
  },
  unsupported: {
    title: "This browser can't open the camera",
    body: "Open this page in Chrome or Safari on your phone. On a computer, scan the code below to carry on there.",
  },
};

/** Problems the investor can't fix on this device: they carry on from their phone. */
export const needsAnotherDevice = (problem: CameraProblem) => problem === "no_camera" || problem === "unsupported";

/** At most this many pixels on the long side: sharp enough to read an ID, small enough to upload on mobile data. */
export const MAX_SIDE = 2000;
/** Below this the text on an ID is hard to read. */
export const MIN_SHORT_SIDE = 600;

/** The size a frame is saved at: the camera's own size, scaled down to MAX_SIDE. */
export function photoSize(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** A frame too small to read an ID from (a low-resolution webcam). */
export const isTooSmall = (width: number, height: number) => Math.min(width, height) < MIN_SHORT_SIDE;

/**
 * The video's current frame as a JPEG file. The front camera's preview is
 * mirrored like a mirror is, but the photo is saved the right way round.
 */
export async function captureFrame(video: HTMLVideoElement, name: string): Promise<File | null> {
  const { videoWidth, videoHeight } = video;
  if (!videoWidth || !videoHeight) return null;
  const size = photoSize(videoWidth, videoHeight);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(video, 0, 0, size.width, size.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
  return blob ? new File([blob], `${name}.jpg`, { type: "image/jpeg", lastModified: Date.now() }) : null;
}
