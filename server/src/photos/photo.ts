// The image module of D-011 and D-033: the seed and POST /uploads both call processPhoto.
// Order (brief): the limits of D-028 → GPS read from the original's EXIF → HEIC decoded to pixels → rotated by its EXIF orientation →
// a large photo (1280 px on the long side, never enlarged) and a 320 × 240 thumbnail (centre crop, DESIGN.md → Photos),
// both progressive JPEG at quality 80 on white (answer A2 of the Bucata 4 plan), without any EXIF: sharp writes no metadata
// unless asked. Nothing is saved here: the caller decides where (Q-044). D-042 (2): a HEIC over PHOTO_MAX_PIXELS is refused from
// its header before it is decoded (heic-decode has no limit; one HEIC takes about 650 MB while it is decoded), and one photo
// is processed at a time: the others wait their turn.
import { PHOTO_MAX_BYTES, PHOTO_MAX_PIXELS, type PhotoType } from '@proiect/shared';
import exifr from 'exifr';
import decodeHeic from 'heic-decode';
import sharp, { type Sharp } from 'sharp';

export type Gps = { lat: number; lon: number };
/** width and height: the large photo's, for <img> (review of PR #4). */
export type ProcessedPhoto = { gps: Gps | null; large: Buffer; thumb: Buffer; width: number; height: number };

export class PhotoError extends Error {
  constructor(readonly code: 'too_large' | 'too_many_pixels' | 'unsupported_type' | 'unreadable') {
    super(code);
    this.name = 'PhotoError';
  }
}

// The brands of a HEIF file from a phone (ISO/IEC 23008-12); AVIF ("avif") is not one of them
const HEIC_BRANDS = new Set(['heic', 'heix', 'heim', 'heis', 'hevc', 'hevx', 'mif1', 'msf1']);

// The type comes from the first bytes, never from the file name or the MIME type the browser sends
function photoType(buf: Buffer): PhotoType | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.subarray(4, 8).toString('latin1') === 'ftyp' && HEIC_BRANDS.has(buf.subarray(8, 12).toString('latin1'))) return 'heic';
  return null;
}

// The GPS is only a suggestion of location (D-033): an EXIF that cannot be read gives none, not an error
async function readGps(buf: Buffer): Promise<Gps | null> {
  const gps = await exifr.gps(buf).catch(() => undefined);
  if (!gps) return null;
  const { latitude: lat, longitude: lon } = gps;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon };
}

// The largest image size a HEIF file declares (its "ispe" boxes, under meta → iprp → ipco), read without decoding it.
// A grid photo declares its tiles and the full image; the largest is the one decoded. Null when the file declares none.
function heicPixelCount(buf: Buffer): number | null {
  let most: number | null = null;
  const CONTAINERS: Record<string, number> = { meta: 4, iprp: 0, ipco: 0 }; // meta is a full box: 4 bytes of version and flags first
  const walk = (start: number, end: number) => {
    for (let at = start; at + 8 <= end;) {
      let size = buf.readUInt32BE(at);
      const type = buf.toString('latin1', at + 4, at + 8);
      if (size === 0) size = end - at; // the box runs to the end
      if (size < 8 || at + size > end) return;
      if (type === 'ispe' && size >= 20) most = Math.max(most ?? 0, buf.readUInt32BE(at + 12) * buf.readUInt32BE(at + 16));
      else if (type in CONTAINERS) walk(at + 8 + CONTAINERS[type]!, at + size);
      at += size;
    }
  };
  walk(0, buf.length);
  return most;
}

async function heicPixels(input: Buffer): Promise<Sharp> {
  const { width, height, data } = await decodeHeic({ buffer: input });
  return sharp(Buffer.from(data.buffer, data.byteOffset, data.byteLength), { raw: { width, height, channels: 4 } });
}

const jpeg = (img: Sharp) => img.flatten({ background: '#ffffff' }).jpeg({ quality: 80, progressive: true });

// D-042 (2): one photo at a time; each call waits for the one before it, whether that one worked or not
let queue: Promise<unknown> = Promise.resolve();
const oneAtATime = <T>(work: () => Promise<T>): Promise<T> => {
  const run = queue.then(work, work);
  queue = run.catch(() => undefined);
  return run;
};

// Q-047: the seed, which imports the owner's originals, skips only the size limit ({ sizeLimit: false }); every other check stays
export async function processPhoto(input: Buffer, { sizeLimit = true } = {}): Promise<ProcessedPhoto> {
  if (sizeLimit && input.length > PHOTO_MAX_BYTES) throw new PhotoError('too_large');
  const type = photoType(input);
  if (!type) throw new PhotoError('unsupported_type');
  if (type === 'heic') {
    const pixels = heicPixelCount(input);
    if (pixels === null) throw new PhotoError('unreadable');
    if (pixels > PHOTO_MAX_PIXELS) throw new PhotoError('too_many_pixels');
  }

  const gps = await readGps(input);
  return oneAtATime(async () => {
    try {
      // D-002: heic-decode gives the RGBA pixels with the rotation stored in the HEIC (irot) already applied, straight to sharp;
      // raw pixels carry no EXIF orientation, so rotate() does nothing more for them
      const image = (type === 'heic' ? await heicPixels(input) : sharp(input, { limitInputPixels: PHOTO_MAX_PIXELS })).rotate();
      const [large, thumb] = await Promise.all([
        jpeg(image.clone().resize(1280, 1280, { fit: 'inside', withoutEnlargement: true })).toBuffer({ resolveWithObject: true }),
        jpeg(image.clone().resize(320, 240, { fit: 'cover', position: 'centre' })).toBuffer(),
      ]);
      return { gps, large: large.data, thumb, width: large.info.width, height: large.info.height };
    } catch {
      throw new PhotoError('unreadable');
    }
  });
}
