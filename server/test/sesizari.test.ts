// Bucata 6: the read-only public API of DS-001 and DS-002 (D-038) on the real PostGIS of D-023.
// Today is fixed at 25 Nov 2026, 12:00 in Bucharest, so the termen (D-037) and the age filter (Q-011) are stable.
import pg from 'pg';
import sharp from 'sharp';
import { termen } from '@proiect/shared';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createAccount } from '../src/accounts/accounts.js';
import { buildServer } from '../src/app.js';
import { processPhoto } from '../src/photos/photo.js';

const url = process.env.TEST_DATABASE_URL ?? '';
const client = new pg.Client({ connectionString: url });
const db = new pg.Pool({ connectionString: url });
const NOW = new Date('2026-11-25T10:00:00Z');
const app = buildServer({ db, now: () => NOW });

const reset = async () => {
  await client.query('TRUNCATE notification_events, status_changes, comments, votes, follows, sesizari, photos');
  await client.query("DELETE FROM users WHERE email LIKE '%@api.test'");
};

// id, status, reported_at, due_on, category / subcategory, anonymous
type Row = [number, string, string, string, 'S' | 'G', boolean];
const ROWS: Row[] = [
  [101, 'noua', '2026-11-25T09:00:00Z', '2026-12-02', 'S', false],
  [106, 'noua', '2026-11-18T08:00:00Z', '2026-11-23', 'G', true],
  [108, 'noua', '2026-11-17T22:30:00Z', '2026-11-20', 'G', false], // 18 Nov, 00:30 in Bucharest
  [107, 'noua', '2026-11-17T21:30:00Z', '2026-11-20', 'G', false], // 17 Nov, 23:30 in Bucharest
  [102, 'rezolvata', '2026-11-10T08:00:00Z', '2026-11-13', 'G', false],
  [103, 'respinsa', '2026-09-01T08:00:00Z', '2026-09-04', 'G', false],
  [104, 'in-lucru', '2026-07-01T08:00:00Z', '2026-07-10', 'G', false],
  [105, 'fuzionata', '2026-11-20T08:00:00Z', '2026-11-25', 'G', false],
];
const NEWEST_FIRST = [101, 106, 108, 107, 102, 103, 104];
let salubritate = 0;
let thumb: Buffer, large: Buffer;

beforeAll(async () => {
  await client.connect();
  await reset();
  const author = await createAccount(client, { email: 'ana@api.test', name: 'Ana P.', password: 'parola-api', role: 'cetatean', confirmed: true });
  const others = [await createAccount(client, { email: 'b@api.test', name: 'B.', password: 'parola-api', role: 'cetatean', confirmed: true }),
    await createAccount(client, { email: 'c@api.test', name: 'C.', password: 'parola-api', role: 'cetatean', confirmed: true })];
  const sub = async (cat: string, name: string) => (await client.query<{ id: number; category_id: number }>(
    'SELECT s.id, s.category_id FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.name = $1 AND s.name = $2', [cat, name])).rows[0]!;
  const s = await sub('Salubritate', 'Deșeuri abandonate'), g = await sub('Străzi și iluminat', 'Groapă');
  salubritate = s.category_id;
  const photo = await processPhoto(await sharp({ create: { width: 1600, height: 1200, channels: 3, background: '#7a8a6a' } }).jpeg().toBuffer());
  ({ thumb, large } = photo);
  const { rows: [p] } = await client.query<{ id: number }>('INSERT INTO photos (large, thumb) VALUES ($1, $2) RETURNING id', [large, thumb]);
  for (const [id, status, at, due, cat, anonymous] of ROWS)
    await client.query(
      `INSERT INTO sesizari (id, author_id, subcategory_id, title, description, street, reper, location, status, anonymous, photo_id, reported_at, due_on)
       VALUES ($1, $2, $3, $4, $5, 'Strada Viena', $6, ST_SetSRID(ST_MakePoint(24.13156, 45.81628), 4326)::geography, $7, $8, $9, $10, $11)`,
      [id, author, cat === 'S' ? s.id : g.id, `Sesizarea de test ${id}`, `Descrierea sesizării de test ${id}.`, id === 101 ? 'în fața nr. 12' : null,
        status, anonymous, p!.id, at, due]);
  for (const user of [author, ...others]) await client.query('INSERT INTO votes (sesizare_id, user_id) VALUES (101, $1)', [user]);
});
afterAll(async () => { await reset(); await client.end(); await app.close(); await db.end(); });

const get = (path: string) => app.inject({ method: 'GET', url: path });
const ids = async (path: string) => {
  const res = await get(path);
  expect(res.statusCode).toBe(200);
  return (res.json() as { items: { id: number }[] }).items.map(i => i.id);
};

describe('GET /api/sesizari (DS-001)', () => {
  test('every sesizare but the fuzionate, newest first (Q-015, D-005), with the total', async () => {
    const res = await get('/api/sesizari');
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.total).toBe(7);
    expect(body.items.map((i: { id: number }) => i.id)).toEqual(NEWEST_FIRST);
  });

  test('an item carries what the card, the pin and the preview show', async () => {
    const { items } = (await get('/api/sesizari')).json();
    expect(items[0]).toEqual({
      id: 101, title: 'Sesizarea de test 101', status: 'noua', category: 'Salubritate', subcategory: 'Deșeuri abandonate',
      street: 'Strada Viena', lat: 45.81628, lon: 24.13156, reportedAt: '2026-11-25T09:00:00.000Z', termen: { left: 4 }, votes: 3,
    });
    const byId = new Map(items.map((i: { id: number }) => [i.id, i]));
    expect(byId.get(104)).toMatchObject({ termen: termen('in-lucru', '2026-07-10', '2026-11-25') });
    expect(byId.get(102)).toMatchObject({ termen: null, votes: 0 });
  });

  test('the "Raportată" filter counts calendar days in Bucharest (Q-011)', async () => {
    expect(await ids('/api/sesizari?raportata=oricand')).toEqual(NEWEST_FIRST);
    expect(await ids('/api/sesizari?raportata=7z')).toEqual([101, 106, 108]);
    expect(await ids('/api/sesizari?raportata=30z')).toEqual([101, 106, 108, 107, 102]);
    expect(await ids('/api/sesizari?raportata=3l')).toEqual([101, 106, 108, 107, 102, 103]);
    expect(await ids('/api/sesizari?raportata=peste-3l')).toEqual([104]);
  });

  test('the status and category filters, and the total stays unfiltered', async () => {
    expect(await ids('/api/sesizari?status=noua')).toEqual([101, 106, 108, 107]);
    expect(await ids('/api/sesizari?status=noua&status=in-lucru')).toEqual([101, 106, 108, 107, 104]);
    expect(await ids(`/api/sesizari?categorie=${salubritate}`)).toEqual([101]);
    expect((await get(`/api/sesizari?categorie=${salubritate}&status=rezolvata`)).json()).toEqual({ total: 7, items: [] });
  });

  test('no free date and no unknown value is accepted (D-038)', async () => {
    for (const q of ['raportata=2100-01-01', 'raportata=ieri', 'status=altceva', 'status=fuzionata', 'categorie=abc', 'categorie=0',
      'categorie=99999999999'])
      expect((await get(`/api/sesizari?${q}`)).statusCode, q).toBe(400);
  });
});

test('votes count Cetățean accounts only: a vote kept from before a promotion does not count (D-022)', async () => {
  const op = await createAccount(client, { email: 'op@api.test', name: 'Op.', password: 'parola-api', role: 'cetatean', confirmed: true });
  await client.query('INSERT INTO votes (sesizare_id, user_id) VALUES (101, $1), (102, $1)', [op]);
  await client.query("UPDATE users SET role = 'operator' WHERE id = $1", [op]);
  try {
    const byId = new Map(((await get('/api/sesizari')).json().items as { id: number; votes: number }[]).map(i => [i.id, i.votes]));
    expect([byId.get(101), byId.get(102)]).toEqual([3, 0]);
    expect((await get('/api/sesizari/101')).json()).toMatchObject({ votes: 3 });
    await client.query("UPDATE users SET role = 'cetatean' WHERE id = $1", [op]);
    expect((await get('/api/sesizari/101')).json()).toMatchObject({ votes: 4 });
  } finally {
    await client.query('DELETE FROM votes WHERE user_id = $1', [op]);
    await client.query('DELETE FROM users WHERE id = $1', [op]);
  }
});

describe('GET /api/sesizari/:id (DS-002)', () => {
  test('the detail adds the description, the reper and the author name', async () => {
    const res = await get('/api/sesizari/101');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ id: 101, description: 'Descrierea sesizării de test 101.', reper: 'în fața nr. 12', author: 'Ana P.',
      votes: 3, termen: { left: 4 } });
  });

  test('an anonymous sesizare has no author (D-006, Q-018); no response holds an email', async () => {
    expect((await get('/api/sesizari/106')).json()).toMatchObject({ author: null, reper: null });
    for (const path of ['/api/sesizari', '/api/sesizari/101', '/api/sesizari/106']) expect((await get(path)).body).not.toContain('@');
  });

  test('the detail depends on the session, so it is never stored by a shared cache (review of PR #11)', async () => {
    expect((await get('/api/sesizari/101')).headers['cache-control']).toBe('private, no-store');
  });

  test('a fuzionată sesizare still opens', async () => {
    expect((await get('/api/sesizari/105')).json()).toMatchObject({ id: 105, status: 'fuzionata', termen: null });
  });

  test('an id with no sesizare is a 404; an id that is not a whole number from 1 is a 400', async () => {
    expect((await get('/api/sesizari/9999')).statusCode).toBe(404);
    for (const id of ['0', 'abc', '-3', '1.5', '99999999999']) expect((await get(`/api/sesizari/${id}`)).statusCode, id).toBe(400);
  });
});

describe('photos, only through their sesizare (D-038)', () => {
  test('the thumbnail and the large photo, as JPEG, cached one day', async () => {
    for (const [size, bytes, width] of [['thumb', thumb, 320], ['large', large, 1280]] as const) {
      const res = await get(`/api/sesizari/101/photo/${size}`);
      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toBe('image/jpeg');
      expect(res.headers['cache-control']).toBe('public, max-age=86400');
      expect(res.rawPayload.equals(bytes)).toBe(true);
      expect((await sharp(res.rawPayload).metadata()).width).toBe(width);
    }
  });

  test('an ETag lets a cache revalidate: the same tag answers 304 without the photo', async () => {
    const first = await get('/api/sesizari/101/photo/thumb');
    const etag = String(first.headers.etag);
    expect(etag).toMatch(/^"[A-Za-z0-9_-]+"$/);
    const again = await app.inject({ url: '/api/sesizari/101/photo/thumb', headers: { 'if-none-match': etag } });
    expect(again.statusCode).toBe(304);
    expect(again.rawPayload.length).toBe(0);
    expect(again.headers['cache-control']).toBe('public, max-age=86400');
  });

  test('the categories are cached five minutes', async () => {
    expect((await get('/api/categories')).headers['cache-control']).toBe('public, max-age=300');
    expect((await get('/api/categories?raportare=1')).headers['cache-control']).toBe('public, max-age=300');
  });

  test('a missing sesizare is a 404, an unknown size a 400', async () => {
    expect((await get('/api/sesizari/9999/photo/thumb')).statusCode).toBe(404);
    expect((await get('/api/sesizari/101/photo/original')).statusCode).toBe(400);
  });
});

test('GET /api/categories: by SLA, then by id (Q-046)', async () => {
  const res = await get('/api/categories');
  expect(res.statusCode).toBe(200);
  const cats: { id: number; name: string; slaDays: number }[] = res.json();
  expect(cats).toHaveLength(14);
  expect(cats[0]).toEqual({ id: expect.any(Number), name: 'Animale pe domeniu public', slaDays: 3 });
  const sorted = [...cats].sort((a, b) => a.slaDays - b.slaDays || a.id - b.id);
  expect(cats).toEqual(sorted);
});
