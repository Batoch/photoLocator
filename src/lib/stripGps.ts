/**
 * Removes the location from a JPEG without re-encoding it (no quality loss):
 * - the GPS IFD of the EXIF data is unlinked from IFD0 and its bytes are zeroed;
 * - XMP packets that mention GPS (exif:GPSLatitude… written by editors) are dropped.
 * Everything else (date, camera, orientation, thumbnail…) is kept.
 */

const GPS_IFD_TAG = 0x8825;
const TYPE_SIZES: Record<number, number> = {
  1: 1,
  2: 1,
  3: 2,
  4: 4,
  5: 8,
  6: 1,
  7: 1,
  8: 2,
  9: 4,
  10: 8,
  11: 4,
  12: 8,
};

const EXIF_HEADER = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00]; // "Exif\0\0"
const XMP_HEADERS = ["http://ns.adobe.com/xap/1.0/\0", "http://ns.adobe.com/xmp/extension/\0"];

export function isJpeg(bytes: Uint8Array): boolean {
  return bytes[0] === 0xff && bytes[1] === 0xd8;
}

function startsWith(bytes: Uint8Array, offset: number, prefix: ArrayLike<number>): boolean {
  for (let i = 0; i < prefix.length; i++) if (bytes[offset + i] !== prefix[i]) return false;
  return true;
}

const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));

/** Unlinks and wipes the GPS IFD of a TIFF structure, in place. Returns true if one was found. */
function wipeGpsIfd(tiff: DataView): boolean {
  const little = tiff.getUint16(0) === 0x4949;
  const u16 = (o: number) => tiff.getUint16(o, little);
  const u32 = (o: number) => tiff.getUint32(o, little);
  const inBounds = (o: number, len: number) => o >= 0 && o + len <= tiff.byteLength;

  const ifd0 = u32(4);
  if (!inBounds(ifd0, 2)) return false;
  const count = u16(ifd0);
  const end = ifd0 + 2 + count * 12; // position of the "next IFD" offset
  if (!inBounds(ifd0, 2 + count * 12 + 4)) return false;

  for (let i = 0; i < count; i++) {
    const entry = ifd0 + 2 + i * 12;
    if (u16(entry) !== GPS_IFD_TAG) continue;
    const gps = u32(entry + 8);

    // Zero the GPS IFD: its entries and the out-of-line values they point to.
    if (inBounds(gps, 2)) {
      const n = u16(gps);
      if (inBounds(gps, 2 + n * 12 + 4)) {
        for (let j = 0; j < n; j++) {
          const e = gps + 2 + j * 12;
          const size = (TYPE_SIZES[u16(e + 2)] ?? 1) * u32(e + 4);
          const valueOffset = u32(e + 8);
          if (size > 4 && inBounds(valueOffset, size)) {
            for (let k = 0; k < size; k++) tiff.setUint8(valueOffset + k, 0);
          }
        }
        for (let k = 0; k < 2 + n * 12 + 4; k++) tiff.setUint8(gps + k, 0);
      }
    }

    // Remove the entry from IFD0: shift the following entries and the next-IFD offset up by 12 bytes.
    for (let k = entry; k < end + 4 - 12; k++) tiff.setUint8(k, tiff.getUint8(k + 12));
    for (let k = end + 4 - 12; k < end + 4; k++) tiff.setUint8(k, 0);
    tiff.setUint16(ifd0, count - 1, little);
    return true;
  }
  return false;
}

/** Returns the JPEG without its location, or null when the file isn't a JPEG. */
export function stripGpsFromJpeg(input: ArrayBuffer): Uint8Array<ArrayBuffer> | null {
  const bytes = new Uint8Array(input.slice(0));
  if (!isJpeg(bytes)) return null;

  const keep: Array<[number, number]> = [[0, 2]];
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) return null; // corrupt
    const marker = bytes[offset + 1];
    if (marker === 0xff) {
      offset++; // fill byte
      continue;
    }
    // Start of scan: the rest is image data.
    if (marker === 0xda) break;
    const length = (bytes[offset + 2] << 8) | bytes[offset + 3];
    const segmentEnd = offset + 2 + length;
    if (segmentEnd > bytes.length) return null;
    const data = offset + 4;

    let drop = false;
    if (marker === 0xe1) {
      if (startsWith(bytes, data, EXIF_HEADER)) {
        const tiffStart = data + EXIF_HEADER.length;
        wipeGpsIfd(new DataView(bytes.buffer, tiffStart, segmentEnd - tiffStart));
      } else if (XMP_HEADERS.some((h) => startsWith(bytes, data, ascii(h)))) {
        const xmp = new TextDecoder().decode(bytes.subarray(data, segmentEnd));
        drop = /GPS(Latitude|Longitude)/.test(xmp);
      }
    }
    if (!drop) keep.push([offset, segmentEnd]);
    offset = segmentEnd;
  }
  keep.push([offset, bytes.length]);

  const out = new Uint8Array(keep.reduce((n, [a, b]) => n + b - a, 0));
  let pos = 0;
  for (const [a, b] of keep) {
    out.set(bytes.subarray(a, b), pos);
    pos += b - a;
  }
  return out;
}

/** Re-encodes any displayable image as a JPEG, which drops all metadata (used for non-JPEG files). */
export async function reencodeAsJpeg(imageUrl: string): Promise<Blob> {
  const img = new Image();
  img.src = imageUrl;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  canvas.getContext("2d")!.drawImage(img, 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/jpeg", 0.92),
  );
}

/** "IMG_1234.HEIC" → "IMG_1234-no-gps.jpg" */
export function strippedName(name: string, ext?: string): string {
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  return `${base}-no-gps${ext ?? (dot > 0 ? name.slice(dot) : ".jpg")}`;
}
