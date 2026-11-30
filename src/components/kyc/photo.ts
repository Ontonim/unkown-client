/**
 * Makes a phone photo small enough to upload quickly: at most 2000 px on its
 * long side, as a JPEG. Runs in the browser. A photo the browser can't draw
 * (HEIC in Chrome, for example) is sent as it is.
 */

const MAX_SIDE = 2000;
const QUALITY = 0.85;
/** Below this the text on an ID is hard to read. */
const MIN_SHORT_SIDE = 600;

export type PreparedPhoto = { file: File; tooSmall: boolean };

export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return { file, tooSmall: false };
  }

  const { width, height } = bitmap;
  const tooSmall = Math.min(width, height) < MIN_SHORT_SIDE;
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  if (scale === 1 && file.type === "image/jpeg") {
    bitmap.close();
    return { file, tooSmall };
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
  if (!blob) return { file, tooSmall };
  const name = file.name.replace(/\.[^.]+$/, "") || "photo";
  return { file: new File([blob], `${name}.jpg`, { type: "image/jpeg" }), tooSmall };
}
