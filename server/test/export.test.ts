// Bucata 7: the CSV and GeoJSON export of DS-001 (D-025, D-040) on the real PostGIS of D-023.
// Today is fixed at 25 Nov 2026, 12:00 in Bucharest, so the file name is stable.
import pg from 'pg';
import sharp from 'sharp';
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
  await client.query("DELETE FROM users WHERE email LIKE '%@export.test'");
};

// id, status, reported_at, due_on, title, reper, anonymous
type Row = [number, string, string, string, string, string | null, boolean];
const ROWS: Row[] = [
  [104, 'in-lucru', '2026-07-01T08:00:00Z', '2026-07-10', 'Groapă, adâncă "mare"', 'în fața nr. 12', false],
  [101, 'noua', '2026-11-15T10:32:00Z', '2026-11-20', 'Sesizarea de test 101', null, true],
  [105, 'fuzionata', '2026-11-20T08:00:00Z', '2026-11-25', 'Sesizarea de test 105', null, false],
  [102, 'rezolvata', '2026-11-10T08:00:00Z', '2026-11-13', 'Sesizarea de test 102', null, false],
  [103, 'respinsa', '2026-09-01T08:00:00Z', '2026-09-04', 'Sesizarea de test 103', null, false],
];
const HEADER = 'id,titlu,categorie,subcategorie,strada,reper,lat,lon,status,data_raportarii,termen,data_rezolvarii,persoane_afectate,unita_cu';

beforeAll(async () => {
  await client.connect();
  await reset();
  const author = await createAccount(client, { email: 'ana@export.test', name: 'Ana Exportescu', password: 'parola-export', role: 'cetatean', confirmed: true });
  const other = await createAccount(client, { email: 'b@export.test', name: 'B.', password: 'parola-export', role: 'cetatean', confirmed: true });
  const op = await createAccount(client, { email: 'op@export.test', name: 'Op.', password: 'parola-export', role: 'operator', confirmed: true });
  const { rows: [sub] } = await client.query<{ id: number }>(
    "SELECT s.id FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.name = 'Străzi și iluminat' AND s.name = 'Groapă'");
  const photo = await processPhoto(await sharp({ create: { width: 640, height: 480, channels: 3, background: '#7a8a6a' } }).jpeg().toBuffer());
  const { rows: [p] } = await client.query<{ id: number }>('INSERT INTO photos (large, thumb) VALUES ($1, $2) RETURNING id', [photo.large, photo.thumb]);
  for (const [id, status, at, due, title, reper, anonymous] of ROWS)
    await client.query(
      `INSERT INTO sesizari (id, author_id, subcategory_id, title, description, street, reper, location, status, anonymous, photo_id, reported_at, due_on)
       VALUES ($1, $2, $3, $4, 'Descrierea sesizării de export.', 'Strada Viena', $5, ST_SetSRID(ST_MakePoint(24.13156, 45.81628), 4326)::geography,
         $6, $7, $8, $9, $10)`,
      [id, author, sub!.id, title, reper, status, anonymous, p!.id, at, due]);
  // 101: two Cetățean votes and one from an Operator, which does not count (D-022)
  for (const user of [author, other, op]) await client.query('INSERT INTO votes (sesizare_id, user_id) VALUES (101, $1)', [user]);
});
afterAll(async () => { await reset(); await client.end(); await app.close(); await db.end(); });

const get = (path: string) => app.inject({ method: 'GET', url: path });

describe('GET /api/export.csv (D-025, D-040)', () => {
  test('a UTF-8 CSV with a BOM, downloaded as sesizari-<today>.csv', async () => {
    const res = await get('/api/export.csv');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toBe('text/csv; charset=utf-8');
    expect(res.headers['content-disposition']).toBe('attachment; filename="sesizari-2026-11-25.csv"');
    expect(res.rawPayload.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]))).toBe(true);
    expect(res.body.slice(1).split('\r\n')[0]).toBe(HEADER);
  });

  test('every sesizare of every status, fuzionate included, in id order, whatever the filters', async () => {
    for (const path of ['/api/export.csv', '/api/export.csv?status=noua&categorie=1&raportata=7z']) {
      const lines = (await get(path)).body.split('\r\n');
      expect(lines.slice(1, -1).map(l => Number(l.split(',')[0]))).toEqual([101, 102, 103, 104, 105]);
      expect(lines.at(-1)).toBe('');
    }
  });

  test('a row: the due date as termen, the Romanian status, Bucharest dates, Cetățean votes only, empty fields', async () => {
    const lines = (await get('/api/export.csv')).body.split('\r\n');
    expect(lines[1]).toBe('101,Sesizarea de test 101,Străzi și iluminat,Groapă,Strada Viena,,45.81628,24.13156,Nouă,' +
      '2026-11-15T12:32:00+02:00,2026-11-20,,2,');
    expect(lines[4]).toBe('104,"Groapă, adâncă ""mare""",Străzi și iluminat,Groapă,Strada Viena,în fața nr. 12,45.81628,24.13156,În lucru,' +
      '2026-07-01T11:00:00+03:00,2026-07-10,,0,');
    expect([2, 3, 5].map(i => lines[i]!.split(',')[8])).toEqual(['Rezolvată', 'Respinsă', 'Fuzionată']);
  });

  test('no author: neither the name nor the email, anonymous or not (D-025)', async () => {
    const body = (await get('/api/export.csv')).body;
    for (const s of ['Ana Exportescu', '@', 'anonim', 'Op.']) expect(body).not.toContain(s);
  });
});

describe('GET /api/export.geojson (D-025, D-040)', () => {
  test('a FeatureCollection of Points, downloaded as sesizari-<today>.geojson', async () => {
    const res = await get('/api/export.geojson');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toBe('application/geo+json; charset=utf-8');
    expect(res.headers['content-disposition']).toBe('attachment; filename="sesizari-2026-11-25.geojson"');
    const fc = res.json();
    expect(fc.type).toBe('FeatureCollection');
    expect(fc.features.map((f: { properties: { id: number } }) => f.properties.id)).toEqual([101, 102, 103, 104, 105]);
    expect(fc.features[0]).toEqual({
      type: 'Feature', geometry: { type: 'Point', coordinates: [24.13156, 45.81628] },
      properties: { id: 101, titlu: 'Sesizarea de test 101', categorie: 'Străzi și iluminat', subcategorie: 'Groapă', strada: 'Strada Viena',
        reper: null, status: 'Nouă', data_raportarii: '2026-11-15T12:32:00+02:00', termen: '2026-11-20', data_rezolvarii: null,
        persoane_afectate: 2, unita_cu: null },
    });
  });

  test('no author: neither the name nor the email (D-025)', async () => {
    const body = (await get('/api/export.geojson')).body;
    for (const s of ['Ana Exportescu', '@', 'anonim', 'Op.']) expect(body).not.toContain(s);
  });
});
