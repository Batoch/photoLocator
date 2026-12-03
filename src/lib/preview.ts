/**
 * Finds a way to display a photo:
 * 1. the file itself, when the browser can decode it (Safari also reads HEIC and TIFF);
 * 2. for HEIC/HEIF, a JPEG decoded with libheif (heic-to, ~3 MB, loaded only then);
 * 3. the small JPEG thumbnail embedded in the EXIF data.
 */

export interface Preview {
  url: string;
  /** "original" when the browser displays the file as is. */
  source: "original" | "decoded" | "thumbnail";
}

function canDisplay(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.addEventListener("load", () => resolve(img.naturalWidth > 0));
    img.addEventListener("error", () => resolve(false));
    img.src = url;
  });
}

export function isHeicName(file: File): boolean {
  return /\.hei[cf]$/i.test(file.name) || /image\/hei[cf]/.test(file.type);
}

export async function makePreview(file: File, thumbnail?: Blob): Promise<Preview | null> {
  const original = URL.createObjectURL(file);
  if (await canDisplay(original)) return { url: original, source: "original" };
  URL.revokeObjectURL(original);

  if (isHeicName(file)) {
    try {
      const { heicTo } = await import("heic-to");
      const jpeg = await heicTo({ blob: file, type: "image/jpeg", quality: 0.85 });
      return { url: URL.createObjectURL(jpeg), source: "decoded" };
    } catch {
      // fall through to the thumbnail
    }
  }

  if (thumbnail) {
    const url = URL.createObjectURL(thumbnail);
    if (await canDisplay(url)) return { url, source: "thumbnail" };
    URL.revokeObjectURL(url);
  }
  return null;
}
