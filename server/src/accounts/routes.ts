// The account endpoints of DS-007 and DS-008 under /api/auth (Bucata 8). They write, unlike the public API of the sesizări
// (D-038 note). Sessions: an httpOnly cookie and a row in Postgres (D-031 (6)), 30 days (D-041 (2)). Limits in memory
// (D-031 (7)): sign-in (D-016), registration and reset requests per IP (D-041 (4)), wrong reset links per IP (D-041 (7)). A refused request carries a `code`
// (@proiect/shared AuthErrorCode), from which the client picks the message of its mock.
import { randomBytes } from 'node:crypto';
import type { AuthErrorCode } from '@proiect/shared';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';
import { AccountError, checkEmail, checkName, createAccount, isUniqueViolation, normalEmail } from './accounts.js';
import { hourlyLimit, signInLimit } from './limits.js';
import { confirmationEmail, resetEmail, type Mail } from './mail.js';
import { checkPassword, hashPassword, PasswordError, verifyPassword } from './password.js';
import { writer } from './guards.js';
import * as q from './queries.js';

const MIN = 60_000, HOUR = 60 * MIN;
const SESSION_MS = 30 * 24 * HOUR; // D-041 (2)
const CONFIRM_MS = 24 * HOUR, RESET_MS = HOUR, RESEND_GAP_MS = MIN; // D-016

const TOO_SOON = new Error('too soon'); // thrown inside a transaction to roll it back

const EMAIL = { type: 'string', minLength: 1, maxLength: 254 } as const;
// The cap keeps scrypt from hashing megabytes; no rule of D-016 is near it
const PASSWORD = { type: 'string', minLength: 1, maxLength: 1024 } as const;
const TOKEN = { type: 'string', pattern: '^[A-Za-z0-9_-]{43}$' } as const;
const body = (properties: Record<string, object>, required = Object.keys(properties)) =>
  ({ body: { type: 'object', additionalProperties: false, required, properties } });

const STATUS_TEXT: Record<number, string> = { 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 409: 'Conflict', 410: 'Gone', 429: 'Too Many Requests' };
const fail = (reply: FastifyReply, status: number, code: AuthErrorCode, message: string) =>
  reply.code(status).send({ statusCode: status, error: STATUS_TEXT[status], code, message });

const COOKIE = 'sid';
const readCookie = (req: FastifyRequest): string | undefined => {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === COOKIE) return v.join('=') || undefined;
  }
  return undefined;
};

/** The signed-in account of a request, or null (the session cookie, D-031 (6)); the reporting endpoints use it too. */
export const currentUser = async (db: pg.Pool, req: FastifyRequest, now: Date) => {
  const t = readCookie(req);
  return t ? q.sessionUser(db, t, now) : null;
};

export function authRoutes(app: FastifyInstance, { db, now, mail, appUrl }: { db: pg.Pool; now: () => Date; mail: Mail; appUrl: string }) {
  const secure = appUrl.startsWith('https:') || process.env.NODE_ENV === 'production' ? '; Secure' : '';
  const setCookie = (reply: FastifyReply, token: string) =>
    reply.header('set-cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MS / 1000}${secure}`);
  const clearCookie = (reply: FastifyReply) => reply.header('set-cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
  const current = (req: FastifyRequest) => currentUser(db, req, now());
  const confirmLink = (token: string) => `${appUrl}/auth/login?confirmare=${token}`;
  const resetLink = (token: string) => `${appUrl}/auth/reset-password?token=${token}`;

  const signIn = signInLimit(now);
  // D-041 (7): 5 wrong reset links in 10 minutes from one IP, then 10 minutes of waiting, like sign-in (D-016)
  const wrongResetLinks = signInLimit(now);
  const registrations = hourlyLimit(now, 5), resetRequests = hourlyLimit(now, 5), addressChanges = hourlyLimit(now, 5);
  // D-041 (5): an unknown email still runs scrypt, on this hash of a random password, so the time says nothing
  const dummyHash = hashPassword(randomBytes(16).toString('hex'));

  const accountFail = (reply: FastifyReply, err: unknown) => {
    if (err instanceof PasswordError) return fail(reply, 400, err.code, err.message);
    if (err instanceof AccountError) return fail(reply, err.code === 'email_used' ? 409 : 400, err.code, err.message);
    throw err;
  };

  app.get('/api/auth/me', async (req) => ({ user: await current(req) }));

  app.post<{ Body: { name: string; email: string; password: string; website?: string } }>('/api/auth/register', {
    schema: body({ name: { type: 'string', maxLength: 200 }, email: EMAIL, password: PASSWORD, website: { type: 'string', maxLength: 500 } }, ['name', 'email', 'password']),
  }, async (req, reply) => {
    if (!registrations.hit(req.ip)) return fail(reply, 429, 'too_many_requests', 'Prea multe conturi noi de pe această conexiune. Încearcă din nou peste o oră.');
    // D-041 (3): a filled honeypot gets the generic error, and nothing is created, sent or logged
    if (req.body.website) return fail(reply, 400, 'generic', 'Nu am putut crea contul. Încearcă din nou.');
    let user;
    try {
      const id = await createAccount(db, { ...req.body, role: 'cetatean', confirmed: false });
      user = await q.userById(db, id);
    } catch (err) { return accountFail(reply, err); }
    const token = await q.issueToken(db, user.id, user.email, 'confirm', now(), CONFIRM_MS);
    // The account exists: a failed email is logged and the person resends it from "Verifică-ți emailul"
    await mail(confirmationEmail({ to: user.email, name: user.name, link: confirmLink(token!) })).catch(err => req.log.error({ err }, 'confirmation email failed'));
    setCookie(reply, await q.createSession(db, user.id, now(), SESSION_MS));
    return reply.code(201).send({ user });
  });

  app.post<{ Body: { email: string; password: string } }>('/api/auth/login', {
    schema: body({ email: EMAIL, password: PASSWORD }),
  }, async (req, reply) => {
    const email = normalEmail(req.body.email);
    const keys = [`email:${email}`, `ip:${req.ip}`];
    if (signIn.blocked(keys)) return fail(reply, 429, 'too_many_attempts', 'Prea multe încercări. Încearcă din nou peste 10 minute.');
    const found = await q.userForSignIn(db, email);
    const ok = await verifyPassword(req.body.password, found?.password_hash ?? await dummyHash);
    if (!found || !ok) {
      signIn.fail(keys);
      return fail(reply, 401, 'wrong_credentials', 'Emailul sau parola nu se potrivesc.');
    }
    // Rotation: the session this request already carried ends, so a planted cookie does not survive the sign-in
    const presented = readCookie(req);
    if (presented) await q.deleteSession(db, presented);
    setCookie(reply, await q.createSession(db, found.id, now(), SESSION_MS));
    return { user: await q.userById(db, found.id) };
  });

  app.post('/api/auth/logout', async (req, reply) => {
    const token = readCookie(req);
    if (token) await q.deleteSession(db, token);
    clearCookie(reply);
    return reply.code(204).send();
  });

  app.post<{ Body: { token: string } }>('/api/auth/confirm', { schema: body({ token: TOKEN }) }, async (req, reply) => {
    // D-017: the link confirms only the address it went to; an address changed meanwhile (even while this runs) is not
    const link = await q.consumeToken(db, 'confirm', req.body.token, now());
    const done = link && (await q.confirmEmail(db, link.userId, link.email, now())).rowCount;
    if (!done) return fail(reply, 410, 'link_expired', 'Linkul de confirmare a expirat.');
    return { confirmed: true };
  });

  /** The signed-in account that has not confirmed its address yet, or the reply already sent. */
  const unconfirmed = async (req: FastifyRequest, reply: FastifyReply) => {
    const user = await current(req);
    if (!user) { await fail(reply, 401, 'not_signed_in', 'Intră în cont.'); return null; }
    if (user.confirmed) { await fail(reply, 403, 'already_confirmed', 'Adresa e deja confirmată și nu se mai schimbă.'); return null; }
    return user;
  };

  app.post('/api/auth/confirm/resend', async (req, reply) => {
    const user = await unconfirmed(req, reply);
    if (!user) return reply;
    const token = await q.issueToken(db, user.id, user.email, 'confirm', now(), CONFIRM_MS, RESEND_GAP_MS);
    if (!token) return fail(reply, 429, 'too_soon', 'Poți retrimite emailul peste 60 de secunde.');
    await mail(confirmationEmail({ to: user.email, name: user.name, link: confirmLink(token) }));
    return reply.code(204).send();
  });

  // D-017: an unconfirmed account changes its address; the old links (confirmation and reset) stop working and the old
  // address is free again.
  // D-041 (6): like registration, 60 seconds between links and 5 changes per hour per IP (each one sends an email).
  app.post<{ Body: { email: string } }>('/api/auth/email', { schema: body({ email: EMAIL }) }, async (req, reply) => {
    const user = await unconfirmed(req, reply);
    if (!user) return reply;
    const email = normalEmail(req.body.email);
    let token: string | null;
    try {
      checkEmail(email);
      if (!addressChanges.hit(req.ip)) return fail(reply, 429, 'too_many_requests', 'Prea multe schimbări de adresă de pe această conexiune. Încearcă din nou peste o oră.');
      token = await q.inTransaction(db, async (c) => {
        await q.changeEmail(c, user.id, email);
        const t = await q.issueToken(c, user.id, email, 'confirm', now(), CONFIRM_MS, RESEND_GAP_MS);
        if (!t) throw TOO_SOON; // rolls the address change back
        return t;
      });
    } catch (err) {
      if (err === TOO_SOON) return fail(reply, 429, 'too_soon', 'Poți trimite un link nou peste 60 de secunde.');
      if (isUniqueViolation(err)) return fail(reply, 409, 'email_used', 'Există deja un cont cu adresa asta.');
      return accountFail(reply, err);
    }
    await mail(confirmationEmail({ to: email, name: user.name, link: confirmLink(token) }));
    return { user: await q.userById(db, user.id) };
  });

  // DS-010 (Bucata 14). The name: any signed-in account (D-028, D-043 (b): the checks of registration).
  app.post<{ Body: { name: string } }>('/api/auth/profile', { schema: body({ name: { type: 'string', maxLength: 200 } }) }, async (req, reply) => {
    const user = await current(req);
    if (!user) return fail(reply, 401, 'not_signed_in', 'Intră în cont.');
    try { await q.setName(db, user.id, checkName(req.body.name)); } catch (err) { return accountFail(reply, err); }
    return { user: await q.userById(db, user.id) };
  });

  // The switch for notification emails (D-019, D-022): only a confirmed Cetățean has one; the follows stay when it is off.
  app.get('/api/auth/profile', async (req, reply) => {
    const user = await current(req);
    if (!user) return fail(reply, 401, 'not_signed_in', 'Intră în cont.');
    return { notify: await q.getNotify(db, user.id) };
  });
  app.post<{ Body: { notify: boolean } }>('/api/auth/notify', { schema: body({ notify: { type: 'boolean' } }) }, async (req, reply) => {
    const user = await writer(db, req, reply, now(), { notSignedIn: 'Intră în cont.', notConfirmed: 'Confirmă-ți emailul întâi.', notCitizen: 'Doar un cont de cetățean urmărește sesizări.' });
    if (!user) return reply;
    return { notify: await q.setNotify(db, user.id, req.body.notify) };
  });

  // Q-035: a wrong current password counts toward the sign-in limit of D-016 (the same keys), and a blocked key stops this too.
  // D-029: the other sessions end, this one stays.
  app.post<{ Body: { current: string; password: string } }>('/api/auth/password', { schema: body({ current: PASSWORD, password: PASSWORD }) }, async (req, reply) => {
    const user = await current(req);
    if (!user) return fail(reply, 401, 'not_signed_in', 'Intră în cont.');
    const keys = [`email:${user.email}`, `ip:${req.ip}`];
    if (signIn.blocked(keys)) return fail(reply, 429, 'too_many_attempts', 'Prea multe încercări. Încearcă din nou peste 10 minute.');
    if (!await verifyPassword(req.body.current, await q.passwordHashOf(db, user.id))) {
      signIn.fail(keys);
      return fail(reply, 401, 'wrong_credentials', 'Parola actuală nu e corectă.');
    }
    try { checkPassword(req.body.password); } catch (err) { return accountFail(reply, err); }
    await q.changePassword(db, user.id, await hashPassword(req.body.password), readCookie(req)!);
    return reply.code(204).send();
  });

  // D-016: the same answer whether or not the address has an account; within 60 seconds of the last link nothing is sent.
  // The answer does not wait for the email: the SMTP time would tell which addresses have an account.
  app.post<{ Body: { email: string } }>('/api/auth/reset/request', { schema: body({ email: EMAIL }) }, async (req, reply) => {
    if (!resetRequests.hit(req.ip)) return fail(reply, 429, 'too_many_requests', 'Prea multe cereri de pe această conexiune. Încearcă din nou peste o oră.');
    const email = normalEmail(req.body.email);
    const userId = await q.userIdByEmail(db, email);
    const token = userId === undefined ? null : await q.issueToken(db, userId, email, 'reset', now(), RESET_MS, RESEND_GAP_MS);
    // A failed email is only logged: a 500 only for the addresses with an account would tell which have one
    if (token) void mail(resetEmail({ to: email, link: resetLink(token) })).catch(err => req.log.error({ err }, 'reset email failed'));
    return reply.code(204).send();
  });

  app.get<{ Params: { token: string } }>('/api/auth/reset/:token', {
    schema: { params: { type: 'object', properties: { token: TOKEN } } },
  }, async (req, reply) => {
    const email = await q.tokenEmail(db, 'reset', req.params.token, now());
    return email ? { email } : fail(reply, 410, 'link_expired', 'Linkul a expirat.');
  });

  // D-029: the reset ends every session of the account. A weak password leaves the link usable.
  // D-041 (7): the link is checked before scrypt runs, and wrong links are limited per IP.
  app.post<{ Body: { token: string; password: string } }>('/api/auth/reset', { schema: body({ token: TOKEN, password: PASSWORD }) }, async (req, reply) => {
    const keys = [`ip:${req.ip}`];
    if (wrongResetLinks.blocked(keys)) return fail(reply, 429, 'too_many_attempts', 'Prea multe încercări. Încearcă din nou peste 10 minute.');
    try { checkPassword(req.body.password); } catch (err) { return accountFail(reply, err); }
    const expired = () => { wrongResetLinks.fail(keys); return fail(reply, 410, 'link_expired', 'Linkul a expirat.'); };
    if (!await q.tokenEmail(db, 'reset', req.body.token, now())) return expired();
    const hash = await hashPassword(req.body.password);
    // The link is used up only now: it may have been used or cancelled while scrypt ran
    const done = await q.inTransaction(db, async (c) => {
      const link = await q.consumeToken(c, 'reset', req.body.token, now());
      if (!link) return false;
      await q.setPassword(c, link.userId, hash);
      return true;
    });
    if (!done) return expired();
    clearCookie(reply);
    return reply.code(204).send();
  });
}
