// Bucata 16: GET /api/statistics (DS-005, D-016) on the real PostGIS of D-023: the figures come from the rows and the status history.
// Today is Wednesday 25 Nov 2026, 12:00 in Bucharest.
import pg from 'pg';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Statistics } from '@proiect/shared';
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
  await client.query("DELETE FROM users WHERE email LIKE '%@stats.test'");
};

// id, status, reported_at, due_on, subcategory name
const ROWS: [number, string, string, string, string][] = [
  [201, 'noua', '2026-11-10', '2026-11-13', 'Groapă'], // open, termen over
  [202, 'confirmata', '2026-11-20', '2026-12-02', 'Groapă'], // open, in termen
  [203, 'rezolvata', '2026-11-02', '2026-11-05', 'Groapă'], // resolved 4 Nov: 2 working days, in time
  [204, 'rezolvata', '2026-11-02', '2026-11-05', 'Groapă'], // resolved 9 Nov: 5 working days, late
  [205, 'rezolvata', '2026-11-02', '2026-11-17', 'Groapă'], // resolved 4 Nov, reopened 10 Nov (new termen 17 Nov), resolved 16 Nov: 10 days, in time
  [206, 'respinsa', '2026-11-12', '2026-11-17', 'Groapă'],
  [207, 'fuzionata', '2026-11-12', '2026-11-17', 'Groapă'], // never counted
  [208, 'confirmata', '2026-11-02', '2026-12-10', 'Groapă'], // resolved 4 Nov, reopened: open now, not a rezolvată
  [209, 'noua', '2026-11-20', '2026-11-25', 'Animal fără lesă'], // in another category
];
// sesizare, from, to, changed_at
const STEPS: [number, string, string, string][] = [
  [203, 'in-lucru', 'rezolvata', '2026-11-04T09:00:00Z'],
  [204, 'in-lucru', 'rezolvata', '2026-11-09T09:00:00Z'],
  [205, 'in-lucru', 'rezolvata', '2026-11-04T09:00:00Z'], [205, 'rezolvata', 'confirmata', '2026-11-10T09:00:00Z'], [205, 'in-lucru', 'rezolvata', '2026-11-16T09:00:00Z'],
  [208, 'in-lucru', 'rezolvata', '2026-11-04T09:00:00Z'], [208, 'rezolvata', 'confirmata', '2026-11-10T09:00:00Z'],
];

beforeAll(async () => {
  await client.connect();
  await reset();
  const author = await createAccount(client, { email: 'ana@stats.test', name: 'Ana Statistică', password: 'parola-statistici', role: 'cetatean', confirmed: true });
  const op = await createAccount(client, { email: 'op@stats.test', name: 'Op.', password: 'parola-statistici', role: 'operator', confirmed: true });
  const photo = await processPhoto(await sharp({ create: { width: 640, height: 480, channels: 3, background: '#7a8a6a' } }).jpeg().toBuffer());
  const { rows: [p] } = await client.query<{ id: number }>('INSERT INTO photos (large, thumb) VALUES ($1, $2) RETURNING id', [photo.large, photo.thumb]);
  for (const [id, status, reported, due, sub] of ROWS) {
    const { rows: [s] } = await client.query<{ id: number }>('SELECT id FROM subcategories WHERE name = $1', [sub]);
    await client.query(
      `INSERT INTO sesizari (id, author_id, subcategory_id, title, description, street, location, status, photo_id, reported_at, due_on)
       VALUES ($1, $2, $3, $4, 'Descrierea sesizării de statistici.', 'Strada Viena', ST_SetSRID(ST_MakePoint(24.13156, 45.81628), 4326)::geography,
         $5, $6, ($7 || 'T08:00:00Z')::timestamptz, $8)`, [id, author, s!.id, `Sesizarea de test ${id}`, status, p!.id, reported, due]);
  }
  for (const [id, from, to, at] of STEPS)
    await client.query(
      `INSERT INTO status_changes (sesizare_id, from_status, to_status, reason, photo_id, changed_by, changed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, from, to, from === 'rezolvata' ? 'Problema a reapărut.' : null, to === 'rezolvata' ? p!.id : null, op, at]);
});
afterAll(async () => { await reset(); await client.end(); await app.close(); await db.end(); });

const stats = async () => {
  const res = await app.inject({ method: 'GET', url: '/api/statistics' });
  expect(res.statusCode).toBe(200);
  return res.json<Statistics>();
};

describe('GET /api/statistics (D-016)', () => {
  test('public, no input, and says which day it counts to', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/statistics' });
    expect(res.statusCode).toBe(200);
    expect(res.json<Statistics>().today).toBe('2026-11-25');
  });

  test('the total: the fuzionată is left out, the respinsă counts, a reopened one is open and not rezolvată', async () => {
    const { total } = await stats();
    expect(total.n).toBe(8);
    expect(total.resolved).toBe(3);
    expect(total.byStatus).toEqual({ 'noua': 2, 'confirmata': 2, 'in-lucru': 0, 'rezolvata': 3, 'respinsa': 1 });
    expect(total.open).toBe(4);
    expect(total.over).toBe(1); // #201 only; #209 is due today
  });

  test('the resolution time runs to the last resolution; "în termen" uses the termen restarted by the reopening', async () => {
    const { total } = await stats();
    expect(total.timed).toBe(3);
    expect(total.avg).toBeCloseTo((2 + 5 + 10) / 3, 10);
    expect(total.inTime).toBe(2); // #203 and #205; #204 is a day late
  });

  test('every category is listed, the one with most sesizări first; the figures add up to the total', async () => {
    const { categories, total } = await stats();
    expect(categories).toHaveLength(14);
    expect(categories[0]).toMatchObject({ name: 'Străzi și iluminat', n: 7, resolved: 3 });
    expect(categories[1]).toMatchObject({ name: 'Animale pe domeniu public', n: 1, slaDays: 3 });
    expect(categories.slice(2).every(c => c.n === 0 && c.avg === null)).toBe(true);
    expect(categories.reduce((n, c) => n + c.n, 0)).toBe(total.n);
  });

  test('without sesizări: zeros, every category, no average', async () => {
    await client.query('TRUNCATE notification_events, status_changes, comments, votes, follows, sesizari');
    const { total, categories } = await stats();
    expect(total).toMatchObject({ n: 0, resolved: 0, open: 0, over: 0, avg: null });
    expect(categories).toHaveLength(14);
  });
});
