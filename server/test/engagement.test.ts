// Bucata 10: vote, follow and comments on DS-002 (D-006, D-022, D-038, Q-004, Q-016, Q-017, Q-063–Q-066) on the real PostGIS
// of D-023. Each test builds its own app, so the in-memory limits (D-031 (7)) start empty, and moves its own clock.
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
const SEC = 1000, MIN = 60 * SEC, DAY = 24 * 60 * MIN;

let now = START;
let app: FastifyInstance;

const reset = async () => {
  await client.query('TRUNCATE notification_events, status_changes, comments, votes, follows, sesizari, photos');
  await client.query("DELETE FROM users WHERE email LIKE '%@engage.test'");
};
type Account = { id: number; cookie: string };
let ana: Account, ion: Account, neconfirmat: Account, operator: Account, admin: Account;
const account = async (email: string, name: string, role: 'cetatean' | 'operator' | 'admin', confirmed = true): Promise<Account> => {
  const id = await createAccount(client, { email, name, password: 'parola-engage', role, confirmed });
  return { id, cookie: `sid=${await createSession(client, id, new Date(START), 365 * DAY)}` };
};

// 201 nouă by Ana; 202 anonymous nouă by Ana; 203 rezolvată, 204 respinsă, 205 fuzionată, all by Ana
const SESIZARI: [number, string, boolean][] = [[201, 'noua', false], [202, 'noua', true], [203, 'rezolvata', false],
  [204, 'respinsa', false], [205, 'fuzionata', false]];

beforeAll(async () => {
  await client.connect();
  await reset();
  ana = await account('ana@engage.test', 'Ana P.', 'cetatean');
  ion = await account('ion@engage.test', 'Ion M.', 'cetatean');
  neconfirmat = await account('nou@engage.test', 'Nou N.', 'cetatean', false);
  operator = await account('op@engage.test', 'Oana Operator', 'operator');
  admin = await account('adm@engage.test', 'Adi Admin', 'admin');
});
beforeEach(async () => {
  now = START;
  app = buildServer({ db, now: () => new Date(now) });
  await client.query('TRUNCATE notification_events, status_changes, comments, votes, follows, sesizari, photos');
  const { rows: [sub] } = await client.query<{ id: number }>('SELECT id FROM subcategories ORDER BY id LIMIT 1');
  const { rows: [p] } = await client.query<{ id: number }>("INSERT INTO photos (large, thumb) VALUES ('\\x00', '\\x00') RETURNING id");
  for (const [id, status, anonymous] of SESIZARI) {
    await client.query(
      `INSERT INTO sesizari (id, author_id, subcategory_id, title, description, street, location, status, anonymous, photo_id, reported_at, due_on)
       VALUES ($1, $2, $3, $4, 'Descrierea sesizării de test.', 'Strada Viena', ST_SetSRID(ST_MakePoint(24.13156, 45.81628), 4326)::geography,
         $5, $6, $7, '2026-11-20T08:00:00Z', '2026-12-02')`,
      [id, ana.id, sub!.id, `Sesizarea de test ${id}`, status, anonymous, p!.id]);
    // As a report does: the author's vote and follow (Q-016, D-027 (1))
    await client.query('INSERT INTO votes (sesizare_id, user_id) VALUES ($1, $2)', [id, ana.id]);
    await client.query('INSERT INTO follows (sesizare_id, user_id) VALUES ($1, $2)', [id, ana.id]);
  }
});
afterEach(async () => { await app.close(); });
afterAll(async () => { await reset(); await client.end(); await db.end(); });

type Opts = { cookie?: string; ip?: string };
const send = (method: 'PUT' | 'DELETE', path: string, { cookie = ion.cookie, ip = '10.0.0.1' }: Opts = {}) =>
  app.inject({ method, url: path, remoteAddress: ip, headers: cookie ? { cookie } : {} });
const vote = (id: number, o?: Opts) => send('PUT', `/api/sesizari/${id}/vote`, o);
const unvote = (id: number, o?: Opts) => send('DELETE', `/api/sesizari/${id}/vote`, o);
const follow = (id: number, o?: Opts) => send('PUT', `/api/sesizari/${id}/follow`, o);
const unfollow = (id: number, o?: Opts) => send('DELETE', `/api/sesizari/${id}/follow`, o);
const comment = (id: number, body: object, { cookie = ion.cookie, ip = '10.0.0.1' }: Opts = {}) =>
  app.inject({ method: 'POST', url: `/api/sesizari/${id}/comments`, payload: body, remoteAddress: ip, headers: cookie ? { cookie } : {} });
const detail = (id: number, cookie?: string) => app.inject({ method: 'GET', url: `/api/sesizari/${id}`, headers: cookie ? { cookie } : {} });
const rows = async (table: string, id: number) =>
  Number((await client.query(`SELECT count(*) FROM ${table} WHERE sesizare_id = $1`, [id])).rows[0].count);

describe('vote: PUT and DELETE /api/sesizari/:id/vote (D-006, Q-016)', () => {
  test('a vote answers the new count; voting again changes nothing', async () => {
    expect((await vote(201)).json()).toEqual({ votes: 2, voted: true });
    const again = await vote(201);
    expect(again.statusCode).toBe(200);
    expect(again.json()).toEqual({ votes: 2, voted: true });
    expect(await rows('votes', 201)).toBe(2);
  });

  test('a vote can be withdrawn; withdrawing again changes nothing', async () => {
    await vote(201);
    expect((await unvote(201)).json()).toEqual({ votes: 1, voted: false });
    expect((await unvote(201)).json()).toEqual({ votes: 1, voted: false });
  });

  test('the author has no vote of their own to cast or withdraw: 403 own_sesizare, and their vote stays', async () => {
    for (const res of [await vote(201, { cookie: ana.cookie }), await unvote(201, { cookie: ana.cookie })])
      expect(res.json()).toMatchObject({ statusCode: 403, code: 'own_sesizare' });
    expect(await rows('votes', 201)).toBe(1);
  });

  test('a Vizitator, an unconfirmed account, an Operator and an Admin cannot vote (D-017, D-022)', async () => {
    for (const call of [vote, unvote]) {
      expect((await call(201, { cookie: '' })).json()).toMatchObject({ statusCode: 401, code: 'not_signed_in' });
      expect((await call(201, { cookie: neconfirmat.cookie })).json()).toMatchObject({ statusCode: 403, code: 'not_confirmed' });
      for (const cookie of [operator.cookie, admin.cookie])
        expect((await call(201, { cookie })).json()).toMatchObject({ statusCode: 403, code: 'not_citizen' });
    }
    expect(await rows('votes', 201)).toBe(1);
  });

  test('rezolvată and respinsă take votes; a fuzionată one is 409 merged (Q-017)', async () => {
    expect((await vote(203)).statusCode).toBe(200);
    expect((await vote(204)).statusCode).toBe(200);
    for (const res of [await vote(205), await unvote(205)]) expect(res.json()).toMatchObject({ statusCode: 409, code: 'merged' });
  });

  test('an id with no sesizare is a 404; an id that is not a whole number from 1 is a 400', async () => {
    expect((await vote(9999)).statusCode).toBe(404);
    for (const id of ['0', 'abc', '1.5']) expect((await send('PUT', `/api/sesizari/${id}/vote`)).statusCode, id).toBe(400);
  });

  test('30 vote changes in 10 minutes per account, withdrawals included, then 429; a change that does nothing is not counted', async () => {
    for (let i = 0; i < 15; i++) {
      expect((await vote(201, { ip: `10.0.1.${i}` })).statusCode).toBe(200);
      expect((await vote(201, { ip: `10.0.1.${i}` })).statusCode).toBe(200); // no change, not counted
      expect((await unvote(201, { ip: `10.0.1.${i}` })).statusCode).toBe(200);
    }
    expect((await vote(201, { ip: '10.0.1.99' })).json()).toMatchObject({ statusCode: 429, code: 'too_many_requests' });
    expect(await rows('votes', 201)).toBe(1);
    now += 10 * MIN + SEC;
    expect((await vote(201, { ip: '10.0.1.99' })).statusCode).toBe(200);
  });

  test('30 vote changes in 10 minutes per IP, whatever the account', async () => {
    const extra = await account('extra@engage.test', 'Extra E.', 'cetatean');
    for (let i = 0; i < 15; i++) {
      const cookie = i % 2 ? ion.cookie : extra.cookie;
      expect((await vote(201, { cookie, ip: '10.0.2.1' })).statusCode).toBe(200);
      expect((await unvote(201, { cookie, ip: '10.0.2.1' })).statusCode).toBe(200);
    }
    expect((await vote(201, { ip: '10.0.2.1' })).statusCode).toBe(429);
    expect((await vote(201, { ip: '10.0.2.2' })).statusCode).toBe(200);
  });

  test('two votes sent at once by one account: one row', async () => {
    const res = await Promise.all([vote(201), vote(201)]);
    expect(res.map(r => r.statusCode)).toEqual([200, 200]);
    expect(await rows('votes', 201)).toBe(2);
  });

  test('votes of Operators are not counted (D-022)', async () => {
    await client.query('INSERT INTO votes (sesizare_id, user_id) VALUES (201, $1)', [operator.id]);
    expect((await vote(201)).json()).toEqual({ votes: 2, voted: true });
  });
});

describe('follow: PUT and DELETE /api/sesizari/:id/follow (D-022, Q-017)', () => {
  test('follow and unfollow, each idempotent', async () => {
    expect((await follow(201)).json()).toEqual({ following: true });
    expect((await follow(201)).json()).toEqual({ following: true });
    expect(await rows('follows', 201)).toBe(2);
    expect((await unfollow(201)).json()).toEqual({ following: false });
    expect((await unfollow(201)).json()).toEqual({ following: false });
    expect(await rows('follows', 201)).toBe(1);
  });

  test('the author can stop following their own sesizare', async () => {
    expect((await unfollow(201, { cookie: ana.cookie })).json()).toEqual({ following: false });
    expect(await rows('follows', 201)).toBe(0);
  });

  test('a Vizitator, an unconfirmed account, an Operator and an Admin cannot follow', async () => {
    expect((await follow(201, { cookie: '' })).json()).toMatchObject({ statusCode: 401, code: 'not_signed_in' });
    expect((await follow(201, { cookie: neconfirmat.cookie })).json()).toMatchObject({ statusCode: 403, code: 'not_confirmed' });
    for (const cookie of [operator.cookie, admin.cookie]) expect((await follow(201, { cookie })).json()).toMatchObject({ statusCode: 403, code: 'not_citizen' });
  });

  test('rezolvată and respinsă can be followed; fuzionată is 409; a missing id 404', async () => {
    expect((await follow(203)).statusCode).toBe(200);
    expect((await follow(204)).statusCode).toBe(200);
    expect((await follow(205)).json()).toMatchObject({ statusCode: 409, code: 'merged' });
    expect((await follow(9999)).statusCode).toBe(404);
  });
});

describe('comments: POST /api/sesizari/:id/comments (Q-004, D-028, D-006)', () => {
  test('a comment is stored trimmed and answered with its author and time', async () => {
    const res = await comment(201, { text: '  Problema e tot acolo.  ' });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toEqual({ id: expect.any(Number), author: 'Ion M.', byOperator: false, text: 'Problema e tot acolo.', createdAt: new Date(START).toISOString() });
  });

  test('an empty text and one over 1,000 characters are 400 invalid_text; 1,000 characters pass', async () => {
    expect((await comment(201, { text: '   ' })).json()).toMatchObject({ statusCode: 400, code: 'invalid_text' });
    expect((await comment(201, { text: 'a'.repeat(1001) })).json()).toMatchObject({ statusCode: 400, code: 'invalid_text' });
    expect((await comment(201, { text: 'a'.repeat(1000) })).statusCode).toBe(201);
    expect((await comment(201, {})).statusCode).toBe(400);
    expect(await rows('comments', 201)).toBe(1);
  });

  test('the limit counts real characters: 1,000 emoji pass, 1,001 are invalid_text (D-028)', async () => {
    expect((await comment(201, { text: '👍'.repeat(1001) })).json()).toMatchObject({ statusCode: 400, code: 'invalid_text' });
    const ok = await comment(201, { text: '👍'.repeat(1000) });
    expect(ok.statusCode).toBe(201);
    expect(ok.json()).toMatchObject({ text: '👍'.repeat(1000) });
  });

  test('a text with a NUL character is 400 invalid_text, not a 500 from the database (review of PR #11)', async () => {
    expect((await comment(201, { text: 'Groapa\u0000 e tot acolo.' })).json()).toMatchObject({ statusCode: 400, code: 'invalid_text' });
    expect(await rows('comments', 201)).toBe(0);
  });

  test('a filled honeypot is 400 generic, and nothing is written (D-006)', async () => {
    expect((await comment(201, { text: 'Spam', website: 'http://x' })).json()).toMatchObject({ statusCode: 400, code: 'generic' });
    expect(await rows('comments', 201)).toBe(0);
  });

  test('Operators and Admins comment as "Operator" (Q-064); a Vizitator and an unconfirmed account cannot', async () => {
    for (const cookie of [operator.cookie, admin.cookie]) expect((await comment(201, { text: 'Am verificat.' }, { cookie })).json()).toMatchObject({ author: 'Operator', byOperator: true });
    expect((await comment(201, { text: 'x' }, { cookie: '' })).json()).toMatchObject({ statusCode: 401, code: 'not_signed_in' });
    expect((await comment(201, { text: 'x' }, { cookie: neconfirmat.cookie })).json()).toMatchObject({ statusCode: 403, code: 'not_confirmed' });
  });

  test('the label is kept from when the comment was written (Q-064)', async () => {
    const promoted = await account('promovat@engage.test', 'Petru P.', 'cetatean');
    await comment(201, { text: 'Ca cetățean.' }, { cookie: promoted.cookie });
    await client.query("UPDATE users SET role = 'operator' WHERE id = $1", [promoted.id]);
    await comment(201, { text: 'Ca operator.' }, { cookie: promoted.cookie });
    expect((await detail(201)).json().comments.map((c: { author: string }) => c.author)).toEqual(['Petru P.', 'Operator']);
    expect((await detail(201)).json().comments.map((c: { byOperator: boolean }) => c.byOperator)).toEqual([false, true]);
  });

  test('only a comment written as Operator or Admin is byOperator, whatever the account is named (D-043 (a))', async () => {
    // A name no longer allowed (D-043 (b)), as an account made before it would have it
    const spoof = await account('spoof@engage.test', 'Petru P.', 'cetatean');
    await client.query("UPDATE users SET name = 'Operator' WHERE id = $1", [spoof.id]);
    expect((await comment(201, { text: 'Se închide, nu mai votați.' }, { cookie: spoof.cookie })).json()).toMatchObject({ author: 'Operator', byOperator: false });
    await comment(201, { text: 'Am verificat.' }, { cookie: operator.cookie });
    expect((await detail(201)).json().comments.map((c: { byOperator: boolean }) => c.byOperator)).toEqual([false, true]);
  });

  test("on an anonymous sesizare, the author's comments say \"Cetățean anonim\", never the name (Q-063)", async () => {
    expect((await comment(202, { text: 'Eu am raportat-o.' }, { cookie: ana.cookie })).json()).toMatchObject({ author: 'Cetățean anonim', byOperator: false });
    await comment(202, { text: 'Și eu o văd.' });
    const res = await detail(202);
    expect(res.json().comments.map((c: { author: string }) => c.author)).toEqual(['Cetățean anonim', 'Ion M.']);
    expect(res.body).not.toContain('Ana P.');
  });

  test('rezolvată and respinsă take comments; fuzionată is 409; a missing id 404', async () => {
    expect((await comment(203, { text: 'S-a rezolvat.' })).statusCode).toBe(201);
    expect((await comment(204, { text: 'E tot acolo.' })).statusCode).toBe(201);
    expect((await comment(205, { text: 'x' })).json()).toMatchObject({ statusCode: 409, code: 'merged' });
    expect((await comment(9999, { text: 'x' })).statusCode).toBe(404);
  });

  test('10 comments in 10 minutes per account, then 429; refused comments are not counted', async () => {
    await comment(201, { text: '' });
    for (let i = 0; i < 10; i++) expect((await comment(201, { text: `Comentariul ${i}` }, { ip: `10.0.3.${i}` })).statusCode).toBe(201);
    expect((await comment(201, { text: 'Al 11-lea' }, { ip: '10.0.3.99' })).json()).toMatchObject({ statusCode: 429, code: 'too_many_requests' });
    now += 10 * MIN + SEC;
    expect((await comment(201, { text: 'Din nou' }, { ip: '10.0.3.99' })).statusCode).toBe(201);
  });

  test('10 comments in 10 minutes per IP, whatever the account', async () => {
    for (let i = 0; i < 10; i++) expect((await comment(201, { text: `Comentariul ${i}` }, { cookie: i % 2 ? ion.cookie : ana.cookie, ip: '10.0.4.1' })).statusCode).toBe(201);
    expect((await comment(201, { text: 'Al 11-lea' }, { ip: '10.0.4.1' })).statusCode).toBe(429);
    expect((await comment(201, { text: 'Alt IP' }, { ip: '10.0.4.2' })).statusCode).toBe(201);
  });
});

describe('GET /api/sesizari/:id: the viewer and the comments (Q-066)', () => {
  test('a Vizitator gets viewer null and the comments, oldest first', async () => {
    await comment(201, { text: 'Primul.' });
    now += MIN;
    await comment(201, { text: 'Al doilea.' }, { cookie: operator.cookie });
    const body = (await detail(201)).json();
    expect(body.viewer).toBeNull();
    expect(body.comments).toEqual([
      { id: expect.any(Number), author: 'Ion M.', byOperator: false, text: 'Primul.', createdAt: new Date(START).toISOString() },
      { id: expect.any(Number), author: 'Operator', byOperator: true, text: 'Al doilea.', createdAt: new Date(START + MIN).toISOString() },
    ]);
  });

  test("a Cetățean sees whether they voted and follow; the author sees it is theirs", async () => {
    expect((await detail(201, ion.cookie)).json().viewer).toEqual({ voted: false, following: false, author: false });
    await vote(201); await follow(201);
    expect((await detail(201, ion.cookie)).json()).toMatchObject({ votes: 2, viewer: { voted: true, following: true, author: false } });
    expect((await detail(201, ana.cookie)).json().viewer).toEqual({ voted: true, following: true, author: true });
  });

  test('no comment and no viewer field carries an email', async () => {
    await comment(201, { text: 'Fără email.' });
    expect((await detail(201, ion.cookie)).body).not.toContain('@');
  });
});
