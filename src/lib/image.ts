const MAX_SIDE = 1600;
const QUALITY = 0.8;

/**
 * Shrink a photo and re-encode it as WebP in the browser before upload.
 * Redrawing it also drops hidden metadata such as the GPS location.
 * Safari can't encode WebP, so it gets a JPEG instead.
 */
export async function compressPhoto(file: File): Promise<{ blob: Blob; ext: "webp" | "jpg" }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available.");
  // JPEG has no transparency, so put see-through images on white.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY));

  // Browsers that can't encode WebP silently return a PNG, so check the type.
  const webp = await encode("image/webp");
  if (webp?.type === "image/webp") return { blob: webp, ext: "webp" };

  const jpeg = await encode("image/jpeg");
  if (jpeg?.type === "image/jpeg") return { blob: jpeg, ext: "jpg" };
  throw new Error("Could not encode the photo.");
}
