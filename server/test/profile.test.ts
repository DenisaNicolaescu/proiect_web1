// Bucata 14: the profile of DS-010 under /api/auth: the name, the switch for notification emails (D-019, D-022), the
// password change (D-016, D-029, Q-035) and the unsubscribe page's own endpoints, on the real PostGIS of D-023.
import pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createAccount } from '../src/accounts/accounts.js';
import type { Mail } from '../src/accounts/mail.js';
import { buildServer } from '../src/app.js';

const url = process.env.TEST_DATABASE_URL ?? '';
const client = new pg.Client({ connectionString: url });
const db = new pg.Pool({ connectionString: url });
const START = new Date('2026-11-25T10:00:00Z').getTime();
const MIN = 60_000;

let now = START;
let app: FastifyInstance;
const keep: Mail = async () => {};
const clean = () => client.query("DELETE FROM users WHERE email LIKE '%@profile.test'");
beforeAll(async () => { await client.connect(); await clean(); });
beforeEach(async () => { now = START; app = buildServer({ db, now: () => new Date(now), mail: keep, appUrl: 'http://app.test' }); await clean(); });
afterEach(async () => { await app.close(); });
afterAll(async () => { await clean(); await client.end(); await db.end(); });

const call = (method: 'GET' | 'POST', path: string, cookie?: string, payload: object = {}, ip = '10.0.0.1') =>
  app.inject({ method, url: `/api/auth${path}`, payload: method === 'POST' ? payload : undefined, headers: cookie ? { cookie } : {}, remoteAddress: ip });
const login = async (email: string, password: string, ip = '10.0.0.1') => {
  const res = await call('POST', '/login', undefined, { email, password }, ip);
  expect(res.statusCode).toBe(200);
  return /(sid=[^;]*)/.exec(String(res.headers['set-cookie']))![1]!;
};
const account = async (over: Partial<Parameters<typeof createAccount>[1]> = {}) => {
  const a = { email: 'ana@profile.test', name: 'Ana P.', password: 'parola-ana-1', role: 'cetatean' as const, confirmed: true, ...over };
  await createAccount(client, a);
  return { ...a, cookie: await login(a.email, a.password) };
};
const notifyOf = async (email: string) => (await client.query('SELECT notify FROM users WHERE email = $1', [email])).rows[0].notify as boolean;

describe('GET /api/auth/profile and POST /api/auth/notify (the switch of DS-010)', () => {
  test('a Cetățean reads the switch (on by default) and turns the emails off and on, saved at once', async () => {
    const a = await account();
    expect((await call('GET', '/profile', a.cookie)).json()).toEqual({ notify: true });
    const off = await call('POST', '/notify', a.cookie, { notify: false });
    expect(off.statusCode).toBe(200);
    expect(off.json()).toEqual({ notify: false });
    expect(await notifyOf(a.email)).toBe(false);
    expect((await call('GET', '/profile', a.cookie)).json()).toEqual({ notify: false });
    expect((await call('POST', '/notify', a.cookie, { notify: true })).json()).toEqual({ notify: true });
    expect(await notifyOf(a.email)).toBe(true);
  });

  test('a vizitator gets 401; an unconfirmed account 403 not_confirmed; an Operator 403 not_citizen (D-017, D-022)', async () => {
    expect((await call('POST', '/notify', undefined, { notify: false })).statusCode).toBe(401);
    expect((await call('GET', '/profile')).statusCode).toBe(401);
    const un = await account({ email: 'neconf@profile.test', confirmed: false });
    const r = await call('POST', '/notify', un.cookie, { notify: false });
    expect(r.statusCode).toBe(403);
    expect(r.json().code).toBe('not_confirmed');
    const op = await account({ email: 'op@profile.test', role: 'operator' });
    const o = await call('POST', '/notify', op.cookie, { notify: false });
    expect(o.statusCode).toBe(403);
    expect(o.json().code).toBe('not_citizen');
    expect(await notifyOf(op.email)).toBe(true);
  });

  test('a body that is not a boolean is refused', async () => {
    const a = await account();
    expect((await call('POST', '/notify', a.cookie, { notify: 'nu' })).statusCode).toBe(400);
  });
});

describe('POST /api/auth/profile: the name (D-028, D-043)', () => {
  test('saves the trimmed name and answers with the account', async () => {
    const a = await account();
    const res = await call('POST', '/profile', a.cookie, { name: '  Ana Popescu  ' });
    expect(res.statusCode).toBe(200);
    expect(res.json().user).toMatchObject({ name: 'Ana Popescu', email: a.email });
    expect((await call('GET', '/me', a.cookie)).json().user.name).toBe('Ana Popescu');
  });

  test('refuses an empty name, one outside 2–50 characters and a reserved one, with code name', async () => {
    const a = await account();
    for (const name of ['   ', 'A', 'x'.repeat(51), 'Operator', 'Cetățean anonim']) {
      const res = await call('POST', '/profile', a.cookie, { name });
      expect(res.statusCode, name).toBe(400);
      expect(res.json().code).toBe('name');
    }
    expect((await call('GET', '/me', a.cookie)).json().user.name).toBe('Ana P.');
  });

  test('a vizitator gets 401', async () => {
    expect((await call('POST', '/profile', undefined, { name: 'Ana P.' })).statusCode).toBe(401);
  });
});

describe('POST /api/auth/password: change the password (D-016, D-029, Q-035)', () => {
  test('a right current password changes it, ends the other sessions and keeps this one (D-029)', async () => {
    const a = await account();
    const other = await login(a.email, a.password, '10.0.0.2');
    const res = await call('POST', '/password', a.cookie, { current: a.password, password: 'parola-noua-1' });
    expect(res.statusCode).toBe(204);
    expect((await call('GET', '/me', a.cookie)).json().user).not.toBeNull();
    expect((await call('GET', '/me', other)).json().user).toBeNull();
    expect((await call('POST', '/login', undefined, { email: a.email, password: a.password })).statusCode).toBe(401);
    expect((await call('POST', '/login', undefined, { email: a.email, password: 'parola-noua-1' })).statusCode).toBe(200);
  });

  test('a wrong current password is 401 wrong_credentials and changes nothing', async () => {
    const a = await account();
    const res = await call('POST', '/password', a.cookie, { current: 'gresita-1234', password: 'parola-noua-1' });
    expect(res.statusCode).toBe(401);
    expect(res.json().code).toBe('wrong_credentials');
    expect((await call('POST', '/login', undefined, { email: a.email, password: a.password })).statusCode).toBe(200);
  });

  test('5 wrong current passwords in 10 minutes stop the change and the sign-in for 10 minutes (Q-035)', async () => {
    const a = await account();
    for (let i = 0; i < 5; i++) {
      expect((await call('POST', '/password', a.cookie, { current: 'gresita-1234', password: 'parola-noua-1' })).statusCode).toBe(401);
    }
    const blocked = await call('POST', '/password', a.cookie, { current: a.password, password: 'parola-noua-1' });
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json().code).toBe('too_many_attempts');
    expect((await call('POST', '/login', undefined, { email: a.email, password: a.password }, '10.9.9.9')).statusCode).toBe(429);
    now += 11 * MIN;
    expect((await call('POST', '/password', a.cookie, { current: a.password, password: 'parola-noua-1' })).statusCode).toBe(204);
  });

  test('a weak or very common new password is 400, with the code of DS-007, and the old one stays', async () => {
    const a = await account();
    const short = await call('POST', '/password', a.cookie, { current: a.password, password: 'sibiu1' });
    expect(short.statusCode).toBe(400);
    expect(short.json().code).toBe('password_short');
    const common = await call('POST', '/password', a.cookie, { current: a.password, password: '12345678' });
    expect(common.json().code).toBe('password_common');
    expect((await call('POST', '/login', undefined, { email: a.email, password: a.password })).statusCode).toBe(200);
  });

  test('a vizitator gets 401', async () => {
    expect((await call('POST', '/password', undefined, { current: 'x', password: 'parola-noua-1' })).statusCode).toBe(401);
  });
});

describe('the unsubscribe page of DS-010 (D-019, Q-033), without signing in', () => {
  // the job gives a person a token when it first mails them (job.ts); here one is set directly
  const token = async (email: string) => (await client.query("UPDATE users SET unsubscribe_token = 'tok-profile-test' WHERE email = $1 RETURNING unsubscribe_token AS t", [email])).rows[0].t as string;
  test('the token of one person switches the emails off and on, with no session', async () => {
    const a = await account();
    const t = await token(a.email);
    expect((await app.inject({ method: 'GET', url: `/api/unsubscribe/${t}` })).json()).toEqual({ notify: true });
    expect((await app.inject({ method: 'POST', url: '/api/unsubscribe', payload: { token: t, notify: false } })).json()).toEqual({ notify: false });
    expect(await notifyOf(a.email)).toBe(false);
    // the profile shows the same switch
    expect((await call('GET', '/profile', a.cookie)).json()).toEqual({ notify: false });
    expect((await app.inject({ method: 'POST', url: '/api/unsubscribe', payload: { token: t, notify: true } })).json()).toEqual({ notify: true });
    expect((await app.inject({ method: 'GET', url: '/api/unsubscribe/nu-exista' })).statusCode).toBe(404);
  });
});
