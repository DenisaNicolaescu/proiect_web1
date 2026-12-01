// Bucata 4: the image module of D-011 and D-033 (GPS read, resize, EXIF stripped, HEIC) and the limits of D-028.
// The test photos are made here with sharp, the GPS written with withExif (IFD3); no photo with GPS is committed (D-010).
import { existsSync, readFileSync } from 'node:fs';
import { PHOTO_MAX_BYTES, PHOTO_MAX_PIXELS } from '@proiect/shared';
import exifr from 'exifr';
import sharp from 'sharp';
import { describe, expect, test } from 'vitest';
import { PhotoError, processPhoto } from '../src/photos/photo.js';

// A point of sesizarea #01 (Field.md), as degrees/minutes/seconds: 45° 48' 51.08" N, 24° 8' 1.72" E
const GPS = { GPSLatitudeRef: 'N', GPSLatitude: '45/1 48/1 5108/100', GPSLongitudeRef: 'E', GPSLongitude: '24/1 8/1 172/100' };

const photo = (width: number, height: number, exif?: Record<string, Record<string, string>>) => {
  const img = sharp({ create: { width, height, channels: 3, background: '#7a8a6a' } }).jpeg();
  return (exif ? img.withExif(exif) : img).toBuffer();
};

const size = async (buf: Buffer) => {
  const m = await sharp(buf).metadata();
  return [m.format, m.width, m.height];
};

// Metres between two points, enough for a few metres (equirectangular)
const metres = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const k = Math.PI / 180;
  const x = (b.lon - a.lon) * k * Math.cos(((a.lat + b.lat) / 2) * k);
  return Math.hypot(x, (b.lat - a.lat) * k) * 6_371_000;
};

describe('GPS read before the EXIF is stripped (D-033)', () => {
  test('a JPEG with GPS gives its coordinates', async () => {
    const { gps } = await processPhoto(await photo(400, 300, { IFD0: { Make: 'Test' }, IFD3: GPS }));
    expect(gps).not.toBeNull();
    expect(metres(gps!, { lat: 45.814189, lon: 24.133811 })).toBeLessThan(0.1);
  });

  test('a JPEG without GPS gives gps: null', async () => {
    expect((await processPhoto(await photo(400, 300))).gps).toBeNull();
  });
});

describe('EXIF stripped from what is served (brief, D-011)', () => {
  test('neither the large photo nor the thumbnail keeps any EXIF', async () => {
    const out = await processPhoto(await photo(400, 300, { IFD0: { Make: 'Test', Model: 'Telefon' }, IFD3: GPS }));
    for (const buf of [out.large, out.thumb]) {
      expect((await sharp(buf).metadata()).exif).toBeUndefined();
      expect(await exifr.parse(buf)).toBeUndefined();
    }
  });

  test('the EXIF orientation is applied, then stripped', async () => {
    const turned = await sharp({ create: { width: 400, height: 300, channels: 3, background: '#7a8a6a' } })
      .jpeg().withMetadata({ orientation: 6 }).toBuffer();
    const { large } = await processPhoto(turned);
    expect(await size(large)).toEqual(['jpeg', 300, 400]);
    expect((await sharp(large).metadata()).orientation).toBeUndefined();
  });
});

describe('resize (D-011: 1280 px on the long side, a 320 × 240 thumbnail)', () => {
  test.each([[4000, 3000, 1280, 960], [3000, 4000, 960, 1280], [800, 600, 800, 600]])(
    '%i×%i gives a large photo of %i×%i', async (w, h, lw, lh) => {
      expect(await size((await processPhoto(await photo(w, h))).large)).toEqual(['jpeg', lw, lh]);
    });

  test.each([[4000, 3000], [3000, 4000], [200, 100]])('the thumbnail of %i×%i is a 320×240 JPEG', async (w, h) => {
    expect(await size((await processPhoto(await photo(w, h))).thumb)).toEqual(['jpeg', 320, 240]);
  });

  test('both are progressive JPEGs (answer A2 of the Bucata 4 plan)', async () => {
    const out = await processPhoto(await photo(400, 300));
    for (const buf of [out.large, out.thumb]) expect((await sharp(buf).metadata()).isProgressive).toBe(true);
  });

  test('a PNG with transparency is accepted and comes out as a JPEG on white', async () => {
    const png = await sharp({ create: { width: 400, height: 300, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .png().toBuffer();
    const { large, gps } = await processPhoto(png);
    expect(gps).toBeNull();
    expect(await size(large)).toEqual(['jpeg', 400, 300]);
    const { channels } = await sharp(large).stats();
    expect(channels.slice(0, 3).map(c => Math.round(c.mean))).toEqual([255, 255, 255]);
  });
});

describe('the photos accepted (D-028: JPEG, PNG or HEIC, at most 10 MB)', () => {
  test('10 MB is 10 × 1024 × 1024 bytes (answer A4 of the Bucata 4 plan)', () => {
    expect(PHOTO_MAX_BYTES).toBe(10_485_760);
  });

  test('a JPEG of exactly the limit is accepted', async () => {
    const jpeg = await photo(400, 300);
    const full = Buffer.concat([jpeg, Buffer.alloc(PHOTO_MAX_BYTES - jpeg.length)]);
    expect(await size((await processPhoto(full)).large)).toEqual(['jpeg', 400, 300]);
  });

  test('one byte over the limit is too_large', async () => {
    const jpeg = await photo(400, 300);
    const over = Buffer.concat([jpeg, Buffer.alloc(PHOTO_MAX_BYTES + 1 - jpeg.length)]);
    await expect(processPhoto(over)).rejects.toMatchObject({ code: 'too_large' });
  });

  test('the seed skips only the size limit (Q-047): { sizeLimit: false } takes a photo over 10 MB', async () => {
    const jpeg = await photo(400, 300);
    const over = Buffer.concat([jpeg, Buffer.alloc(PHOTO_MAX_BYTES + 1 - jpeg.length)]);
    expect(await size((await processPhoto(over, { sizeLimit: false })).large)).toEqual(['jpeg', 400, 300]);
    await expect(processPhoto(Buffer.from('nu e o poză'), { sizeLimit: false })).rejects.toMatchObject({ code: 'unsupported_type' });
  });

  test.each([
    ['a GIF', () => sharp({ create: { width: 10, height: 10, channels: 3, background: '#000' } }).gif().toBuffer()],
    ['a WebP', () => sharp({ create: { width: 10, height: 10, channels: 3, background: '#000' } }).webp().toBuffer()],
    ['a text', async () => Buffer.from('nu e o poză')],
    ['an empty file', async () => Buffer.alloc(0)],
  ])('%s is unsupported_type', async (_, make) => {
    await expect(processPhoto(await make())).rejects.toMatchObject({ code: 'unsupported_type' });
  });

  test('a truncated JPEG is unreadable', async () => {
    const cut = (await photo(400, 300)).subarray(0, 120);
    const err = await processPhoto(cut).catch(e => e);
    expect(err).toBeInstanceOf(PhotoError);
    expect(err.code).toBe('unreadable');
  });
});

describe('the size of the large photo, for <img> (Bucata 9, review of PR #4)', () => {
  test('a 4000 × 3000 photo gives a large photo of 1280 × 960, and says so', async () => {
    const out = await processPhoto(await photo(4000, 3000));
    expect([out.width, out.height]).toEqual([1280, 960]);
    expect(await size(out.large)).toEqual(['jpeg', 1280, 960]);
  });
  test('a small photo keeps its size', async () => {
    const out = await processPhoto(await photo(400, 300));
    expect([out.width, out.height]).toEqual([400, 300]);
  });
});

// A HEIF file reduced to the boxes the pixel check reads (ISO/IEC 23008-12): ftyp, then meta → iprp → ipco → ispe
const box = (type: string, ...parts: Buffer[]) => {
  const body = Buffer.concat(parts);
  const head = Buffer.alloc(8);
  head.writeUInt32BE(8 + body.length);
  head.write(type, 4, 'latin1');
  return Buffer.concat([head, body]);
};
const u32 = (...n: number[]) => Buffer.concat(n.map(v => { const b = Buffer.alloc(4); b.writeUInt32BE(v); return b; }));
const heif = (...sizes: [number, number][]) => Buffer.concat([
  box('ftyp', Buffer.from('heic', 'latin1'), u32(0), Buffer.from('mif1heic', 'latin1')),
  box('meta', u32(0), box('iprp', box('ipco', ...sizes.map(([w, h]) => box('ispe', u32(0, w, h)))))),
]);

describe('the pixel limit of a HEIC (D-042 (2)): read from its header, before it is decoded', () => {
  test('50 megapixels', () => expect(PHOTO_MAX_PIXELS).toBe(50_000_000));

  test('a HEIC over 50 MP is too_many_pixels, without decoding it', async () => {
    await expect(processPhoto(heif([10000, 5001]))).rejects.toMatchObject({ code: 'too_many_pixels' });
  });

  test('the largest image of the file counts (a grid has a small tile and the full image)', async () => {
    await expect(processPhoto(heif([512, 512], [9000, 6000]))).rejects.toMatchObject({ code: 'too_many_pixels' });
  });

  test('a HEIC of 48 MP passes the check and goes on to decoding (here unreadable: the file has no image data)', async () => {
    await expect(processPhoto(heif([8000, 6000]))).rejects.toMatchObject({ code: 'unreadable' });
  });

  test('a HEIC without a size in its header is unreadable, not decoded', async () => {
    await expect(processPhoto(heif())).rejects.toMatchObject({ code: 'unreadable' });
  });
});

// D-010: the originals are only on the owner's machine; without them this test is skipped (answer A3 of the plan)
const HEIC = new URL('../../docs/field_photos/sesizare_01.heic', import.meta.url);
describe.skipIf(!existsSync(HEIC))('HEIC: an original field photo (docs/field_photos, local only)', () => {
  test('sesizarea #01: GPS within 1 m of Field.md, portrait 960×1280 as the mock, no EXIF', async () => {
    const out = await processPhoto(readFileSync(HEIC));
    expect(metres(out.gps!, { lat: 45.81419, lon: 24.13381 })).toBeLessThan(1);
    expect(await size(out.large)).toEqual(['jpeg', 960, 1280]);
    expect(await size(out.thumb)).toEqual(['jpeg', 320, 240]);
    for (const buf of [out.large, out.thumb]) expect(await exifr.parse(buf)).toBeUndefined();
  }, 60_000);
});

describe('the pixel cap reaches sharp for JPEG and PNG too (review hardening)', () => {
  test('a PNG over 50 MP is unreadable, not decoded', async () => {
    const big = await sharp({ create: { width: 8000, height: 6300, channels: 3, background: '#fff' } }).png({ compressionLevel: 9 }).toBuffer();
    await expect(processPhoto(big, { sizeLimit: false })).rejects.toMatchObject({ code: 'unreadable' });
  });
});
