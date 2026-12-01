// Bucata 11: the triage of DS-004 and DS-011 on the real PostGIS of D-023: the status workflow (D-015, Q-023), reopening
// (D-015, D-021 (2), D-024), the resolution photo (D-033, D-042), the queue (Q-025), the status history on DS-002, the rows for
// the notification job (D-032), the stale status (Q-072) and data_rezolvarii (Q-070). Each test builds its own app and clock.
import { addWorkingDays, bucharestDay } from '@proiect/shared';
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
const SEC = 1000, MIN = 60 * SEC, DAY = 24 * 60 * MIN;

let now = START;
let app: FastifyInstance;

const TABLES = 'notification_events, status_changes, comments, votes, follows, sesizari, photos';
const reset = async () => {
  await client.query(`TRUNCATE ${TABLES}`);
  await client.query("DELETE FROM users WHERE email LIKE '%@triage.test'");
};
type Account = { id: number; cookie: string };
let ana: Account, ion: Account, neconfirmat: Account, operator: Account, admin: Account;
const account = async (email: string, name: string, role: 'cetatean' | 'operator' | 'admin', confirmed = true): Promise<Account> => {
  const id = await createAccount(client, { email, name, password: 'parola-triage', role, confirmed });
  return { id, cookie: `sid=${await createSession(client, id, new Date(START), 365 * DAY)}` };
};
type Sub = { id: number; category_id: number; sla_days: number };
const sub = async (cat: string, name: string) => (await client.query<Sub>(
  `SELECT s.id, s.category_id, c.sla_days FROM subcategories s JOIN categories c ON c.id = s.category_id
   WHERE c.name = $1 AND s.name = $2`, [cat, name])).rows[0]!;
let salubritate: Sub, groapa: Sub;

// id, status, due_on, category, street, reported_at, extra Cetățean votes
type Row = [number, string, string, 'S' | 'G', string, string, number];
const ROWS: Row[] = [
  [301, 'noua', '2026-12-02', 'S', 'Strada Oslo', '2026-11-20T08:00:00Z', 0],
  [302, 'confirmata', '2026-11-20', 'S', 'Strada Viena', '2026-11-17T08:00:00Z', 0],
  [303, 'in-lucru', '2026-11-24', 'G', 'Strada Viena', '2026-11-18T08:00:00Z', 0],
  [304, 'rezolvata', '2026-11-20', 'G', 'Strada Viena', '2026-11-10T08:00:00Z', 0],
  [305, 'respinsa', '2026-11-20', 'G', 'Strada Viena', '2026-11-12T08:00:00Z', 0],
  [306, 'fuzionata', '2026-12-02', 'G', 'Strada Viena', '2026-11-20T08:00:00Z', 0],
  [307, 'noua', '2026-12-02', 'G', 'Strada Viena', '2026-11-21T08:00:00Z', 1],
];

beforeAll(async () => {
  await client.connect();
  await reset();
  ana = await account('ana@triage.test', 'Ana P.', 'cetatean');
  ion = await account('ion@triage.test', 'Ion M.', 'cetatean');
  neconfirmat = await account('nou@triage.test', 'Nou N.', 'cetatean', false);
  operator = await account('op@triage.test', 'Oana Operator', 'operator');
  admin = await account('adm@triage.test', 'Adi Admin', 'admin');
  salubritate = await sub('Salubritate', 'Deșeuri abandonate');
  groapa = await sub('Străzi și iluminat', 'Groapă');
});
let reportPhoto = 0;
beforeEach(async () => {
  now = START;
  app = buildServer({ db, now: () => new Date(now) });
  await client.query(`TRUNCATE ${TABLES}`);
  const { rows: [p] } = await client.query<{ id: number }>("INSERT INTO photos (large, thumb) VALUES ('\\x00', '\\x00') RETURNING id");
  reportPhoto = p!.id;
  for (const [id, status, due, cat, street, at, votes] of ROWS) {
    await client.query(
      `INSERT INTO sesizari (id, author_id, subcategory_id, title, description, street, location, status, photo_id, reported_at, due_on)
       VALUES ($1, $2, $3, $4, 'Descrierea sesizării de test.', $5, ST_SetSRID(ST_MakePoint(24.13156, 45.81628), 4326)::geography,
         $6, $7, $8, $9)`,
      [id, ana.id, cat === 'S' ? salubritate.id : groapa.id, `Sesizarea de test ${id}`, street, status, reportPhoto, at, due]);
    await client.query('INSERT INTO votes (sesizare_id, user_id) VALUES ($1, $2)', [id, ana.id]);
    await client.query('INSERT INTO follows (sesizare_id, user_id) VALUES ($1, $2)', [id, ana.id]);
    if (votes) await client.query('INSERT INTO votes (sesizare_id, user_id) VALUES ($1, $2)', [id, ion.id]);
  }
});
afterEach(async () => { await app.close(); });
afterAll(async () => { await reset(); await client.end(); await db.end(); });

const jpeg = () => sharp({ create: { width: 400, height: 300, channels: 3, background: '#7a8a6a' } }).jpeg().toBuffer();
const upload = async (cookie = operator.cookie) => {
  const res = await app.inject({ method: 'POST', url: '/api/uploads', payload: await jpeg(), remoteAddress: '10.0.0.1',
    headers: { 'content-type': 'application/octet-stream', cookie } });
  expect(res.statusCode).toBe(201);
  return res.json().id as number;
};
type Change = { from: string; to: string; reason?: string | null; uploadId?: number | null };
const change = (id: number | string, body: Change, cookie: string | null = operator.cookie) =>
  app.inject({ method: 'POST', url: `/api/sesizari/${id}/status`, payload: body, remoteAddress: '10.0.0.1', headers: cookie ? { cookie } : {} });
const status = async (id: number) => (await client.query<{ status: string; due_on: string }>(
  'SELECT status, due_on::text AS due_on FROM sesizari WHERE id = $1', [id])).rows[0]!;
const count = async (sql: string, params: unknown[] = []) => Number((await client.query(sql, params)).rows[0].count);
const detail = (id: number, cookie?: string) => app.inject({ method: 'GET', url: `/api/sesizari/${id}`, headers: cookie ? { cookie } : {} });
const queue = (query = '', cookie: string | null = operator.cookie) =>
  app.inject({ method: 'GET', url: `/api/triage${query}`, headers: cookie ? { cookie } : {} });
const REASON = 'Nu am găsit problema la adresa indicată.';

describe('POST /api/sesizari/:id/status: the steps (D-015, Q-023)', () => {
  test('every allowed step is saved, one at a time, and answers the sesizare with its new status', async () => {
    let res = await change(301, { from: 'noua', to: 'confirmata' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ id: 301, status: 'confirmata' });
    expect((await change(301, { from: 'confirmata', to: 'in-lucru' })).statusCode).toBe(200);
    res = await change(301, { from: 'in-lucru', to: 'rezolvata', uploadId: await upload() });
    expect(res.statusCode).toBe(200);
    expect((await change(301, { from: 'rezolvata', to: 'confirmata', reason: 'Problema a reapărut la aceeași adresă.' })).statusCode).toBe(200);
    expect((await change(301, { from: 'confirmata', to: 'respinsa', reason: REASON })).statusCode).toBe(200);
    expect((await change(301, { from: 'respinsa', to: 'confirmata', reason: 'Respinsă din greșeală.' })).statusCode).toBe(200);
    expect((await status(301)).status).toBe('confirmata');
    expect(await count('SELECT count(*) FROM status_changes WHERE sesizare_id = 301')).toBe(6);
  });

  test('respinsă from nouă and from în lucru', async () => {
    expect((await change(301, { from: 'noua', to: 'respinsa', reason: REASON })).statusCode).toBe(200);
    expect((await change(303, { from: 'in-lucru', to: 'respinsa', reason: REASON })).statusCode).toBe(200);
  });

  test('a step that is not allowed is 400 step_invalid and changes nothing; fuzionată has no steps', async () => {
    const wrong: [number, Change][] = [[301, { from: 'noua', to: 'in-lucru' }], [301, { from: 'noua', to: 'rezolvata' }],
      [301, { from: 'noua', to: 'noua' }], [302, { from: 'confirmata', to: 'confirmata' }], [304, { from: 'rezolvata', to: 'respinsa', reason: REASON }],
      [305, { from: 'respinsa', to: 'in-lucru' }], [306, { from: 'fuzionata', to: 'confirmata', reason: REASON }]];
    for (const [id, body] of wrong)
      expect((await change(id, body)).json(), JSON.stringify(body)).toMatchObject({ statusCode: 400, code: 'step_invalid' });
    expect(await count('SELECT count(*) FROM status_changes')).toBe(0);
  });

  test('a status that is not one of the six, or a missing one, is a 400; an id with no sesizare is a 404', async () => {
    expect((await change(301, { from: 'noua', to: 'inchisa' })).statusCode).toBe(400);
    expect((await app.inject({ method: 'POST', url: '/api/sesizari/301/status', payload: { to: 'confirmata' }, headers: { cookie: operator.cookie } })).statusCode).toBe(400);
    expect((await change(9999, { from: 'noua', to: 'confirmata' })).statusCode).toBe(404);
    expect((await change('abc', { from: 'noua', to: 'confirmata' })).statusCode).toBe(400);
  });

  test('only a signed-in, confirmed Operator or Admin (D-015, D-017, D-022)', async () => {
    expect((await change(301, { from: 'noua', to: 'confirmata' }, null)).json()).toMatchObject({ statusCode: 401, code: 'not_signed_in' });
    expect((await change(301, { from: 'noua', to: 'confirmata' }, neconfirmat.cookie)).json()).toMatchObject({ statusCode: 403, code: 'not_confirmed' });
    expect((await change(301, { from: 'noua', to: 'confirmata' }, ion.cookie)).json()).toMatchObject({ statusCode: 403, code: 'not_staff' });
    expect((await status(301)).status).toBe('noua');
    expect((await change(301, { from: 'noua', to: 'confirmata' }, admin.cookie)).statusCode).toBe(200);
  });

  test('a form type is refused (D-038: JSON only, CSRF)', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/sesizari/301/status', payload: 'from=noua&to=confirmata',
      headers: { cookie: operator.cookie, 'content-type': 'application/x-www-form-urlencoded' } });
    expect(res.statusCode).toBe(415);
    expect((await status(301)).status).toBe('noua');
  });
});

describe('the reason (D-015, D-028: 5–500 characters after trimming)', () => {
  test('rejecting or reopening without a reason, or with one too short, too long or with a NUL, is 400 invalid_reason', async () => {
    for (const reason of [undefined, null, '', '   ', 'abcd', 'x'.repeat(501), 'Motiv cu \0 în el']) {
      expect((await change(301, { from: 'noua', to: 'respinsa', reason })).json(), String(reason)).toMatchObject({ statusCode: 400, code: 'invalid_reason' });
      expect((await change(304, { from: 'rezolvata', to: 'confirmata', reason })).json()).toMatchObject({ statusCode: 400, code: 'invalid_reason' });
    }
    expect(await count('SELECT count(*) FROM status_changes')).toBe(0);
  });

  test('the reason is kept trimmed; 5 and 500 characters pass, an emoji counts as one', async () => {
    expect((await change(301, { from: 'noua', to: 'respinsa', reason: `  ${REASON}  ` })).statusCode).toBe(200);
    expect((await change(302, { from: 'confirmata', to: 'respinsa', reason: 'abcde' })).statusCode).toBe(200);
    expect((await change(303, { from: 'in-lucru', to: 'respinsa', reason: '🙂'.repeat(500) })).statusCode).toBe(200);
    const { rows } = await client.query<{ reason: string }>('SELECT reason FROM status_changes ORDER BY id');
    expect(rows[0]!.reason).toBe(REASON);
  });

  test('a step that needs no reason does not keep one', async () => {
    expect((await change(301, { from: 'noua', to: 'confirmata', reason: REASON })).statusCode).toBe(200);
    expect((await client.query('SELECT reason FROM status_changes')).rows[0].reason).toBeNull();
  });
});

describe('the resolution photo (D-015, D-033, D-042)', () => {
  test('rezolvată without a photo is 400 photo_required', async () => {
    for (const uploadId of [undefined, null])
      expect((await change(303, { from: 'in-lucru', to: 'rezolvata', uploadId })).json()).toMatchObject({ statusCode: 400, code: 'photo_required' });
    expect((await status(303)).status).toBe('in-lucru');
  });

  test('an Operator and an Admin can upload a photo (D-042 (1)); a Cetățean cannot use it for a resolution', async () => {
    await upload(admin.cookie);
    const citizens = await upload(ana.cookie);
    expect((await change(303, { from: 'in-lucru', to: 'rezolvata', uploadId: citizens })).json()).toMatchObject({ statusCode: 400, code: 'upload_invalid' });
  });

  test('an upload of another account, one used by a sesizare or a status change, and one over 24 hours old are upload_invalid', async () => {
    const other = await upload(admin.cookie);
    expect((await change(303, { from: 'in-lucru', to: 'rezolvata', uploadId: other })).json()).toMatchObject({ code: 'upload_invalid' });
    expect((await change(303, { from: 'in-lucru', to: 'rezolvata', uploadId: reportPhoto })).json()).toMatchObject({ code: 'upload_invalid' });
    const mine = await upload();
    expect((await change(303, { from: 'in-lucru', to: 'rezolvata', uploadId: mine })).statusCode).toBe(200);
    await client.query("UPDATE sesizari SET status = 'in-lucru' WHERE id = 302");
    expect((await change(302, { from: 'in-lucru', to: 'rezolvata', uploadId: mine })).json()).toMatchObject({ code: 'upload_invalid' });
    const old = await upload();
    now += DAY + SEC;
    expect((await change(302, { from: 'in-lucru', to: 'rezolvata', uploadId: old })).json()).toMatchObject({ code: 'upload_invalid' });
    expect((await status(302)).status).toBe('in-lucru');
  });

  test('the photo is served through its sesizare and status change only, a day in the caches (D-038)', async () => {
    await change(303, { from: 'in-lucru', to: 'rezolvata', uploadId: await upload() });
    const { rows: [c] } = await client.query<{ id: number }>('SELECT id FROM status_changes WHERE sesizare_id = 303');
    for (const size of ['thumb', 'large']) {
      const res = await app.inject({ method: 'GET', url: `/api/sesizari/303/status/${c!.id}/photo/${size}` });
      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toBe('image/jpeg');
      expect(res.headers['cache-control']).toBe('public, max-age=86400');
      expect(res.rawPayload.subarray(0, 2).toString('hex')).toBe('ffd8');
    }
    expect((await app.inject({ method: 'GET', url: `/api/sesizari/301/status/${c!.id}/photo/thumb` })).statusCode).toBe(404);
    expect((await app.inject({ method: 'GET', url: `/api/sesizari/303/status/${c!.id}/photo/original` })).statusCode).toBe(400);
    await change(301, { from: 'noua', to: 'confirmata' });
    const { rows: [n] } = await client.query<{ id: number }>('SELECT id FROM status_changes WHERE sesizare_id = 301');
    expect((await app.inject({ method: 'GET', url: `/api/sesizari/301/status/${n!.id}/photo/thumb` })).statusCode).toBe(404);
  });

  test('the cleanup of old uploads keeps a resolution photo (D-042 (4))', async () => {
    const photo = await upload();
    await change(303, { from: 'in-lucru', to: 'rezolvata', uploadId: photo });
    now += DAY + SEC;
    await upload();
    expect(await count('SELECT count(*) FROM photos WHERE id = $1', [photo])).toBe(1);
  });
});

describe('the status the operator saw (Q-072)', () => {
  test('a change from a status that is no longer current is 409 stale_status and changes nothing', async () => {
    expect((await change(302, { from: 'noua', to: 'confirmata' })).json()).toMatchObject({ statusCode: 409, code: 'stale_status' });
    expect((await change(306, { from: 'noua', to: 'confirmata' })).json()).toMatchObject({ statusCode: 409, code: 'stale_status' });
    expect(await count('SELECT count(*) FROM status_changes')).toBe(0);
  });

  test('the 409 carries the status the sesizare has now, for DS-011 to show (Bucata 11b)', async () => {
    expect((await change(302, { from: 'noua', to: 'confirmata' })).json()).toMatchObject({ code: 'stale_status', status: 'confirmata' });
    expect((await change(306, { from: 'noua', to: 'confirmata' })).json()).toMatchObject({ code: 'stale_status', status: 'fuzionata' });
  });

  test('two changes sent at once from the same status: one is saved, the other is 409', async () => {
    const [a, b] = await Promise.all([change(301, { from: 'noua', to: 'confirmata' }), change(301, { from: 'noua', to: 'respinsa', reason: REASON }, admin.cookie)]);
    expect([a.statusCode, b.statusCode].sort()).toEqual([200, 409]);
    expect(await count('SELECT count(*) FROM status_changes WHERE sesizare_id = 301')).toBe(1);
  });
});

describe('reopening (D-015, D-021 (2), D-024)', () => {
  test('the termen starts again from the day of the reopening, with the SLA in force that day, skipping 30 Nov and 1 Dec', async () => {
    now = new Date('2026-11-27T10:00:00Z').getTime(); // a Friday
    const before = salubritate.sla_days;
    await client.query('UPDATE categories SET sla_days = 5 WHERE id = $1', [salubritate.category_id]);
    try {
      await client.query("UPDATE sesizari SET status = 'rezolvata' WHERE id = 302");
      const res = await change(302, { from: 'rezolvata', to: 'confirmata', reason: 'Problema a reapărut la aceeași adresă.' });
      expect(res.statusCode).toBe(200);
      // Wed 2, Thu 3, Fri 4, Mon 7, Tue 8 December
      expect((await status(302)).due_on).toBe('2026-12-08');
      expect(res.json().termen).toEqual({ left: 6 }); // Fri 27 Nov (today) to Tue 8 Dec
    } finally {
      await client.query('UPDATE categories SET sla_days = $2 WHERE id = $1', [salubritate.category_id, before]);
    }
  });

  test('a step that is not a reopening keeps the termen', async () => {
    await change(301, { from: 'noua', to: 'confirmata' });
    expect((await status(301)).due_on).toBe('2026-12-02');
  });

  test('the reopening of a respinsă one also restarts it', async () => {
    await change(305, { from: 'respinsa', to: 'confirmata', reason: 'Respinsă din greșeală.' });
    expect((await status(305)).due_on).toBe(addWorkingDays(bucharestDay(new Date(now)), groapa.sla_days));
  });
});

describe('the rows of the notification job (D-032)', () => {
  test('one row per Cetățean follower, in the change itself; an Operator who follows gets none', async () => {
    await client.query('INSERT INTO follows (sesizare_id, user_id) VALUES (301, $1), (301, $2)', [ion.id, operator.id]);
    await change(301, { from: 'noua', to: 'confirmata' });
    const { rows } = await client.query<{ user_id: number; change_id: number; sent_at: Date | null; created_at: Date }>(
      'SELECT user_id, change_id, sent_at, created_at FROM notification_events ORDER BY user_id');
    const { rows: [c] } = await client.query<{ id: number }>('SELECT id FROM status_changes');
    expect(rows.map(r => r.user_id)).toEqual([ana.id, ion.id].sort((a, b) => a - b));
    for (const r of rows) {
      expect(r.change_id).toBe(c!.id);
      expect(r.sent_at).toBeNull();
      expect(r.created_at.getTime()).toBe(now);
    }
  });

  test('a refused change writes no row', async () => {
    await change(302, { from: 'noua', to: 'confirmata' });
    await change(301, { from: 'noua', to: 'respinsa' });
    expect(await count('SELECT count(*) FROM notification_events')).toBe(0);
  });
});

describe('the status history on DS-002 (GET /api/sesizari/:id)', () => {
  test('every step, oldest first, with its reason and whether it has a photo; the status since the last step', async () => {
    await change(301, { from: 'noua', to: 'confirmata' });
    now += MIN;
    await change(301, { from: 'confirmata', to: 'in-lucru' });
    now += MIN;
    await change(301, { from: 'in-lucru', to: 'rezolvata', uploadId: await upload() });
    now += MIN;
    await change(301, { from: 'rezolvata', to: 'confirmata', reason: 'Problema a reapărut la aceeași adresă.' });
    const body = (await detail(301)).json();
    const at = (k: number) => new Date(START + k * MIN).toISOString();
    expect(body.history.map(({ id: _, ...h }: { id: number }) => h)).toEqual([
      { from: 'noua', to: 'confirmata', reason: null, photo: false, at: at(0) },
      { from: 'confirmata', to: 'in-lucru', reason: null, photo: false, at: at(1) },
      { from: 'in-lucru', to: 'rezolvata', reason: null, photo: true, at: at(2) },
      { from: 'rezolvata', to: 'confirmata', reason: 'Problema a reapărut la aceeași adresă.', photo: false, at: at(3) },
    ]);
    expect(body.statusSince).toBe(at(3));
    expect(JSON.stringify(body)).not.toContain('Oana');
  });

  test('without steps: an empty history, the status since the report', async () => {
    const body = (await detail(307)).json();
    expect(body.history).toEqual([]);
    expect(body.statusSince).toBe('2026-11-21T08:00:00.000Z');
  });

  test('an Operator or Admin also gets the Cetățean followers and the SLA of the category; nobody else does', async () => {
    await client.query('INSERT INTO follows (sesizare_id, user_id) VALUES (301, $1), (301, $2)', [ion.id, operator.id]);
    for (const cookie of [operator.cookie, admin.cookie])
      expect((await detail(301, cookie)).json().triage).toEqual({ followers: 2, slaDays: salubritate.sla_days });
    for (const cookie of [undefined, ana.cookie, ion.cookie, neconfirmat.cookie]) expect((await detail(301, cookie)).json().triage).toBeNull();
  });
});

describe('GET /api/triage: the queue of DS-004 (Q-025)', () => {
  test('only a signed-in, confirmed Operator or Admin; never kept by a shared cache', async () => {
    expect((await queue('', null)).json()).toMatchObject({ statusCode: 401, code: 'not_signed_in' });
    expect((await queue('', neconfirmat.cookie)).json()).toMatchObject({ statusCode: 403, code: 'not_confirmed' });
    expect((await queue('', ion.cookie)).json()).toMatchObject({ statusCode: 403, code: 'not_staff' });
    const res = await queue('', admin.cookie);
    expect(res.statusCode).toBe(200);
    expect(res.headers['cache-control']).toBe('private, no-store');
  });

  test('by default the open ones, by SLA: late first, then the fewest days left, then more people affected', async () => {
    const body = (await queue()).json();
    expect(body.items.map((i: { id: number }) => i.id)).toEqual([302, 303, 307, 301]);
    expect(body.items[0]).toMatchObject({ id: 302, status: 'confirmata', category: 'Salubritate', street: 'Strada Viena', termen: { over: 3 }, votes: 1 });
    expect(body.items[2]).toMatchObject({ id: 307, termen: { left: 4 }, votes: 2 }); // Wed 25, Thu 26, Fri 27, Wed 2 Dec
    expect(body).toMatchObject({ open: 4, late: 2 });
  });

  test('the status filter adds the closed ones, last, newest first; fuzionată never', async () => {
    const all = '?status=noua&status=confirmata&status=in-lucru&status=rezolvata&status=respinsa';
    expect((await queue(all)).json().items.map((i: { id: number }) => i.id)).toEqual([302, 303, 307, 301, 305, 304]);
    expect((await queue('?status=rezolvata')).json().items.map((i: { id: number }) => i.id)).toEqual([304]);
    expect((await queue('?status=fuzionata')).statusCode).toBe(400);
  });

  test('by category and by street; the counts of the summary ignore the filters', async () => {
    let body = (await queue(`?categorie=${salubritate.category_id}`)).json();
    expect(body.items.map((i: { id: number }) => i.id)).toEqual([302, 301]);
    expect(body).toMatchObject({ open: 4, late: 2 });
    body = (await queue(`?strada=${encodeURIComponent('Strada Oslo')}`)).json();
    expect(body.items.map((i: { id: number }) => i.id)).toEqual([301]);
  });

  test('a street that is not one of the 16, or a category that is not an id, is a 400', async () => {
    expect((await queue('?strada=Strada%20Inexistent%C4%83')).statusCode).toBe(400);
    expect((await queue('?categorie=abc')).statusCode).toBe(400);
  });
});

describe('the export: data_rezolvarii (D-040 (8), Q-070)', () => {
  const resolvedAt = async (id: number) => {
    const res = await app.inject({ method: 'GET', url: '/api/export.geojson' });
    return res.json().features.find((f: { properties: { id: number } }) => f.properties.id === id).properties.data_rezolvarii;
  };

  test('the last resolution, in Bucharest time, while the sesizare is rezolvată; empty after a reopening', async () => {
    expect(await resolvedAt(304)).toBeNull(); // rezolvată without a history (written before Bucata 11)
    await client.query("UPDATE sesizari SET status = 'in-lucru' WHERE id = 303");
    await change(303, { from: 'in-lucru', to: 'rezolvata', uploadId: await upload() });
    expect(await resolvedAt(303)).toBe('2026-11-25T12:00:00+02:00');
    now += DAY;
    await change(303, { from: 'rezolvata', to: 'confirmata', reason: 'Problema a reapărut la aceeași adresă.' });
    expect(await resolvedAt(303)).toBeNull();
    await change(303, { from: 'confirmata', to: 'in-lucru' });
    now += DAY;
    await change(303, { from: 'in-lucru', to: 'rezolvata', uploadId: await upload() });
    expect(await resolvedAt(303)).toBe('2026-11-27T12:00:00+02:00');
  });
});
