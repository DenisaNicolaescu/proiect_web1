// Bucata 8: the account endpoints under /api/auth (D-038 note) on the real PostGIS of D-023: registration, sign-in,
// sessions (D-031 (6), D-041 (2)), email confirmation (D-017), reset (D-016, D-029) and the limits (D-016, D-041).
// Each test builds its own app, so the in-memory limits (D-031 (7)) start empty, and moves its own clock.
import pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createAccount } from '../src/accounts/accounts.js';
import type { Mail, MailMessage } from '../src/accounts/mail.js';
import * as password from '../src/accounts/password.js';
import * as q from '../src/accounts/queries.js';
import { buildServer } from '../src/app.js';

// The real scrypt, watched: POST /api/auth/reset hashes only for a live link (D-041 (7))
vi.mock('../src/accounts/password.js', async (importOriginal) => {
  const real = await importOriginal<typeof import('../src/accounts/password.js')>();
  return { ...real, hashPassword: vi.fn(real.hashPassword) };
});

const url = process.env.TEST_DATABASE_URL ?? '';
const client = new pg.Client({ connectionString: url });
const db = new pg.Pool({ connectionString: url });
const START = new Date('2026-11-25T10:00:00Z').getTime();
const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, DAY = 24 * HOUR;

let now = START;
let mails: MailMessage[] = [];
let app: FastifyInstance;
const keep: Mail = async (m) => { mails.push(m); };
const build = (appUrl = 'http://app.test', mail = keep) =>
  buildServer({ db, now: () => new Date(now), mail, appUrl });
/** The app again, with another way of sending the emails. */
const rebuild = async (mail: Mail) => { await app.close(); app = build(undefined, mail); };

const clean = () => client.query("DELETE FROM users WHERE email LIKE '%@auth.test'"); // sessions and tokens go with them (CASCADE)
beforeAll(async () => { await client.connect(); await clean(); });
beforeEach(async () => { now = START; mails = []; app = build(); await clean(); });
afterEach(async () => { await app.close(); });
afterAll(async () => { await clean(); await client.end(); await db.end(); });

type Opts = { cookie?: string; ip?: string };
const post = (path: string, payload: object = {}, { cookie, ip = '10.0.0.1' }: Opts = {}) =>
  app.inject({ method: 'POST', url: `/api/auth${path}`, payload, headers: cookie ? { cookie } : {}, remoteAddress: ip });
const me = async (cookie?: string) => {
  const res = await app.inject({ method: 'GET', url: '/api/auth/me', headers: cookie ? { cookie } : {} });
  expect(res.statusCode).toBe(200);
  return res.json().user as null | { id: number; name: string; email: string; role: string; confirmed: boolean };
};
/** The "sid=…" part of the Set-Cookie header, to send back as Cookie. */
const sid = (res: { headers: Record<string, unknown> }) => {
  const m = /(?:^|\s)(sid=[^;]*)/.exec(String(res.headers['set-cookie'] ?? ''));
  expect(m).not.toBeNull();
  return m![1]!;
};
const tokenIn = (m: MailMessage) => /(?:confirmare|token)=([A-Za-z0-9_-]+)/.exec(m.text)![1]!;

const ANA = { name: 'Ana Popescu', email: 'ana@auth.test', password: 'parola-ana-1' };
const register = (over: Partial<typeof ANA & { website: string }> = {}, opts?: Opts) => post('/register', { ...ANA, ...over }, opts);
const confirmed = (email = 'ion@auth.test', password = 'parola-ion-1') =>
  createAccount(client, { email, name: 'Ion I.', password, role: 'cetatean', confirmed: true });

describe('POST /api/auth/register (DS-007)', () => {
  test('creates an unconfirmed Cetățean account, signs it in and sends the confirmation link (D-017)', async () => {
    const res = await register({ email: ' Ana@Auth.TEST ' });
    expect(res.statusCode).toBe(201);
    expect(res.json().user).toMatchObject({ name: 'Ana Popescu', email: 'ana@auth.test', role: 'cetatean', confirmed: false });
    expect(await me(sid(res))).toMatchObject({ email: 'ana@auth.test', confirmed: false });
    expect(mails).toHaveLength(1);
    expect(mails[0]!.to).toBe('ana@auth.test');
    expect(mails[0]!.text).toMatch(/http:\/\/app\.test\/auth\/login\?confirmare=[A-Za-z0-9_-]{40,}/);
  });

  test('the cookie is httpOnly, SameSite=Lax, for the whole site, for 30 days (D-031 (6), D-041 (2)); Secure only over https', async () => {
    const cookie = String((await register()).headers['set-cookie']);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).toMatch(/Path=\//);
    expect(cookie).toMatch(/Max-Age=2592000/);
    expect(cookie).not.toMatch(/Secure/);
    await app.close();
    app = build('https://sesizari.example');
    expect(String((await register({ email: 'bob@auth.test' })).headers['set-cookie'])).toMatch(/Secure/);
  });

  test('the cookie is Secure in production even over an http APP_URL', async () => {
    const before = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      await app.close();
      app = build('http://app.test');
      expect(String((await register()).headers['set-cookie'])).toMatch(/Secure/);
    } finally { process.env.NODE_ENV = before; }
  });

  test('the session and the link are stored only as hashes (D-041 (2))', async () => {
    const res = await register();
    const token = sid(res).slice('sid='.length);
    const { rows: sessions } = await client.query('SELECT s.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE u.email = $1', [ANA.email]);
    expect(sessions).toHaveLength(1);
    expect(JSON.stringify(sessions)).not.toContain(token);
    const { rows: tokens } = await client.query('SELECT t.* FROM account_tokens t JOIN users u ON u.id = t.user_id WHERE u.email = $1', [ANA.email]);
    expect(JSON.stringify(tokens)).not.toContain(tokenIn(mails[0]!));
  });

  test('one address, one account, whatever its case (D-017, D-035): 409, no second email', async () => {
    await register();
    const res = await register({ email: 'ANA@auth.test', name: 'Alta Ana' });
    expect(res.statusCode).toBe(409);
    expect(res.json().code).toBe('email_used');
    expect(mails).toHaveLength(1);
  });

  test('a filled honeypot gets a 400 with the generic error: no account, no email (D-041 (3))', async () => {
    const res = await register({ website: 'http://spam.example' });
    expect(res.statusCode).toBe(400);
    expect(res.json().code).toBe('generic');
    expect(res.headers['set-cookie']).toBeUndefined();
    expect((await client.query('SELECT 1 FROM users WHERE email = $1', [ANA.email])).rowCount).toBe(0);
    expect(mails).toHaveLength(0);
  });

  test('the name has 2–50 characters after trimming (D-028)', async () => {
    expect((await register({ name: ' A ' })).json().code).toBe('name');
    expect((await register({ name: 'A'.repeat(51) })).json().code).toBe('name');
    expect((await register({ name: '   ' })).statusCode).toBe(400);
    expect((await register({ name: 'Al', email: 'al@auth.test' })).statusCode).toBe(201);
    expect((await register({ name: 'ă'.repeat(50), email: 'lung@auth.test' })).statusCode).toBe(201);
  });

  test('the name counts real characters, not UTF-16 units: 50 emoji pass, 51 do not (D-028)', async () => {
    expect((await register({ name: '😀'.repeat(51), email: 'emoji51@auth.test' })).json().code).toBe('name');
    expect((await register({ name: '😀'.repeat(50), email: 'emoji50@auth.test' })).statusCode).toBe(201);
  });

  test('"Operator" and "Cetățean anonim" are reserved, whatever the case, diacritics and spaces (D-043 (b))', async () => {
    for (const [i, name] of ['Operator', ' operator ', 'OPERATOR', 'Oper ator', 'Cetățean anonim', 'cetatean anonim', 'CETĂȚEAN  ANONIM', 'Cetăţean anonim', 'cetățeananonim'].entries()) {
      const res = await register({ name, email: `rezervat${i}@auth.test` }, { ip: `10.9.0.${i}` });
      expect(res.statusCode, name).toBe(400);
      expect(res.json()).toMatchObject({ code: 'name', message: 'Numele acesta e rezervat. Alege alt nume.' });
    }
    expect((await client.query("SELECT 1 FROM users WHERE email LIKE 'rezervat%'")).rowCount).toBe(0);
    for (const [i, name] of ['Operatorul Ion', 'Ana Cetățean'].entries()) expect((await register({ name, email: `liber${i}@auth.test` }, { ip: `10.9.1.${i}` })).statusCode).toBe(201);
  });

  test('a short or very common password is refused, with the rule it broke (D-016, D-041 (1))', async () => {
    const short = await register({ password: '1234567' });
    expect(short.statusCode).toBe(400);
    expect(short.json().code).toBe('password_short');
    expect((await register({ password: 'Password' })).json().code).toBe('password_common');
    expect(mails).toHaveLength(0);
  });

  test('an email address that is not one gets a 400', async () => {
    expect((await register({ email: 'ana.auth.test' })).statusCode).toBe(400);
  });

  test('at most 5 in one hour from one IP; the 6th gets a 429 and sends nothing; another IP is not affected (D-041 (4))', async () => {
    for (let i = 0; i < 5; i++) expect((await register({ email: `u${i}@auth.test` })).statusCode).toBe(201);
    const sixth = await register({ email: 'u5@auth.test' });
    expect(sixth.statusCode).toBe(429);
    expect(mails).toHaveLength(5);
    expect((await register({ email: 'u6@auth.test' }, { ip: '10.0.0.2' })).statusCode).toBe(201);
    now += HOUR + SEC;
    expect((await register({ email: 'u7@auth.test' })).statusCode).toBe(201);
  });
});

describe('POST /api/auth/login (DS-007)', () => {
  test('a login ends the session the request presented (rotation)', async () => {
    const first = sid(await register());
    const res = await post('/login', { email: ANA.email, password: ANA.password }, { cookie: first });
    expect(res.statusCode).toBe(200);
    expect(sid(res)).not.toBe(first);
    expect(await me(first)).toBeNull();
    expect(await me(sid(res))).toMatchObject({ email: ANA.email });
  });

  test('the right password signs in, whatever the case of the email; an unconfirmed account signs in too (D-017)', async () => {
    await confirmed();
    const res = await post('/login', { email: 'ION@auth.test', password: 'parola-ion-1' });
    expect(res.statusCode).toBe(200);
    expect(await me(sid(res))).toMatchObject({ name: 'Ion I.', confirmed: true });
    await register();
    expect((await post('/login', { email: ANA.email, password: ANA.password })).statusCode).toBe(200);
  });

  test('a wrong password and an unknown email get the same answer', async () => {
    await confirmed();
    const wrong = await post('/login', { email: 'ion@auth.test', password: 'parola-gresita' });
    const unknown = await post('/login', { email: 'nimeni@auth.test', password: 'parola-gresita' });
    expect(wrong.statusCode).toBe(401);
    expect(unknown.statusCode).toBe(401);
    expect(unknown.json()).toEqual(wrong.json());
    expect(wrong.headers['set-cookie']).toBeUndefined();
  });

  test('an unknown email takes about as long as a wrong password: scrypt runs on a dummy hash (D-041 (5))', async () => {
    await confirmed();
    const time = async (email: string) => {
      const ms: number[] = [];
      for (let i = 0; i < 4; i++) {
        const t = performance.now();
        await post('/login', { email, password: 'parola-gresita' }, { ip: `10.1.0.${i}` });
        ms.push(performance.now() - t);
        now += 11 * MIN; // no attempt limit in the way: a blocked sign-in answers at once
      }
      return ms.sort((a, b) => a - b)[1]!;
    };
    await time('ion@auth.test'); // warm-up
    const known = await time('ion@auth.test');
    const unknown = await time(`nimeni-${Math.random()}@auth.test`);
    expect(unknown).toBeGreaterThan(known * 0.4);
  });

  test('after 5 wrong attempts in 10 minutes for one email, sign-in waits 10 minutes, even with the right password (D-016)', async () => {
    await confirmed();
    for (let i = 0; i < 5; i++) {
      expect((await post('/login', { email: 'ion@auth.test', password: 'gresit-' + i }, { ip: `10.2.0.${i}` })).statusCode).toBe(401);
      now += MIN;
    }
    const blocked = await post('/login', { email: 'ion@auth.test', password: 'parola-ion-1' }, { ip: '10.2.1.1' });
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json().code).toBe('too_many_attempts');
    now += 8 * MIN; // 9 minutes after the 5th wrong attempt
    expect((await post('/login', { email: 'ion@auth.test', password: 'parola-ion-1' }, { ip: '10.2.1.1' })).statusCode).toBe(429);
    now += MIN + SEC;
    expect((await post('/login', { email: 'ion@auth.test', password: 'parola-ion-1' }, { ip: '10.2.1.1' })).statusCode).toBe(200);
  });

  test('5 wrong attempts spread over more than 10 minutes do not block', async () => {
    await confirmed();
    for (let i = 0; i < 5; i++) {
      await post('/login', { email: 'ion@auth.test', password: 'gresit' });
      now += 3 * MIN;
    }
    expect((await post('/login', { email: 'ion@auth.test', password: 'parola-ion-1' })).statusCode).toBe(200);
  });

  test('5 wrong attempts from one IP, on different emails, block that IP and not another (D-016, D-031 (7))', async () => {
    await confirmed();
    for (let i = 0; i < 5; i++) await post('/login', { email: `x${i}@auth.test`, password: 'gresit' }, { ip: '10.3.0.1' });
    expect((await post('/login', { email: 'ion@auth.test', password: 'parola-ion-1' }, { ip: '10.3.0.1' })).statusCode).toBe(429);
    expect((await post('/login', { email: 'ion@auth.test', password: 'parola-ion-1' }, { ip: '10.3.0.2' })).statusCode).toBe(200);
  });

  test('empty fields get a 400', async () => {
    expect((await post('/login', { email: '', password: '' })).statusCode).toBe(400);
  });
});

describe('sessions (D-031 (6), D-041 (2))', () => {
  test('no cookie, or an unknown one, is a vizitator', async () => {
    expect(await me()).toBeNull();
    expect(await me('sid=nu-exista')).toBeNull();
  });

  test('a session lasts 30 days from sign-in, not extended by use', async () => {
    const cookie = sid(await register());
    now += 29 * DAY;
    expect(await me(cookie)).not.toBeNull();
    now += DAY - SEC;
    expect(await me(cookie)).not.toBeNull();
    now += 2 * SEC;
    expect(await me(cookie)).toBeNull();
  });

  test('signing out ends this session only and clears the cookie (Q-036)', async () => {
    const one = sid(await register());
    const two = sid(await post('/login', { email: ANA.email, password: ANA.password }));
    const out = await post('/logout', {}, { cookie: one });
    expect(out.statusCode).toBe(204);
    expect(String(out.headers['set-cookie'])).toMatch(/sid=;.*Max-Age=0/);
    expect(await me(one)).toBeNull();
    expect(await me(two)).not.toBeNull();
  });

  test('a cross-site form post (text/plain) is refused (CSRF)', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/auth/login', payload: '{"email":"a@b.c","password":"x"}', headers: { 'content-type': 'text/plain' } });
    expect(res.statusCode).toBe(415);
  });
});

describe('email confirmation (D-017, D-016)', () => {
  test('the link confirms the account, without signing in; a second use is refused', async () => {
    const cookie = sid(await register());
    const token = tokenIn(mails[0]!);
    const res = await post('/confirm', { token });
    expect(res.statusCode).toBe(200);
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(await me(cookie)).toMatchObject({ confirmed: true });
    expect((await post('/confirm', { token })).statusCode).toBe(410);
  });

  test('the link is valid 24 hours', async () => {
    await register();
    const token = tokenIn(mails[0]!);
    now += DAY + SEC;
    expect((await post('/confirm', { token })).statusCode).toBe(410);
  });

  test('a link of 23 h 59 min still works', async () => {
    await register();
    now += DAY - MIN;
    expect((await post('/confirm', { token: tokenIn(mails[0]!) })).statusCode).toBe(200);
  });

  test('an unknown token is refused like an expired one', async () => {
    expect((await post('/confirm', { token: 'x'.repeat(43) })).statusCode).toBe(410);
  });

  test('the link confirms only the address it was sent to: an account whose address changed meanwhile stays unconfirmed (D-017)', async () => {
    const cookie = sid(await register());
    // The address changes between the email and the click, as when a change commits while the link is being used
    await client.query("UPDATE users SET email = 'alta@auth.test' WHERE email = $1", [ANA.email]);
    expect((await post('/confirm', { token: tokenIn(mails[0]!) })).statusCode).toBe(410);
    expect(await me(cookie)).toMatchObject({ email: 'alta@auth.test', confirmed: false });
  });

  test('confirming checks the address in the same statement, so a change that commits after the link is used confirms nothing (D-017)', async () => {
    const cookie = sid(await register());
    const { id } = (await me(cookie))!;
    await client.query("UPDATE users SET email = 'alta@auth.test' WHERE id = $1", [id]);
    expect((await q.confirmEmail(client, id, ANA.email, new Date(now))).rowCount).toBe(0);
    expect(await me(cookie)).toMatchObject({ confirmed: false });
  });

  test('resend: once every 60 seconds; a new link cancels the old one', async () => {
    const cookie = sid(await register());
    const old = tokenIn(mails[0]!);
    now += 30 * SEC;
    const early = await post('/confirm/resend', {}, { cookie });
    expect(early.statusCode).toBe(429);
    expect(mails).toHaveLength(1);
    now += 31 * SEC;
    expect((await post('/confirm/resend', {}, { cookie })).statusCode).toBe(204);
    expect(mails).toHaveLength(2);
    expect((await post('/confirm', { token: old })).statusCode).toBe(410);
    expect((await post('/confirm', { token: tokenIn(mails[1]!) })).statusCode).toBe(200);
  });

  test('resend needs a session, and an unconfirmed account', async () => {
    expect((await post('/confirm/resend')).statusCode).toBe(401);
    await confirmed();
    const cookie = sid(await post('/login', { email: 'ion@auth.test', password: 'parola-ion-1' }));
    expect((await post('/confirm/resend', {}, { cookie })).statusCode).toBe(403);
  });
});

describe('POST /api/auth/email: change the address of an unconfirmed account (D-017)', () => {
  test('the new address gets a new link, the old link stops working, the old address is free again', async () => {
    const cookie = sid(await register());
    const old = tokenIn(mails[0]!);
    now += MIN + SEC; // past the 60 seconds of the registration email (D-041 (6))
    const res = await post('/email', { email: 'Ana.Noua@auth.test' }, { cookie });
    expect(res.statusCode).toBe(200);
    expect(res.json().user).toMatchObject({ email: 'ana.noua@auth.test', confirmed: false });
    expect(mails[1]!.to).toBe('ana.noua@auth.test');
    expect((await post('/confirm', { token: old })).statusCode).toBe(410);
    expect((await post('/confirm', { token: tokenIn(mails[1]!) })).statusCode).toBe(200);
    expect((await register({ name: 'Alta Ana' }, { ip: '10.4.0.1' })).statusCode).toBe(201);
  });

  test('the change also cancels a reset link sent to the old address, in the same transaction', async () => {
    const cookie = sid(await register());
    await post('/reset/request', { email: ANA.email });
    const reset = tokenIn(mails[1]!);
    now += MIN + SEC;
    expect((await post('/email', { email: 'ana.noua@auth.test' }, { cookie })).statusCode).toBe(200);
    expect((await app.inject({ method: 'GET', url: `/api/auth/reset/${reset}` })).statusCode).toBe(410);
    expect((await post('/reset', { token: reset, password: 'parola-noua-1' })).statusCode).toBe(410);
    expect((await post('/login', { email: 'ana.noua@auth.test', password: ANA.password })).statusCode).toBe(200);
  });

  test('a change that is refused (60 seconds) leaves the reset link usable', async () => {
    const cookie = sid(await register());
    await post('/reset/request', { email: ANA.email });
    const reset = tokenIn(mails[1]!);
    expect((await post('/email', { email: 'ana.noua@auth.test' }, { cookie })).statusCode).toBe(429);
    expect((await post('/reset', { token: reset, password: 'parola-noua-1' })).statusCode).toBe(204);
  });

  test('an address that has an account gets a 409; a confirmed account cannot change its address (D-018); no session is a 401', async () => {
    await confirmed();
    const cookie = sid(await register());
    const used = await post('/email', { email: 'ion@auth.test' }, { cookie });
    expect(used.statusCode).toBe(409);
    expect(used.json().code).toBe('email_used');
    const ion = sid(await post('/login', { email: 'ion@auth.test', password: 'parola-ion-1' }));
    expect((await post('/email', { email: 'ion2@auth.test' }, { cookie: ion })).statusCode).toBe(403);
    expect((await post('/email', { email: 'x@auth.test' })).statusCode).toBe(401);
  });

  test('within 60 seconds of the last link: 429, the address stays and nothing is sent (D-041 (6), Q-056)', async () => {
    const cookie = sid(await register());
    now += 59 * SEC;
    const early = await post('/email', { email: 'ana.noua@auth.test' }, { cookie });
    expect(early.statusCode).toBe(429);
    expect(early.json().code).toBe('too_soon');
    expect(await me(cookie)).toMatchObject({ email: ANA.email });
    expect(mails).toHaveLength(1);
    expect((await post('/confirm', { token: tokenIn(mails[0]!) })).statusCode).toBe(200); // the old link still works
  });

  test('at most 5 changes in one hour from one IP; the 6th gets a 429 and sends nothing; another IP is not affected (D-041 (6))', async () => {
    const cookie = sid(await register());
    for (let i = 0; i < 5; i++) {
      now += MIN + SEC;
      expect((await post('/email', { email: `noua${i}@auth.test` }, { cookie, ip: '10.6.0.1' })).statusCode).toBe(200);
    }
    now += MIN + SEC;
    const sixth = await post('/email', { email: 'noua5@auth.test' }, { cookie, ip: '10.6.0.1' });
    expect(sixth.statusCode).toBe(429);
    expect(sixth.json().code).toBe('too_many_requests');
    expect(await me(cookie)).toMatchObject({ email: 'noua4@auth.test' });
    expect(mails).toHaveLength(6);
    expect((await post('/email', { email: 'noua6@auth.test' }, { cookie, ip: '10.6.0.2' })).statusCode).toBe(200);
    now += HOUR;
    expect((await post('/email', { email: 'noua7@auth.test' }, { cookie, ip: '10.6.0.1' })).statusCode).toBe(200);
  });
});

describe('password reset (DS-008, D-016, D-029)', () => {
  test('the request gets the same answer with or without an account; only an account gets an email, with a link for one hour', async () => {
    await confirmed();
    const yes = await post('/reset/request', { email: 'ION@auth.test' });
    const no = await post('/reset/request', { email: 'nimeni@auth.test' });
    expect(yes.statusCode).toBe(204);
    expect(no.statusCode).toBe(204);
    expect(mails).toHaveLength(1);
    expect(mails[0]!.to).toBe('ion@auth.test');
    expect(mails[0]!.text).toMatch(/http:\/\/app\.test\/auth\/reset-password\?token=[A-Za-z0-9_-]{40,}/);
  });

  test('a second request within 60 seconds sends nothing and answers the same; after it, a new link cancels the old one', async () => {
    await confirmed();
    await post('/reset/request', { email: 'ion@auth.test' });
    const old = tokenIn(mails[0]!);
    now += 30 * SEC;
    expect((await post('/reset/request', { email: 'ion@auth.test' })).statusCode).toBe(204);
    expect(mails).toHaveLength(1);
    now += 31 * SEC;
    await post('/reset/request', { email: 'ion@auth.test' });
    expect(mails).toHaveLength(2);
    expect((await post('/reset', { token: old, password: 'parola-noua-1' })).statusCode).toBe(410);
  });

  test('the answer does not wait for the email, so its time does not tell whether the address has an account (D-016)', async () => {
    await confirmed();
    let send!: () => void;
    await rebuild((m) => { mails.push(m); return new Promise<void>((resolve) => { send = resolve; }); });
    const waited = await Promise.race([post('/reset/request', { email: 'ion@auth.test' }), new Promise<'waiting'>((r) => setTimeout(() => r('waiting'), 2000))]);
    expect(waited).not.toBe('waiting');
    expect((waited as Awaited<ReturnType<typeof post>>).statusCode).toBe(204);
    expect(mails).toHaveLength(1);
    send();
  });

  test('a failed email is only logged: the answer is still 204', async () => {
    await confirmed();
    await rebuild(async () => { throw new Error('smtp down'); });
    expect((await post('/reset/request', { email: 'ion@auth.test' })).statusCode).toBe(204);
  });

  test('at most 5 requests in one hour from one IP, with or without an account (D-041 (4))', async () => {
    await confirmed();
    for (let i = 0; i < 5; i++) await post('/reset/request', { email: `n${i}@auth.test` });
    const sixth = await post('/reset/request', { email: 'ion@auth.test' });
    expect(sixth.statusCode).toBe(429);
    expect(mails).toHaveLength(0);
    expect((await post('/reset/request', { email: 'ion@auth.test' }, { ip: '10.5.0.1' })).statusCode).toBe(204);
  });

  test('the new password works, the old one not; every session of the account ends (D-029); the link works once', async () => {
    await confirmed();
    const a = sid(await post('/login', { email: 'ion@auth.test', password: 'parola-ion-1' }));
    const b = sid(await post('/login', { email: 'ion@auth.test', password: 'parola-ion-1' }));
    await post('/reset/request', { email: 'ion@auth.test' });
    const token = tokenIn(mails[0]!);
    const res = await post('/reset', { token, password: 'parola-noua-1' });
    expect(res.statusCode).toBe(204);
    expect(await me(a)).toBeNull();
    expect(await me(b)).toBeNull();
    expect((await post('/login', { email: 'ion@auth.test', password: 'parola-ion-1' })).statusCode).toBe(401);
    expect((await post('/login', { email: 'ion@auth.test', password: 'parola-noua-1' })).statusCode).toBe(200);
    expect((await post('/reset', { token, password: 'alta-parola-1' })).statusCode).toBe(410);
  });

  test('the link is valid one hour', async () => {
    await confirmed();
    await post('/reset/request', { email: 'ion@auth.test' });
    now += HOUR + SEC;
    expect((await post('/reset', { token: tokenIn(mails[0]!), password: 'parola-noua-1' })).statusCode).toBe(410);
  });

  test('a weak new password is refused and the link stays usable', async () => {
    await confirmed();
    await post('/reset/request', { email: 'ion@auth.test' });
    const token = tokenIn(mails[0]!);
    const weak = await post('/reset', { token, password: '12345678' });
    expect(weak.statusCode).toBe(400);
    expect(weak.json().code).toBe('password_common');
    expect((await post('/reset', { token, password: 'parola-noua-1' })).statusCode).toBe(204);
  });

  test('an unknown or expired link is refused before the new password is hashed (D-041 (7))', async () => {
    await confirmed();
    await post('/reset/request', { email: 'ion@auth.test' });
    const token = tokenIn(mails[0]!);
    vi.mocked(password.hashPassword).mockClear();
    expect((await post('/reset', { token: 'x'.repeat(43), password: 'parola-noua-1' })).statusCode).toBe(410);
    now += HOUR + SEC;
    expect((await post('/reset', { token, password: 'parola-noua-1' })).statusCode).toBe(410);
    expect(password.hashPassword).not.toHaveBeenCalled();
  });

  test('after 5 wrong links in 10 minutes from one IP, the reset waits 10 minutes there, even with a good link (D-041 (7))', async () => {
    await confirmed();
    await post('/reset/request', { email: 'ion@auth.test' });
    const token = tokenIn(mails[0]!);
    const ip = '10.7.0.1';
    for (let i = 0; i < 5; i++) expect((await post('/reset', { token: `${i}`.repeat(43), password: 'parola-noua-1' }, { ip })).statusCode).toBe(410);
    const blocked = await post('/reset', { token, password: 'parola-noua-1' }, { ip });
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json().code).toBe('too_many_attempts');
    now += 10 * MIN - SEC;
    expect((await post('/reset', { token, password: 'parola-noua-1' }, { ip })).statusCode).toBe(429);
    now += 2 * SEC;
    expect((await post('/reset', { token, password: 'parola-noua-1' }, { ip })).statusCode).toBe(204);
  });

  test('only wrong links count: weak passwords do not block, and another IP is not affected (D-041 (7))', async () => {
    await confirmed();
    await post('/reset/request', { email: 'ion@auth.test' });
    const token = tokenIn(mails[0]!);
    const ip = '10.7.0.3';
    for (let i = 0; i < 6; i++) expect((await post('/reset', { token, password: '12345678' }, { ip })).statusCode).toBe(400);
    for (let i = 0; i < 4; i++) await post('/reset', { token: `${i}`.repeat(43), password: 'parola-noua-1' }, { ip });
    expect((await post('/reset', { token, password: 'parola-noua-1' }, { ip })).statusCode).toBe(204);
    expect((await post('/reset', { token: 'y'.repeat(43), password: 'parola-noua-1' }, { ip: '10.7.0.4' })).statusCode).toBe(410);
  });

  test('GET /api/auth/reset/:token says whether the link still works and for which address (the page of DS-008)', async () => {
    await confirmed();
    await post('/reset/request', { email: 'ion@auth.test' });
    const token = tokenIn(mails[0]!);
    const ok = await app.inject({ method: 'GET', url: `/api/auth/reset/${token}` });
    expect(ok.statusCode).toBe(200);
    expect(ok.json()).toEqual({ email: 'ion@auth.test' });
    now += HOUR + SEC;
    expect((await app.inject({ method: 'GET', url: `/api/auth/reset/${token}` })).statusCode).toBe(410);
  });
});
