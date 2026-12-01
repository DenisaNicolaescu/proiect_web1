// The SQL of the account endpoints (Bucata 8), with parameters only. Sessions and email links are stored only as the
// SHA-256 hash of their random token (D-041 (2)); the times come from the app's clock, so the tests move them.
import { createHash, randomBytes } from 'node:crypto';
import type pg from 'pg';
import type { Role, SessionUser } from '@proiect/shared';

type Db = pg.Pool | pg.ClientBase;
export type TokenKind = 'confirm' | 'reset';

/** A new random token (32 bytes, base64url: 43 characters) and the hash that is stored. */
export function newToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: hashToken(token) };
}
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

type UserRow = { id: number; name: string; email: string; role: Role; email_confirmed_at: Date | null };
const USER_COLUMNS = 'u.id, u.name, u.email, u.role, u.email_confirmed_at';
const toUser = (r: UserRow): SessionUser => ({ id: r.id, name: r.name, email: r.email, role: r.role, confirmed: r.email_confirmed_at !== null });

export async function userById(db: Db, id: number): Promise<SessionUser> {
  const { rows: [r] } = await db.query<UserRow>(`SELECT ${USER_COLUMNS} FROM users u WHERE u.id = $1`, [id]);
  return toUser(r!);
}

export async function userForSignIn(db: Db, email: string): Promise<{ id: number; password_hash: string } | undefined> {
  const { rows: [r] } = await db.query<{ id: number; password_hash: string }>('SELECT id, password_hash FROM users WHERE email = $1', [email]);
  return r;
}

export const userIdByEmail = async (db: Db, email: string) =>
  (await db.query<{ id: number }>('SELECT id FROM users WHERE email = $1', [email])).rows[0]?.id;

/** D-041 (2): a session of 30 days from now; returns the token for the cookie. */
export async function createSession(db: Db, userId: number, now: Date, lifetimeMs: number): Promise<string> {
  const { token, hash } = newToken();
  await db.query('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES ($1, $2, $3, $4)',
    [hash, userId, now, new Date(now.getTime() + lifetimeMs)]);
  return token;
}

export async function sessionUser(db: Db, token: string, now: Date): Promise<SessionUser | null> {
  const { rows: [r] } = await db.query<UserRow>(
    `SELECT ${USER_COLUMNS} FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > $2`,
    [hashToken(token), now]);
  return r ? toUser(r) : null;
}

export const deleteSession = (db: Db, token: string) => db.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);

/** D-016: a new link of its kind replaces the old one, which stops working. With `minGapMs`, no new link is made while the
    last one is younger than that (the 60-second resend): then null. The link keeps the address it goes to (D-017). */
export async function issueToken(db: Db, userId: number, email: string, kind: TokenKind, now: Date, lifetimeMs: number, minGapMs = 0): Promise<string | null> {
  const { token, hash } = newToken();
  const { rowCount } = await db.query(
    `INSERT INTO account_tokens (user_id, kind, token_hash, email, created_at, expires_at) VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (user_id, kind) DO UPDATE SET token_hash = EXCLUDED.token_hash, email = EXCLUDED.email, created_at = EXCLUDED.created_at, expires_at = EXCLUDED.expires_at
     WHERE account_tokens.created_at <= $7`,
    [userId, kind, hash, email, now, new Date(now.getTime() + lifetimeMs), new Date(now.getTime() - minGapMs)]);
  return rowCount ? token : null;
}

// A link works only while it is unexpired and its account still has the address it was sent to (D-017)
const LIVE = 't.token_hash = $1 AND t.kind = $2 AND t.expires_at > $3 AND u.id = t.user_id AND u.email = t.email';

/** The account of a link still valid, without using it up (the page of DS-008 shows its address first, D-041 (7) checks
    the link before hashing). */
export async function tokenEmail(db: Db, kind: TokenKind, token: string, now: Date): Promise<string | undefined> {
  const { rows: [r] } = await db.query<{ email: string }>(
    `SELECT u.email FROM account_tokens t, users u WHERE ${LIVE}`, [hashToken(token), kind, now]);
  return r?.email;
}

/** Uses a link up: its account and the address it was sent to, or undefined when it is unknown, cancelled or expired. */
export async function consumeToken(db: Db, kind: TokenKind, token: string, now: Date): Promise<{ userId: number; email: string } | undefined> {
  const { rows: [r] } = await db.query<{ user_id: number; email: string }>(
    `DELETE FROM account_tokens t USING users u WHERE ${LIVE} RETURNING t.user_id, t.email`, [hashToken(token), kind, now]);
  return r && { userId: r.user_id, email: r.email };
}

/** D-017: confirms the account only while it still has `email`, the address the link went to. */
export const confirmEmail = (db: Db, userId: number, email: string, now: Date) =>
  db.query('UPDATE users SET email_confirmed_at = $3 WHERE id = $1 AND email = $2 AND email_confirmed_at IS NULL', [userId, email, now]);

/** D-017: the address of an unconfirmed account changes, and the reset link sent to the old address stops working. */
export async function changeEmail(db: Db, userId: number, email: string): Promise<void> {
  await db.query('UPDATE users SET email = $2 WHERE id = $1 AND email_confirmed_at IS NULL', [userId, email]);
  await db.query("DELETE FROM account_tokens WHERE user_id = $1 AND kind = 'reset'", [userId]);
}

/** D-029: the new password ends every session of the account. */
export async function setPassword(db: Db, userId: number, passwordHash: string): Promise<void> {
  await db.query('UPDATE users SET password_hash = $2 WHERE id = $1', [userId, passwordHash]);
  await db.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
}

/** D-029 on DS-010: the new password ends the account's other sessions and keeps the one it was changed from. */
export async function changePassword(db: Db, userId: number, passwordHash: string, keepToken: string): Promise<void> {
  await db.query('UPDATE users SET password_hash = $2 WHERE id = $1', [userId, passwordHash]);
  await db.query('DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2', [userId, hashToken(keepToken)]);
}

export const setName = (db: Db, userId: number, name: string) => db.query('UPDATE users SET name = $2 WHERE id = $1', [userId, name]);
export const setNotify = async (db: Db, userId: number, notify: boolean) =>
  (await db.query<{ notify: boolean }>('UPDATE users SET notify = $2 WHERE id = $1 RETURNING notify', [userId, notify])).rows[0]!.notify;
export const getNotify = async (db: Db, userId: number) =>
  (await db.query<{ notify: boolean }>('SELECT notify FROM users WHERE id = $1', [userId])).rows[0]!.notify;
export const passwordHashOf = async (db: Db, userId: number) =>
  (await db.query<{ password_hash: string }>('SELECT password_hash FROM users WHERE id = $1', [userId])).rows[0]!.password_hash;

/** Runs `fn` in one transaction on a client of the pool. */
export async function inTransaction<T>(pool: pg.Pool, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const out = await fn(c);
    await c.query('COMMIT');
    return out;
  } catch (err) {
    await c.query('ROLLBACK');
    throw err;
  } finally {
    c.release();
  }
}
