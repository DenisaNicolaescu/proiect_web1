// Bucata 12: the merge and unmerge of DS-012 on the real PostGIS of D-023. A merge keeps every row (D-005): the votes are counted
// once per account (COUNT DISTINCT user_id) before the merge, after it and after the unmerge; the comments, photo and followers
// of the pair are aggregated and come back; the secondary's followers get the rows for the job (D-015, D-032); the merge locks the
// secondary against a vote that arrives meanwhile (Q-067); the export fills unita_cu (D-040 (8)). Each test builds its own app.
import type { FastifyInstance } from 'fastify';
import pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { createAccount } from '../src/accounts/accounts.js';
import { createSession } from '../src/accounts/queries.js';
import { buildServer } from '../src/app.js';

const url = process.env.TEST_DATABASE_URL ?? '';
const client = new pg.Client({ connectionString: url });
const db = new pg.Pool({ connectionString: url });
const START = new Date('2026-11-25T10:00:00Z').getTime();
const DAY = 24 * 60 * 60_000;

let app: FastifyInstance;
const TABLES = 'notification_events, status_changes, comments, votes, follows, sesizari, photos';
const reset = async () => {
  await client.query(`TRUNCATE ${TABLES}`);
  await client.query("DELETE FROM users WHERE email LIKE '%@merge.test'");
};
type Account = { id: number; cookie: string };
let ana: Account, ion: Account, dan: Account, operator: Account, admin: Account;
const account = async (email: string, name: string, role: 'cetatean' | 'operator' | 'admin'): Promise<Account> => {
  const id = await createAccount(client, { email, name, password: 'parola-merge', role, confirmed: true });
  return { id, cookie: `sid=${await createSession(client, id, new Date(START), 365 * DAY)}` };
};
type Sub = { id: number };
const sub = async (cat: string, name: string) => (await client.query<Sub>(
  'SELECT s.id FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.name = $1 AND s.name = $2', [cat, name])).rows[0]!;
let groapa: Sub, deseuri: Sub;

// id, status, subcategory (G groapă, S deșeuri), latitude, reported_at. A and B are on the same point; C is 31 m from them (a
// duplicate too); D is 111 m away; E is another category; F was reported 40 days ago; G is closed.
type Row = [number, string, 'G' | 'S', number, string];
const LAT = 45.81628;
const ROWS: Row[] = [
  [401, 'confirmata', 'G', LAT, '2026-11-20T08:00:00Z'], [402, 'in-lucru', 'G', LAT, '2026-11-21T08:00:00Z'],
  [403, 'noua', 'G', LAT + 0.00028, '2026-11-22T08:00:00Z'], [404, 'noua', 'G', LAT + 0.001, '2026-11-22T08:00:00Z'],
  [405, 'noua', 'S', LAT, '2026-11-22T08:00:00Z'], [406, 'noua', 'G', LAT, '2026-10-16T08:00:00Z'],
  [407, 'rezolvata', 'G', LAT, '2026-11-20T08:00:00Z'],
];

beforeAll(async () => {
  await client.connect();
  await reset();
  ana = await account('ana@merge.test', 'Ana P.', 'cetatean');
  ion = await account('ion@merge.test', 'Ion M.', 'cetatean');
  dan = await account('dan@merge.test', 'Dan V.', 'cetatean');
  operator = await account('op@merge.test', 'Oana Operator', 'operator');
  admin = await account('adm@merge.test', 'Adi Admin', 'admin');
  groapa = await sub('Străzi și iluminat', 'Groapă');
  deseuri = await sub('Salubritate', 'Deșeuri abandonate');
});
beforeEach(async () => {
  app = buildServer({ db, now: () => new Date(START) });
  await client.query(`TRUNCATE ${TABLES}`);
  const { rows: [p] } = await client.query<{ id: number }>("INSERT INTO photos (large, thumb) VALUES ('\\x00', '\\x00') RETURNING id");
  for (const [id, status, s, lat, at] of ROWS) {
    await client.query(
      `INSERT INTO sesizari (id, author_id, subcategory_id, title, description, street, location, status, photo_id, reported_at, due_on)
       VALUES ($1, $2, $3, $4, 'Descrierea sesizării de test.', 'Strada Oslo', ST_SetSRID(ST_MakePoint(24.13156, $5), 4326)::geography,
         $6, $7, $8, '2026-12-10')`, [id, ana.id, s === 'G' ? groapa.id : deseuri.id, `Sesizarea de test ${id}`, lat, status, p!.id, at]);
    await client.query('INSERT INTO votes (sesizare_id, user_id) VALUES ($1, $2)', [id, ana.id]); // the author's report is her vote (Q-016)
    await client.query('INSERT INTO follows (sesizare_id, user_id) VALUES ($1, $2)', [id, ana.id]);
  }
  // #401: ion votes and follows; #402: dan votes, ion follows (ion is on both: one person); one comment on each
  await client.query('INSERT INTO votes (sesizare_id, user_id) VALUES (401, $1), (402, $2)', [ion.id, dan.id]);
  await client.query('INSERT INTO follows (sesizare_id, user_id) VALUES (401, $1), (402, $1)', [ion.id]);
  await client.query(
    `INSERT INTO comments (sesizare_id, user_id, by_operator, text, created_at) VALUES
     (401, $1, false, 'Comentariu la 401.', '2026-11-23T08:00:00Z'), (402, $2, false, 'Comentariu la 402.', '2026-11-24T08:00:00Z')`, [ion.id, dan.id]);
});
afterEach(async () => { await app.close(); });
afterAll(async () => { await reset(); await client.end(); await db.end(); });

const merge = (id: number, into: number, cookie: string | null = operator.cookie) =>
  app.inject({ method: 'POST', url: `/api/sesizari/${id}/merge`, payload: { into }, remoteAddress: '10.0.0.1', headers: cookie ? { cookie } : {} });
const unmerge = (id: number, cookie: string | null = operator.cookie) =>
  app.inject({ method: 'POST', url: `/api/sesizari/${id}/unmerge`, remoteAddress: '10.0.0.1', headers: cookie ? { cookie } : {} });
const get = (path: string, cookie: string | null = operator.cookie) => app.inject({ method: 'GET', url: path, headers: cookie ? { cookie } : {} });
const detail = async (id: number, cookie: string | null = operator.cookie) => (await get(`/api/sesizari/${id}`, cookie)).json();
const count = async (sql: string, params: unknown[] = []) => Number((await client.query(sql, params)).rows[0].count);
const rowOf = async (id: number) => (await client.query<{ status: string; merged_into_id: number | null }>(
  'SELECT status, merged_into_id FROM sesizari WHERE id = $1', [id])).rows[0]!;
const events = async () => (await client.query<{ user_id: number; change_id: number }>(
  'SELECT user_id, change_id FROM notification_events ORDER BY change_id, user_id')).rows;

describe('GET /api/sesizari/:id/duplicates: the possible duplicates (D-005, D-030)', () => {
  test('same category, strictly under 50 m, open, in the last 30 days: #401 has #402 and #403, nearest first', async () => {
    const res = await get('/api/sesizari/401/duplicates');
    expect(res.statusCode).toBe(200);
    // #402 at 0 m, #403 at 31 m; not #404 (111 m), #405 (other category), #406 (40 days), #407 (rezolvată)
    expect(res.json().items.map((d: { id: number; distance: number }) => [d.id, d.distance])).toEqual([[402, 0], [403, 31]]);
  });

  test('a sesizare with none gets an empty list; a closed one has none', async () => {
    expect((await get('/api/sesizari/404/duplicates')).json().items).toEqual([]);
    expect((await get('/api/sesizari/407/duplicates')).json().items).toEqual([]);
  });

  test('only a confirmed Operator or Admin asks; an unknown sesizare is a 404', async () => {
    expect((await get('/api/sesizari/401/duplicates', null)).statusCode).toBe(401);
    expect((await get('/api/sesizari/401/duplicates', ana.cookie)).statusCode).toBe(403);
    expect((await get('/api/sesizari/401/duplicates', admin.cookie)).statusCode).toBe(200);
    expect((await get('/api/sesizari/999/duplicates')).statusCode).toBe(404);
  });

  test('the queue marks the sesizări with a possible duplicate with the closest one', async () => {
    const q = (await get('/api/triage')).json();
    expect(q.duplicates).toEqual({ 401: 402, 402: 401, 403: 401 });
  });
});

describe('the votes: COUNT(DISTINCT user_id) before the merge, after it and after the unmerge (D-005)', () => {
  const votes = async (id: number) => (await detail(id)).votes;
  const voteRows = () => count('SELECT count(*) FROM votes');

  test('4 vote rows, 3 people on the primary after the merge, back to 2 and 2 after the unmerge, no row ever touched', async () => {
    // before: #401 ana + ion = 2; #402 ana + dan = 2; ana is on both
    expect([await votes(401), await votes(402)]).toEqual([2, 2]);
    const rows = await voteRows();
    expect(rows).toBe(ROWS.length + 2); // the seven authors' votes, ion's and dan's
    expect((await merge(402, 401)).statusCode).toBe(200);
    // after: ana, ion, dan: 3 people, not 4; the secondary no longer asks for votes of its own
    expect(await votes(401)).toBe(3);
    expect(await voteRows()).toBe(rows);
    expect((await unmerge(402)).statusCode).toBe(200);
    expect([await votes(401), await votes(402)]).toEqual([2, 2]);
    expect(await voteRows()).toBe(rows);
  });

  test('the vote count of the list, the export and the vote answer count the pair once per account', async () => {
    await merge(402, 401);
    expect((await get('/api/sesizari', null)).json().items.find((i: { id: number }) => i.id === 401).votes).toBe(3);
    // a new vote on the primary counts once more; the same account again changes nothing
    expect((await app.inject({ method: 'PUT', url: '/api/sesizari/401/vote', remoteAddress: '10.0.0.2', headers: { cookie: (await account('nou@merge.test', 'Nou N.', 'cetatean')).cookie } })).json())
      .toEqual({ votes: 4, voted: true });
  });

  test('an Operator or Admin account that voted before a promotion does not count (D-022), merged or not', async () => {
    await client.query('INSERT INTO votes (sesizare_id, user_id) VALUES (402, $1)', [admin.id]);
    await merge(402, 401);
    expect(await votes(401)).toBe(3);
    await client.query('DELETE FROM votes WHERE user_id = $1', [admin.id]);
  });

  test('the primary already holding a merged sesizare counts all of them once', async () => {
    await merge(403, 401); // 403: ana only
    await client.query('INSERT INTO votes (sesizare_id, user_id) VALUES (403, $1)', [dan.id]);
    expect(await votes(401)).toBe(3); // ana, ion, dan
    await merge(402, 401);
    expect(await votes(401)).toBe(3);
    await unmerge(402);
    expect(await votes(401)).toBe(3); // dan is still there through #403
    await unmerge(403);
    expect(await votes(401)).toBe(2);
  });
});

describe('POST /api/sesizari/:id/merge and /unmerge', () => {
  test('the secondary becomes fuzionată, linked to the primary; the primary keeps its status', async () => {
    const res = await merge(402, 401);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ id: 401, status: 'confirmata', merges: [{ id: 402 }] });
    expect(await rowOf(402)).toEqual({ status: 'fuzionata', merged_into_id: 401 });
    expect((await rowOf(401)).status).toBe('confirmata');
    expect(await detail(402)).toMatchObject({ status: 'fuzionata', mergedInto: 401, termen: null });
  });

  test('the unmerge puts back the status the secondary had, exactly (în lucru), and clears the link', async () => {
    await merge(402, 401);
    const res = await unmerge(402);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ id: 402, status: 'in-lucru', mergedInto: null });
    expect(await rowOf(402)).toEqual({ status: 'in-lucru', merged_into_id: null });
    expect((await detail(401)).merges).toEqual([]);
  });

  test('an Admin merges too; a Cetățean or a Vizitator does not, and nothing changes', async () => {
    expect((await merge(402, 401, null)).statusCode).toBe(401);
    expect((await merge(402, 401, ana.cookie)).statusCode).toBe(403);
    expect((await rowOf(402)).status).toBe('in-lucru');
    expect((await merge(402, 401, admin.cookie)).statusCode).toBe(200);
    expect((await unmerge(402, ana.cookie)).statusCode).toBe(403);
    expect((await unmerge(402, admin.cookie)).statusCode).toBe(200);
  });

  test.each([
    ['another category', 405, 401], ['111 m away', 404, 401], ['reported 40 days ago', 406, 401], ['a closed secondary', 407, 401],
    ['a closed primary', 401, 407], ['itself', 401, 401],
  ])('not a pair of D-005 and D-030: %s is refused with not_duplicates, nothing changes', async (_name, secondary, primary) => {
    const res = await merge(secondary, primary);
    expect(res.statusCode).toBe(400);
    expect(res.json().code).toBe('not_duplicates');
    expect(await count("SELECT count(*) FROM sesizari WHERE merged_into_id IS NOT NULL")).toBe(0);
    expect(await count('SELECT count(*) FROM status_changes')).toBe(0);
  });

  test('an unknown sesizare or primary is a 404 or not_duplicates', async () => {
    expect((await merge(999, 401)).statusCode).toBe(404);
    expect((await merge(402, 999)).json().code).toBe('not_duplicates');
  });

  test('already merged: 409 already_merged with where it went; the second merge changes nothing (the mock\'s conflict)', async () => {
    await merge(402, 401);
    const res = await merge(402, 403);
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'already_merged', mergedInto: 401 });
    expect((await rowOf(402)).merged_into_id).toBe(401);
  });

  test('no chains (D-030 (3)): a fuzionată primary and a secondary that holds merges are refused', async () => {
    await merge(402, 401);
    const toMerged = await merge(403, 402); // 402 is fuzionată, so it is no duplicate candidate either
    expect(toMerged.statusCode).toBe(400);
    const holder = await merge(401, 403); // 401 holds #402
    expect(holder.statusCode).toBe(409);
    expect(holder.json().code).toBe('has_merges');
  });

  test('the unmerge as the browser sends it: Content-Type application/json and no body (a 400 before the fix)', async () => {
    await merge(402, 401);
    const res = await app.inject({ method: 'POST', url: '/api/sesizari/402/unmerge', remoteAddress: '10.0.0.1',
      headers: { cookie: operator.cookie, 'content-type': 'application/json', accept: 'application/json' } });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ id: 402, status: 'in-lucru', mergedInto: null });
  });

  test('an empty JSON body does not hide a required one: the merge without `into` is still a 400', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/sesizari/402/merge', remoteAddress: '10.0.0.1',
      headers: { cookie: operator.cookie, 'content-type': 'application/json' } });
    expect(res.statusCode).toBe(400);
  });

  test('an unmerge of a sesizare that is not merged is a 409 not_merged', async () => {
    const res = await unmerge(401);
    expect(res.statusCode).toBe(409);
    expect(res.json().code).toBe('not_merged');
  });

  test('two merges of the same secondary at once: one wins, the other is told it was merged', async () => {
    const [a, b] = await Promise.all([merge(402, 401), merge(402, 403)]);
    expect([a.statusCode, b.statusCode].sort()).toEqual([200, 409]);
    expect(await count("SELECT count(*) FROM status_changes WHERE to_status = 'fuzionata'")).toBe(1);
  });
});

describe('the comments, photo and followers of the pair are aggregated and come back (D-005)', () => {
  test('the primary shows its own and the secondary\'s comments, oldest first, the second "din #402"; the unmerge returns them', async () => {
    await merge(402, 401);
    const c = (await detail(401)).comments;
    expect(c.map((x: { text: string; from?: number }) => [x.text, x.from])).toEqual([['Comentariu la 401.', undefined], ['Comentariu la 402.', 402]]);
    expect(await count('SELECT count(*) FROM comments')).toBe(2); // none moved or copied
    await unmerge(402);
    expect((await detail(401)).comments).toHaveLength(1);
    expect((await detail(402)).comments.map((x: { text: string }) => x.text)).toEqual(['Comentariu la 402.']);
  });

  test('the primary lists the sesizare merged into it, for its photo "Din #N"', async () => {
    await merge(402, 401);
    expect((await detail(401)).merges).toEqual([{ id: 402, title: 'Sesizarea de test 402', at: expect.any(String) }]);
  });

  test('the secondary\'s followers get the status changes of the primary, once each (D-030 (4))', async () => {
    await merge(402, 401);
    await client.query('TRUNCATE notification_events');
    const res = await app.inject({ method: 'POST', url: '/api/sesizari/401/status', remoteAddress: '10.0.0.1', headers: { cookie: operator.cookie },
      payload: { from: 'confirmata', to: 'in-lucru' } });
    expect(res.statusCode).toBe(200);
    // followers of #401: ana, ion; of #402: ana, ion: two people, one row each
    expect((await events()).map(e => e.user_id)).toEqual([ana.id, ion.id].sort((x, y) => x - y));
    await client.query('INSERT INTO follows (sesizare_id, user_id) VALUES (402, $1)', [dan.id]);
    await client.query('TRUNCATE notification_events');
    await app.inject({ method: 'POST', url: '/api/sesizari/401/status', remoteAddress: '10.0.0.1', headers: { cookie: operator.cookie },
      payload: { from: 'in-lucru', to: 'rezolvata', uploadId: null } }); // refused: no photo, so no row
    expect(await events()).toEqual([]);
  });

  test('the Triaj panel counts the followers of the pair once per person', async () => {
    expect((await detail(401)).triage.followers).toBe(2);
    await merge(402, 401);
    expect((await detail(401)).triage.followers).toBe(2); // ana and ion are on both
  });
});

describe('the status history and the rows for the emails (D-015, D-032)', () => {
  test('a merge is a step of the secondary, with its followers\' rows; the primary\'s followers get none', async () => {
    await merge(402, 401);
    const { rows: [h] } = await client.query('SELECT sesizare_id, from_status, to_status, other_id, reason, photo_id FROM status_changes');
    expect(h).toEqual({ sesizare_id: 402, from_status: 'in-lucru', to_status: 'fuzionata', other_id: 401, reason: null, photo_id: null });
    // #402's followers: ana and ion: one row each, written with the step
    expect((await events()).map(e => e.user_id)).toEqual([ana.id, ion.id].sort((x, y) => x - y));
    expect(await count('SELECT count(DISTINCT change_id) FROM notification_events')).toBe(1);
  });

  test('an unmerge is a second step, from fuzionată back, with its own rows', async () => {
    await merge(402, 401);
    await unmerge(402);
    const { rows } = await client.query('SELECT from_status, to_status, other_id FROM status_changes ORDER BY id');
    expect(rows).toEqual([{ from_status: 'in-lucru', to_status: 'fuzionata', other_id: 401 }, { from_status: 'fuzionata', to_status: 'in-lucru', other_id: 401 }]);
    expect(await count('SELECT count(*) FROM notification_events')).toBe(4);
  });

  test('both timelines keep the merge and add the unmerge; the status "since" of the primary does not move', async () => {
    const before = (await detail(401)).statusSince;
    await merge(402, 401);
    await unmerge(402);
    const p = await detail(401), s = await detail(402);
    const shape = (h: { from: string; to: string; merge?: object }[]) => h.map(x => [x.from, x.to, x.merge]);
    const pair = { secondary: 402, primary: 401 };
    expect(shape(p.history)).toEqual([['in-lucru', 'fuzionata', pair], ['fuzionata', 'in-lucru', pair]]);
    expect(shape(s.history)).toEqual(shape(p.history));
    expect(p.statusSince).toBe(before);
    expect(s.statusSince).toBe(s.history.at(-1).at);
  });

  test('a sesizare with no merge keeps the history it had: no merge key', async () => {
    await app.inject({ method: 'POST', url: '/api/sesizari/403/status', remoteAddress: '10.0.0.1', headers: { cookie: operator.cookie },
      payload: { from: 'noua', to: 'confirmata' } });
    expect((await detail(403)).history[0]).not.toHaveProperty('merge');
  });
});

describe('a vote, follow or comment while the merge runs (Q-067)', () => {
  test('on a fuzionată sesizare the write is refused with 409 merged, whichever came first', async () => {
    await merge(402, 401);
    const hdr = { cookie: ion.cookie };
    expect((await app.inject({ method: 'PUT', url: '/api/sesizari/402/vote', remoteAddress: '10.0.0.3', headers: hdr })).statusCode).toBe(409);
    expect((await app.inject({ method: 'PUT', url: '/api/sesizari/402/follow', remoteAddress: '10.0.0.3', headers: hdr })).statusCode).toBe(409);
    expect((await app.inject({ method: 'POST', url: '/api/sesizari/402/comments', remoteAddress: '10.0.0.3', headers: hdr, payload: { text: 'Încă o părere.' } })).statusCode).toBe(409);
  });

  test('a vote and a merge at once: a vote answered 200 is counted on the primary, one refused leaves no row', async () => {
    for (let n = 0; n < 6; n++) {
      await client.query('TRUNCATE status_changes, notification_events'); // new run of the same pair
      await client.query('UPDATE sesizari SET status = $1, merged_into_id = NULL WHERE id = 402', ['in-lucru']);
      await client.query('DELETE FROM votes WHERE user_id = $1 AND sesizare_id = 402', [ion.id]);
      const [m, v] = await Promise.all([merge(402, 401),
        app.inject({ method: 'PUT', url: '/api/sesizari/402/vote', remoteAddress: `10.0.1.${n}`, headers: { cookie: ion.cookie } })]);
      expect(m.statusCode).toBe(200);
      expect([200, 409]).toContain(v.statusCode);
      // ion already voted on #401: his vote on #402 is the same person, so the count is 3 either way; the row exists only if it was accepted
      expect(await count('SELECT count(*) FROM votes WHERE sesizare_id = 402 AND user_id = $1', [ion.id])).toBe(v.statusCode === 200 ? 1 : 0);
      expect((await detail(401)).votes).toBe(3);
      await unmerge(402);
    }
  });
});

describe('the export (D-040 (8))', () => {
  test('unita_cu holds the primary of a merged sesizare and nothing else', async () => {
    await merge(402, 401);
    const res = await get('/api/export.csv', null);
    expect(res.statusCode).toBe(200);
    const lines = res.body.split(/\r?\n/);
    const header = lines[0]!.replace(/^﻿/, '').split(',');
    const col = header.indexOf('unita_cu');
    expect(col).toBeGreaterThan(0);
    const cell = (id: number) => lines.find(l => l.startsWith(`${id},`))!.split(',')[col];
    expect([cell(402), cell(401), cell(403)]).toEqual(['401', '', '']);
  });
});
