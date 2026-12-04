/** Extensions accepted by the file picker; see ACCEPT below for why we don't use image/*. */
const EXTENSIONS = ["jpg", "jpeg", "png", "heic", "heif", "avif", "webp", "tif", "tiff"];

export const IS_ANDROID = typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);

/**
 * Value for <input accept>. Chrome on Android opens the system photo picker, which removes the
 * location from photos, whenever every accepted type is an image or a video (extensions included).
 * A non-image type makes it open the regular file chooser, which keeps the original file.
 */
export function acceptFor(android: boolean): string {
  const types = EXTENSIONS.map((e) => `.${e}`);
  if (android) types.push("application/octet-stream");
  return types.join(",");
}

export const ACCEPT = acceptFor(IS_ANDROID);

/** Browsers often report an empty MIME type for HEIC/HEIF (and sometimes TIFF). */
export function isSupportedImage(file: File): boolean {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return file.type.startsWith("image/") || EXTENSIONS.includes(ext);
}
