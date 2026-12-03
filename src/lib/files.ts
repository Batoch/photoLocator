/** Extensions accepted by the file picker; see ACCEPT below for why we don't use image/*. */
const EXTENSIONS = ["jpg", "jpeg", "png", "heic", "heif", "avif", "webp", "tif", "tiff"];

/**
 * Value for <input accept>. Android strips the GPS data of photos picked through
 * `accept="image/*"` (it opens the photo picker), so list extensions instead.
 */
export const ACCEPT = EXTENSIONS.map((e) => `.${e}`).join(",");

/** Browsers often report an empty MIME type for HEIC/HEIF (and sometimes TIFF). */
export function isSupportedImage(file: File): boolean {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return file.type.startsWith("image/") || EXTENSIONS.includes(ext);
}
