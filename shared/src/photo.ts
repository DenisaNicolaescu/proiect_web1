// D-028: a sesizare has one photo, JPEG, PNG or HEIC, at most 10 MB; the resolution photo has the same limits.
// Client and server check the same values. 10 MB is 10 × 1024 × 1024 bytes (answer A4 of the Bucata 4 plan).
export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;
export const PHOTO_TYPES = ['jpeg', 'png', 'heic'] as const;
export type PhotoType = (typeof PHOTO_TYPES)[number];
/** D-042 (2): a HEIC over 50 megapixels is refused from its header, before it is decoded. */
export const PHOTO_MAX_PIXELS = 50_000_000;
