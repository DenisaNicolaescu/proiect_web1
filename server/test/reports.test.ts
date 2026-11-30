// Bucata 9: reporting on DS-003 (D-033, D-042) on the real PostGIS of D-023: POST /api/uploads, POST /api/sesizari, the
// duplicate suggestion of D-005 and D-030 (with the known points 0, 49.9, 50 and 50.1 m of D-023), and the subcategories.
// Each test builds its own app, so the in-memory limits (D-031 (7)) start empty, and moves its own clock.
import { addWorkingDays, bucharestDay, PHOTO_MAX_BYTES } from '@proiect/shared';
import exifr from 'exifr';
import type { FastifyInstance } from 'fastify';
import pg from 'pg';
import sharp from 'sharp';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { createAccount } from '../src/accounts/accounts.js';
import { createSession } from '../src/accounts/queries.js';
import { buildServer } from '../src/app.js';

const url = process.env.TEST_DATABASE_URL ?? '';
const client = new pg.Client({ connectionString: url });
const db = new pg.Pool({ connectionString: url });
const START = new Date('2026-11-25T10:00:00Z').getTime(); // a Wednesday, 12:00 in Bucharest
const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, DAY = 24 * HOUR;

let now = START;
let app: FastifyInstance;

// On Strada Oslo, inside the area (the duplicate pin of the DS-003 mock); north-west of the polygon (mock)
const OSLO = { lat: 45.81445, lon: 24.13315 };
const OUT = { lat: 45.818, lon: 24.129 };

const reset = async () => {
  await client.query('TRUNCATE notification_events, status_changes, comments, votes, follows, sesizari, photos');
  await client.query("DELETE FROM users WHERE email LIKE '%@report.test'"); // sessions go with them (CASCADE)
};
let ana = '', ion = '', neconfirmat = '', operator = '', admin = '';
let anaId = 0;
const account = async (email: string, role: 'cetatean' | 'operator' | 'admin', confirmed = true) => {
  const id = await createAccount(client, { email, name: email.split('@')[0]!, password: 'parola-report', role, confirmed });
  return { id, cookie: `sid=${await createSession(client, id, new Date(START), 365 * DAY)}` };
};
const sub = async (cat: string, name: string) => (await client.query<{ id: number; category_id: number; sla_days: number }>(
  `SELECT s.id, s.category_id, c.sla_days FROM subcategories s JOIN categories c ON c.id = s.category_id
   WHERE c.name = $1 AND s.name = $2`, [cat, name])).rows[0]!;

beforeAll(async () => {
  await client.connect();
  await reset();
  const a = await account('ana@report.test', 'cetatean');
  ana = a.cookie; anaId = a.id;
  ion = (await account('ion@report.test', 'cetatean')).cookie;
  neconfirmat = (await account('nou@report.test', 'cetatean', false)).cookie;
  operator = (await account('op@report.test', 'operator')).cookie;
  admin = (await account('adm@report.test', 'admin')).cookie;
});
beforeEach(async () => {
  now = START;
  app = buildServer({ db, now: () => new Date(now) });
  await client.query('TRUNCATE notification_events, status_changes, comments, votes, follows, sesizari, photos');
});
afterEach(async () => { await app.close(); });
afterAll(async () => { await reset(); await client.end(); await db.end(); });

// Degrees as the rational numbers of EXIF, e.g. 45.81445 → "45/1 48/1 5202/100"
const dms = (deg: number) => {
  const d = Math.floor(deg), m = Math.floor((deg - d) * 60), s = Math.round(((deg - d) * 60 - m) * 60 * 100);
  return `${d}/1 ${m}/1 ${s}/100`;
};
const jpeg = (width = 1600, height = 1200, gps?: { lat: number; lon: number }) => {
  const img = sharp({ create: { width, height, channels: 3, background: '#7a8a6a' } }).jpeg();
  return (gps ? img.withExif({ IFD0: { Make: 'Test' },
    IFD3: { GPSLatitudeRef: 'N', GPSLatitude: dms(gps.lat), GPSLongitudeRef: 'E', GPSLongitude: dms(gps.lon) } }) : img).toBuffer();
};

type Opts = { cookie?: string; ip?: string; type?: string };
const upload = (body: Buffer | string, { cookie = ana, ip = '10.0.0.1', type = 'application/octet-stream' }: Opts = {}) =>
  app.inject({ method: 'POST', url: '/api/uploads', payload: body, remoteAddress: ip,
    headers: { 'content-type': type, ...(cookie ? { cookie } : {}) } });
const uploadId = async (cookie = ana, ip = '10.0.0.1') => {
  const res = await upload(await jpeg(400, 300), { cookie, ip });
  expect(res.statusCode).toBe(201);
  return res.json().id as number;
};

describe('POST /api/uploads (D-033, D-042)', () => {
  test('a JPEG with GPS: the id, the thumbnail as a data URL and the GPS; the row keeps only the two JPEGs, the owner and the size', async () => {
    const res = await upload(await jpeg(1600, 1200, OSLO));
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body).toEqual({ id: expect.any(Number), preview: expect.stringMatching(/^data:image\/jpeg;base64,/), gps: expect.any(Object) });
    expect(Math.abs(body.gps.lat - OSLO.lat)).toBeLessThan(1e-5);
    expect(Math.abs(body.gps.lon - OSLO.lon)).toBeLessThan(1e-5);
    const preview = Buffer.from(body.preview.split(',')[1], 'base64');
    const m = await sharp(preview).metadata();
    expect([m.format, m.width, m.height]).toEqual(['jpeg', 320, 240]);
    expect(await exifr.parse(preview)).toBeUndefined();
    const { rows: [row] } = await client.query('SELECT uploaded_by, width, height, large FROM photos WHERE id = $1', [body.id]);
    expect(row).toMatchObject({ uploaded_by: anaId, width: 1280, height: 960 });
    expect(await exifr.parse(row.large)).toBeUndefined();
  });

  test('a PNG without GPS gives gps: null', async () => {
    const png = await sharp({ create: { width: 200, height: 100, channels: 4, background: '#00000000' } }).png().toBuffer();
    const res = await upload(png);
    expect(res.statusCode).toBe(201);
    expect(res.json().gps).toBeNull();
  });

  test('a Vizitator and an unconfirmed account cannot upload (D-017)', async () => {
    const photo = await jpeg(400, 300);
    expect((await upload(photo, { cookie: '' })).json()).toMatchObject({ statusCode: 401, code: 'not_signed_in' });
    expect((await upload(photo, { cookie: neconfirmat })).json()).toMatchObject({ statusCode: 403, code: 'not_confirmed' });
    expect(Number((await client.query('SELECT count(*) FROM photos')).rows[0].count)).toBe(0);
  });

  test('an Operator and an Admin can upload, for the resolution photo of DS-011 (D-042 (1), changed in Bucata 11)', async () => {
    const photo = await jpeg(400, 300);
    for (const cookie of [operator, admin]) expect((await upload(photo, { cookie })).statusCode).toBe(201);
  });

  test('only a raw body: text/plain, a form and JSON are 415 (D-038: no form type, CSRF)', async () => {
    expect((await upload('poza', { type: 'text/plain' })).statusCode).toBe(415);
    expect((await upload('--x\r\n\r\npoza\r\n--x--', { type: 'multipart/form-data; boundary=x' })).statusCode).toBe(415);
    expect((await upload('{"poza":1}', { type: 'application/json' })).statusCode).toBe(415);
  });

  test('one byte over 10 MB is 413 too_large; a file that is not a photo is unsupported_type (D-028)', async () => {
    const photo = await jpeg(400, 300);
    const over = Buffer.concat([photo, Buffer.alloc(PHOTO_MAX_BYTES + 1 - photo.length)]);
    expect((await upload(over)).json()).toMatchObject({ statusCode: 413, code: 'too_large' });
    expect((await upload(Buffer.from('nu e o poză'))).json()).toMatchObject({ statusCode: 400, code: 'unsupported_type' });
  });

  test('at most 20 uploads in 10 minutes per account, then 429; after 10 minutes again (D-042 (3))', async () => {
    const photo = await jpeg(100, 100);
    for (let i = 0; i < 20; i++) expect((await upload(photo, { ip: `10.0.1.${i}` })).statusCode).toBe(201);
    expect((await upload(photo, { ip: '10.0.1.99' })).json()).toMatchObject({ statusCode: 429, code: 'too_many_requests' });
    now += 10 * MIN + SEC;
    expect((await upload(photo, { ip: '10.0.1.99' })).statusCode).toBe(201);
  });

  test('at most 20 uploads in 10 minutes per IP, whatever the account', async () => {
    const photo = await jpeg(100, 100);
    for (let i = 0; i < 20; i++) expect((await upload(photo, { cookie: i % 2 ? ana : ion, ip: '10.0.2.1' })).statusCode).toBe(201);
    expect((await upload(photo, { cookie: ion, ip: '10.0.2.1' })).statusCode).toBe(429);
    expect((await upload(photo, { cookie: ion, ip: '10.0.2.2' })).statusCode).toBe(201);
  });

  test('the 10 MB raw body is only for /api/uploads: the other POST routes refuse a body over 1 MB (415 raw, 413 JSON)', async () => {
    const raw = Buffer.alloc(1024 * 1024 + 1);
    const json = JSON.stringify({ email: 'a'.repeat(1024 * 1024) });
    for (const url of ['/api/auth/register', '/api/auth/login', '/api/auth/logout', '/api/auth/confirm', '/api/auth/confirm/resend',
      '/api/auth/email', '/api/auth/reset/request', '/api/auth/reset', '/api/sesizari']) {
      const asRaw = await app.inject({ method: 'POST', url, payload: raw, headers: { 'content-type': 'application/octet-stream', cookie: ana } });
      expect(asRaw.statusCode, `${url} raw`).toBe(415);
      const asJson = await app.inject({ method: 'POST', url, payload: json, headers: { 'content-type': 'application/json', cookie: ana } });
      expect(asJson.statusCode, `${url} JSON`).toBe(413);
    }
  });

  test('an old upload that a report is claiming at that moment is skipped by the cleanup, not a 500 (D-042 (4), (6))', async () => {
    const { rows: [p] } = await client.query<{ id: number }>(
      'INSERT INTO photos (large, thumb, uploaded_by, created_at) VALUES ($1, $1, $2, $3) RETURNING id',
      [Buffer.from('x'), anaId, new Date(START - DAY + SEC)]);
    now += 2 * SEC; // the photo is now just over 24 hours old
    const reporter = await db.connect();
    try {
      // The report's transaction: the row locked (claimUpload), its sesizare written, not yet committed
      await reporter.query('BEGIN');
      await reporter.query('SELECT 1 FROM photos WHERE id = $1 FOR UPDATE', [p!.id]);
      await reporter.query(
        `INSERT INTO sesizari (author_id, subcategory_id, title, description, street, location, photo_id, due_on)
         VALUES ($1, $2, 'Titlu bun', 'Descriere destul de lungă.', 'Strada Oslo', ST_SetSRID(ST_MakePoint($3, $4), 4326)::geography, $5, '2026-12-31')`,
        [anaId, groapa.id, OSLO.lon, OSLO.lat, p!.id]);
      const pending = upload(await jpeg(400, 300), { cookie: ion });
      // Wait until the upload is done or its cleanup waits on the report's lock, then commit the report
      let done = false;
      void pending.then(() => { done = true; }, () => { done = true; });
      for (let i = 0; i < 100 && !done; i++) {
        const { rowCount } = await client.query(
          "SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock' AND query LIKE 'DELETE FROM photos%'");
        if (rowCount) break;
        await new Promise(r => setTimeout(r, 25));
      }
      await reporter.query('COMMIT');
      expect((await pending).statusCode).toBe(201);
    } finally {
      await reporter.query('ROLLBACK').catch(() => {});
      reporter.release();
    }
    expect((await client.query('SELECT 1 FROM photos WHERE id = $1', [p!.id])).rowCount).toBe(1);
  });

  test('an upload first deletes the uploads over 24 hours old that no sesizare uses (D-042 (4))', async () => {
    const old = await uploadId();
    const used = await uploadId();
    await report({ uploadId: used });
    now += DAY + SEC;
    const fresh = await uploadId();
    const { rows } = await client.query<{ id: number }>('SELECT id FROM photos ORDER BY id');
    expect(rows.map(r => r.id)).toEqual([used, fresh]);
    expect(old).toBeLessThan(used);
  });
});

const VALID = { lat: OSLO.lat, lon: OSLO.lon, title: '  Groapă adâncă pe carosabil  ', description: 'Groapă adâncă pe carosabil, cu pietriș desprins pe margini.',
  street: 'Strada Oslo', reper: 'în fața nr. 12', anonymous: false };
let groapa: { id: number; category_id: number; sla_days: number };
beforeAll(async () => { groapa = await sub('Străzi și iluminat', 'Groapă'); });

type Report = Omit<Partial<typeof VALID>, 'reper'> & { uploadId?: number; subcategoryId?: number; website?: string; reper?: string | null };
const report = async (over: Report = {}, { cookie = ana, ip = '10.0.0.1' }: Opts = {}) => {
  const payload = { ...VALID, subcategoryId: groapa.id, ...over };
  if (payload.uploadId === undefined) payload.uploadId = await uploadId(cookie === '' ? ana : cookie, ip);
  return app.inject({ method: 'POST', url: '/api/sesizari', payload, remoteAddress: ip, headers: cookie ? { cookie } : {} });
};
const sesizari = async () => Number((await client.query('SELECT count(*) FROM sesizari')).rows[0].count);

describe('POST /api/sesizari (DS-003, D-006, D-014, D-028, D-042)', () => {
  test('a valid report: a sesizare nouă from #25, the texts trimmed, its termen, the author\'s vote and follow (Q-016)', async () => {
    const photo = await uploadId();
    const res = await report({ uploadId: photo });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body).toMatchObject({ title: 'Groapă adâncă pe carosabil', status: 'noua', category: 'Străzi și iluminat', subcategory: 'Groapă',
      street: 'Strada Oslo', reper: 'în fața nr. 12', author: 'ana', votes: 1, photoWidth: 400, photoHeight: 300 });
    expect(body.id).toBeGreaterThanOrEqual(25);
    const { rows: [s] } = await client.query(
      'SELECT author_id, photo_id, due_on::text AS due_on, anonymous, reported_at FROM sesizari WHERE id = $1', [body.id]);
    expect(s).toMatchObject({ author_id: anaId, photo_id: photo, anonymous: false,
      due_on: addWorkingDays(bucharestDay(new Date(START)), groapa.sla_days) });
    expect(s.reported_at.getTime()).toBe(START);
    for (const table of ['votes', 'follows'])
      expect((await client.query(`SELECT user_id FROM ${table} WHERE sesizare_id = $1`, [body.id])).rows).toEqual([{ user_id: anaId }]);
  });

  test('an anonymous report shows no author (Q-018); the detail gives the photo size', async () => {
    const { id } = (await report({ anonymous: true, reper: null })).json();
    const detail = (await app.inject({ method: 'GET', url: `/api/sesizari/${id}` })).json();
    expect(detail).toMatchObject({ author: null, reper: null, photoWidth: 400, photoHeight: 300 });
  });

  test('a Vizitator, an unconfirmed account, an Operator and an Admin cannot report (D-017, D-022)', async () => {
    const photo = await uploadId();
    expect((await report({ uploadId: photo }, { cookie: '' })).json()).toMatchObject({ statusCode: 401, code: 'not_signed_in' });
    expect((await report({ uploadId: photo }, { cookie: neconfirmat })).json()).toMatchObject({ statusCode: 403, code: 'not_confirmed' });
    for (const cookie of [operator, admin])
      expect((await report({ uploadId: photo }, { cookie })).json()).toMatchObject({ statusCode: 403, code: 'not_citizen' });
    expect(await sesizari()).toBe(0);
  });

  test('a filled honeypot gets the generic error and nothing is written (D-006)', async () => {
    expect((await report({ website: 'http://spam.test' })).json()).toMatchObject({ statusCode: 400, code: 'generic' });
    expect(await sesizari()).toBe(0);
  });

  test('a pin outside the area is outside_area (D-009)', async () => {
    expect((await report({ ...OUT, street: 'Strada Oslo' })).json()).toMatchObject({ statusCode: 400, code: 'outside_area' });
  });

  test('a street that is not one of the 16 is street_invalid (D-014 (4)); the server takes only the official name', async () => {
    for (const street of ['Strada Londra', 'Strada Florilor', 'str oslo', ''])
      expect((await report({ street })).json(), street).toMatchObject({ statusCode: 400, code: 'street_invalid' });
  });

  test('a street of the area that the pin does not give is street_not_at_pin (D-014 (6), D-042 (7))', async () => {
    expect((await report({ street: 'Strada Picasso' })).json()).toMatchObject({ statusCode: 400, code: 'street_not_at_pin' });
    expect(await sesizari()).toBe(0);
  });

  test('a street of over 100 characters is a 400; the database refuses one too (D-042 (7))', async () => {
    expect((await report({ street: 'S'.repeat(101) })).statusCode).toBe(400);
    const photo = await uploadId();
    await expect(client.query(
      `INSERT INTO sesizari (author_id, subcategory_id, title, description, street, location, photo_id, due_on)
       VALUES ($1, $2, 'Titlu bun', 'Descriere destul de lungă.', $3, ST_SetSRID(ST_MakePoint(24.13315, 45.81445), 4326)::geography, $4, '2026-12-01')`,
      [anaId, groapa.id, 'S'.repeat(101), photo])).rejects.toMatchObject({ code: '23514' });
  });

  test.each([
    ['a title of 4 characters after trimming', { title: '  abcd  ' }],
    ['a title of 101 characters', { title: 'a'.repeat(101) }],
    ['a description of 9 characters', { description: '123456789' }],
    ['a description of 1001 characters', { description: 'a'.repeat(1001) }],
    ['a reper of 101 characters', { reper: 'a'.repeat(101) }],
    ['a title with a NUL character', { title: 'Groapă\u0000 mare' }],
    ['a description with a NUL character', { description: 'Groapă mare\u0000 în asfalt.' }],
    ['a reper with a NUL character', { reper: 'în fața\u0000 nr. 12' }],
  ])('%s is invalid_text (D-028)', async (_, over) => {
    expect((await report(over)).json()).toMatchObject({ statusCode: 400, code: 'invalid_text' });
  });

  // D-028 counts characters, not UTF-16 units: an emoji is one character, as PostgreSQL's char_length counts it
  test('the limits count real characters: 100 emoji in the title and the reper, 1,000 in the description pass', async () => {
    const res = await report({ title: '👍'.repeat(100), description: '🚧'.repeat(1000), reper: '📍'.repeat(100) });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ title: '👍'.repeat(100), reper: '📍'.repeat(100) });
  });

  test.each([
    ['a title of 4 emoji (8 UTF-16 units)', { title: '👍'.repeat(4) }],
    ['a title of 101 emoji', { title: '👍'.repeat(101) }],
    ['a description of 9 emoji', { description: '🚧'.repeat(9) }],
    ['a description of 1001 emoji', { description: '🚧'.repeat(1001) }],
    ['a reper of 101 emoji', { reper: '📍'.repeat(101) }],
  ])('%s is invalid_text (D-028, characters)', async (_, over) => {
    expect((await report(over)).json()).toMatchObject({ statusCode: 400, code: 'invalid_text' });
  });

  test('an empty reper is no reper', async () => {
    expect((await report({ reper: '   ' })).json()).toMatchObject({ reper: null });
  });

  test('a subcategory that does not exist is subcategory_invalid', async () => {
    expect((await report({ subcategoryId: 999999 })).json()).toMatchObject({ statusCode: 400, code: 'subcategory_invalid' });
  });

  test('an upload of another account, one already used and one over 24 hours old are upload_invalid (D-042 (6))', async () => {
    const ions = await uploadId(ion);
    expect((await report({ uploadId: ions })).json()).toMatchObject({ statusCode: 400, code: 'upload_invalid' });
    const used = await uploadId();
    expect((await report({ uploadId: used })).statusCode).toBe(201);
    expect((await report({ uploadId: used })).json()).toMatchObject({ statusCode: 400, code: 'upload_invalid' });
    const old = await uploadId();
    now += DAY + SEC;
    expect((await report({ uploadId: old })).json()).toMatchObject({ statusCode: 400, code: 'upload_invalid' });
    expect((await report({ uploadId: 999999 })).json()).toMatchObject({ statusCode: 400, code: 'upload_invalid' });
  });

  test('two reports at once with the same upload: one sesizare (D-042 (6))', async () => {
    const photo = await uploadId();
    const codes = (await Promise.all([report({ uploadId: photo }), report({ uploadId: photo })])).map(r => r.statusCode).sort();
    expect(codes).toEqual([201, 400]);
    expect(await sesizari()).toBe(1);
  });

  test('5 sesizări in 10 minutes per account, then 429; refused reports do not count (D-006, D-042 (8))', async () => {
    for (let i = 0; i < 3; i++) expect((await report({ street: 'Strada Londra' }, { ip: `10.0.3.${i}` })).statusCode).toBe(400);
    for (let i = 0; i < 5; i++) expect((await report({}, { ip: `10.0.3.${10 + i}` })).statusCode).toBe(201);
    expect((await report({}, { ip: '10.0.3.99' })).json()).toMatchObject({ statusCode: 429, code: 'too_many_requests' });
    now += 10 * MIN + SEC;
    expect((await report({}, { ip: '10.0.3.99' })).statusCode).toBe(201);
  });

  test('7 reports sent at once by one account: only 5 sesizări, the other 2 are 429 (D-006, D-042 (8))', async () => {
    const photos: number[] = [];
    for (let i = 0; i < 7; i++) photos.push(await uploadId(ana, `10.0.5.${i}`));
    const res = await Promise.all(photos.map((photo, i) => report({ uploadId: photo }, { ip: `10.0.5.${i}` })));
    expect(res.map(r => r.statusCode).sort()).toEqual([201, 201, 201, 201, 201, 429, 429]);
    expect(await sesizari()).toBe(5);
  });

  test('5 reports refused at once give their places back: then 5 sesizări are still accepted (D-042 (8))', async () => {
    const refused = await Promise.all([0, 1, 2, 3, 4].map(i => report({ uploadId: 999999 }, { ip: `10.0.6.${i}` })));
    expect(refused.map(r => r.json().code)).toEqual(Array(5).fill('upload_invalid'));
    for (let i = 0; i < 5; i++) expect((await report({}, { ip: `10.0.6.${10 + i}` })).statusCode).toBe(201);
  });

  test('5 sesizări in 10 minutes per IP, whatever the account', async () => {
    for (let i = 0; i < 5; i++) expect((await report({}, { cookie: i % 2 ? ana : ion, ip: '10.0.4.1' })).statusCode).toBe(201);
    expect((await report({}, { cookie: ion, ip: '10.0.4.1' })).statusCode).toBe(429);
    expect((await report({}, { cookie: ion, ip: '10.0.4.2' })).statusCode).toBe(201);
  });

  test('a body of the wrong shape is a 400 (Fastify schema)', async () => {
    for (const payload of [{}, { ...VALID, subcategoryId: groapa.id, uploadId: 1, lat: 'nord' }, { ...VALID, subcategoryId: groapa.id, uploadId: 1, extra: 1 }])
      expect((await app.inject({ method: 'POST', url: '/api/sesizari', payload, headers: { cookie: ana } })).statusCode).toBe(400);
  });
});

/** A sesizare written directly, `metres` east of the Strada Oslo pin (ST_Project on the geography: an exact distance). */
const place = async (id: number, metres: number, { status = 'noua', ago = HOUR, sub: s = groapa.id } = {}) => {
  const { rows: [p] } = await client.query<{ id: number }>('INSERT INTO photos (large, thumb) VALUES ($1, $1) RETURNING id', [Buffer.from('x')]);
  await client.query(
    `INSERT INTO sesizari (id, author_id, subcategory_id, title, description, street, location, status, photo_id, reported_at, due_on)
     VALUES ($1, $2, $3, $4, 'Descrierea sesizării de test.', 'Strada Oslo',
       ST_Project(ST_SetSRID(ST_MakePoint($5, $6), 4326)::geography, $7::float8, radians(90)), $8, $9, $10, '2026-12-31')`,
    [id, anaId, s, `Sesizarea de test ${id}`, OSLO.lon, OSLO.lat, metres, status, p!.id, new Date(START - ago)]);
};
const duplicates = async (q: Record<string, string | number | undefined>) => {
  const res = await app.inject({ method: 'GET', url: '/api/sesizari/duplicate', query: Object.fromEntries(Object.entries(q).map(([k, v]) => [k, String(v)])) });
  return res;
};
const dupIds = async (point = OSLO, categorie = groapa.category_id) => {
  const res = await duplicates({ lat: point.lat, lon: point.lon, categorie });
  expect(res.statusCode).toBe(200);
  return (res.json() as { items: { id: number }[] }).items.map(i => i.id);
};

describe('GET /api/sesizari/duplicate (D-005, D-023, D-030)', () => {
  test('the known points: 0 m and 49.9 m are duplicates, 50 m and 50.1 m are not, nearest first', async () => {
    await place(201, 49.9);
    await place(202, 0);
    await place(203, 50);
    await place(204, 50.1);
    expect(await dupIds()).toEqual([202, 201]);
  });

  test('an item carries what the card shows: id, title, status, subcategory, street, distance in metres, and its pin (Bucata 9b)', async () => {
    await place(205, 15);
    const { items } = (await duplicates({ ...OSLO, categorie: groapa.category_id })).json() as { items: Record<string, unknown>[] };
    expect(items).toEqual([{ id: 205, title: 'Sesizarea de test 205', status: 'noua', subcategory: 'Groapă', street: 'Strada Oslo', distance: 15,
      lat: expect.any(Number), lon: expect.any(Number) }]);
    // 15 m east of the pin: the same latitude, a longitude a little greater
    expect(items[0]!.lat).toBeCloseTo(OSLO.lat, 6);
    expect(items[0]!.lon as number).toBeGreaterThan(OSLO.lon);
    expect(items[0]!.lon as number).toBeLessThan(OSLO.lon + 0.0003);
  });

  test('only open sesizări (nouă, confirmată, în lucru), never rezolvate, respinse or fuzionate (D-030 (2))', async () => {
    const statuses = ['noua', 'confirmata', 'in-lucru', 'rezolvata', 'respinsa', 'fuzionata'];
    for (const [k, status] of statuses.entries()) await place(210 + k, 10 + k, { status });
    expect(await dupIds()).toEqual([210, 211, 212]);
  });

  test('the same main category, whatever the subcategory; another category never', async () => {
    const trotuar = await sub('Străzi și iluminat', 'Trotuar deteriorat');
    const cos = await sub('Salubritate', 'Coș de gunoi lipsă sau deteriorat');
    await place(220, 5, { sub: trotuar.id });
    await place(221, 6, { sub: cos.id });
    expect(await dupIds()).toEqual([220]);
    expect(await dupIds(OSLO, cos.category_id)).toEqual([221]);
  });

  test('the last 30 × 24 hours from now (D-030 (2)): 30 days less a second yes, 30 days and a second no', async () => {
    await place(230, 5, { ago: 30 * DAY - SEC });
    await place(231, 6, { ago: 30 * DAY + SEC });
    expect(await dupIds()).toEqual([230]);
  });

  test('a point, a category that is not a whole number from 1, or a missing one is a 400', async () => {
    for (const q of [{ lat: 91, lon: 24, categorie: 1 }, { lat: 45, lon: 181, categorie: 1 }, { lat: 45, lon: 24, categorie: 0 },
      { lat: 45, lon: 24 }, { lat: 'nord', lon: 24, categorie: 1 }])
      expect((await duplicates(q)).statusCode, JSON.stringify(q)).toBe(400);
  });
});

test('GET /api/subcategories: the 53 subcategories with their category, by id (Q-046)', async () => {
  const res = await app.inject({ method: 'GET', url: '/api/subcategories' });
  expect(res.statusCode).toBe(200);
  const subs = res.json() as { id: number; categoryId: number; name: string }[];
  expect(subs).toHaveLength(53);
  expect(subs.map(s => s.id)).toEqual([...subs.map(s => s.id)].sort((a, b) => a - b));
  expect(subs.find(s => s.id === groapa.id)).toEqual({ id: groapa.id, categoryId: groapa.category_id, name: 'Groapă' });
});
