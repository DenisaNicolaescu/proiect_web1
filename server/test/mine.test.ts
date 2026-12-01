// Bucata 14: GET /api/me/sesizari of DS-009 on the real PostGIS of D-023: what an account reported and what it follows, newest first
// in both (Q-032), the author's anonymous mark (Q-018), a fuzionată with its primary (D-005), and who may ask (D-017, D-022).
import type { FastifyInstance } from 'fastify';
import pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { createAccount } from '../src/accounts/accounts.js';
import { createSession } from '../src/accounts/queries.js';
import { buildServer } from '../src/app.js';

const url = process.env.TEST_DATABASE_URL ?? '';
const client = new pg.Client({ connectionString: url });
const db = new pg.Pool({ connectionString: url });
const START = new Date('2026-11-25T10:00:00Z').getTime(); // a Wednesday
const DAY = 24 * 60 * 60 * 1000;

let app: FastifyInstance;
const TABLES = 'notification_events, status_changes, comments, votes, follows, sesizari, photos';
type Account = { id: number; cookie: string };
let ana: Account, ion: Account, neconfirmat: Account, operator: Account, admin: Account;
const account = async (email: string, name: string, role: 'cetatean' | 'operator' | 'admin', confirmed = true): Promise<Account> => {
  const id = await createAccount(client, { email, name, password: 'parola-mine-1', role, confirmed });
  return { id, cookie: `sid=${await createSession(client, id, new Date(START), 365 * DAY)}` };
};
const reset = async () => {
  await client.query(`TRUNCATE ${TABLES}`);
  await client.query("DELETE FROM users WHERE email LIKE '%@mine.test'");
};

beforeAll(async () => {
  await client.connect();
  await reset();
  ana = await account('ana@mine.test', 'Ana P.', 'cetatean');
  ion = await account('ion@mine.test', 'Ion M.', 'cetatean');
  neconfirmat = await account('nou@mine.test', 'Nou N.', 'cetatean', false);
  operator = await account('op@mine.test', 'Oana Operator', 'operator');
  admin = await account('adm@mine.test', 'Adi Admin', 'admin');
});
afterAll(async () => { await reset(); await client.end(); await db.end(); });

// id, author, status, reported_at, anonymous, merged into
type Row = [number, Account, string, string, boolean, number | null];
async function seed(rows: Row[]) {
  const { rows: [s] } = await client.query<{ id: number }>(
    "SELECT sc.id FROM subcategories sc JOIN categories c ON c.id = sc.category_id WHERE c.name = 'Salubritate' LIMIT 1");
  const { rows: [p] } = await client.query<{ id: number }>("INSERT INTO photos (large, thumb) VALUES ('\\x00', '\\x00') RETURNING id");
  for (const [id, author, status, at, anonymous, into] of rows) {
    await client.query(
      `INSERT INTO sesizari (id, author_id, subcategory_id, title, description, street, location, status, photo_id, reported_at, due_on, anonymous, merged_into_id)
       VALUES ($1, $2, $3, $4, 'Descrierea sesizării de test.', 'Strada Oslo', ST_SetSRID(ST_MakePoint(24.13156, 45.81628), 4326)::geography,
         $5, $6, $7, '2026-12-02', $8, NULL)`,
      [id, author.id, s!.id, `Sesizarea de test ${id}`, status, p!.id, at, anonymous]);
    await client.query('INSERT INTO votes (sesizare_id, user_id) VALUES ($1, $2)', [id, author.id]);
    await client.query('INSERT INTO follows (sesizare_id, user_id) VALUES ($1, $2)', [id, author.id]); // D-027 (1)
    if (into !== null) await client.query('UPDATE sesizari SET merged_into_id = $2 WHERE id = $1', [id, into]);
  }
}
const mine = (cookie: string | null) => app.inject({ method: 'GET', url: '/api/me/sesizari', headers: cookie ? { cookie } : {} });
const ids = (list: { id: number }[]) => list.map(i => i.id);

beforeEach(async () => {
  app = buildServer({ db, now: () => new Date(START) });
  await client.query(`TRUNCATE ${TABLES}`);
});
afterEach(async () => { await app.close(); });

describe('GET /api/me/sesizari (DS-009)', () => {
  test('reported: the account\'s own sesizări, every status, newest first by report date (Q-032)', async () => {
    await seed([
      [401, ana, 'noua', '2026-11-20T08:00:00Z', false, null],
      [402, ana, 'rezolvata', '2026-11-22T08:00:00Z', false, null],
      [403, ion, 'noua', '2026-11-24T08:00:00Z', false, null],
      [404, ana, 'respinsa', '2026-11-22T08:00:00Z', false, null], // the same moment as #402: the higher id first
    ]);
    const res = await mine(ana.cookie);
    expect(res.statusCode).toBe(200);
    expect(res.headers['cache-control']).toBe('private, no-store');
    expect(ids(res.json().reported)).toEqual([404, 402, 401]);
  });

  test('following: what the account reported (Q-016) and what it follows, not what only others follow', async () => {
    await seed([
      [411, ana, 'noua', '2026-11-20T08:00:00Z', false, null],
      [412, ion, 'noua', '2026-11-23T08:00:00Z', false, null],
      [413, ion, 'confirmata', '2026-11-21T08:00:00Z', false, null],
      [414, ion, 'noua', '2026-11-24T08:00:00Z', false, null],
    ]);
    await client.query('INSERT INTO follows (sesizare_id, user_id) VALUES (412, $1), (413, $1)', [ana.id]);
    const body = (await mine(ana.cookie)).json();
    expect(ids(body.reported)).toEqual([411]);
    expect(ids(body.following)).toEqual([412, 413, 411]);
  });

  test('each item is a list item with the termen and the people affected, and the anonymous mark of its author (Q-018)', async () => {
    await seed([[421, ana, 'noua', '2026-11-24T08:00:00Z', true, null], [422, ana, 'rezolvata', '2026-11-23T08:00:00Z', false, null]]);
    const [anon, solved] = (await mine(ana.cookie)).json().reported;
    expect(anon).toMatchObject({ id: 421, title: 'Sesizarea de test 421', status: 'noua', votes: 1, anonymous: true, mergedInto: null,
      category: 'Salubritate', street: 'Strada Oslo', termen: { left: 4 }, mine: true }); // 26, 27, 30 Nov and 2 Dec: 1 Dec is a holiday (D-024)
    expect(solved).toMatchObject({ id: 422, anonymous: false, termen: null });
    expect(JSON.stringify(anon)).not.toMatch(/author|email|ana@/); // no account data leaves with the item
  });

  test('mine: true only for what the account reported; a sesizare it only follows is not its own (Q-083)', async () => {
    await seed([[451, ana, 'noua', '2026-11-20T08:00:00Z', false, null], [452, ion, 'noua', '2026-11-23T08:00:00Z', false, null]]);
    await client.query('INSERT INTO follows (sesizare_id, user_id) VALUES (452, $1)', [ana.id]);
    const { reported, following } = (await mine(ana.cookie)).json();
    expect(reported.map((i: { mine: boolean }) => i.mine)).toEqual([true]);
    expect(following).toMatchObject([{ id: 452, mine: false }, { id: 451, mine: true }]);
  });

  test('another account\'s anonymous report is never marked anonymous for a follower (Q-018); the author sees its own so', async () => {
    await seed([[461, ion, 'noua', '2026-11-23T08:00:00Z', true, null], [462, ana, 'noua', '2026-11-22T08:00:00Z', true, null]]);
    await client.query('INSERT INTO follows (sesizare_id, user_id) VALUES (461, $1)', [ana.id]);
    const { following } = (await mine(ana.cookie)).json();
    expect(following).toMatchObject([{ id: 461, mine: false, anonymous: false }, { id: 462, mine: true, anonymous: true }]);
    expect((await mine(ion.cookie)).json().reported).toMatchObject([{ id: 461, mine: true, anonymous: true }]);
  });

  test('a fuzionată stays in its author\'s lists, with the sesizare it was merged into (D-005)', async () => {
    await seed([[431, ana, 'confirmata', '2026-11-20T08:00:00Z', false, null], [432, ana, 'fuzionata', '2026-11-22T08:00:00Z', false, 431]]);
    const { reported } = (await mine(ana.cookie)).json();
    expect(reported[0]).toMatchObject({ id: 432, status: 'fuzionata', mergedInto: 431, termen: null });
    expect(reported[1]).toMatchObject({ id: 431, mergedInto: null });
  });

  test('an account without sesizări gets two empty lists', async () => {
    await seed([[441, ana, 'noua', '2026-11-20T08:00:00Z', false, null]]);
    expect((await mine(ion.cookie)).json()).toEqual({ reported: [], following: [] });
  });

  test('only a signed-in, confirmed Cetățean: 401, 403 not_confirmed, 403 not_citizen (D-017, D-022)', async () => {
    const no = await mine(null);
    expect(no.statusCode).toBe(401);
    expect(no.json().code).toBe('not_signed_in');
    const unconfirmed = await mine(neconfirmat.cookie);
    expect(unconfirmed.statusCode).toBe(403);
    expect(unconfirmed.json().code).toBe('not_confirmed');
    for (const who of [operator, admin]) {
      const res = await mine(who.cookie);
      expect(res.statusCode).toBe(403);
      expect(res.json().code).toBe('not_citizen');
    }
  });
});
