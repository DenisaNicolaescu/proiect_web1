// Creating an account, shared by the seed (D-027 (2)), `npm run admin:create` (D-027 (3)) and registration (Bucata 8).
// D-035: the email in lower case; D-017: one address, one account; D-028: the name 2–50 characters;
// D-043 (b): not a reserved name.
import type pg from 'pg';
import { NAME_MAX, NAME_MIN, NAME_RESERVED, nameReserved, nameValid, type Role } from '@proiect/shared';
import { checkPassword, hashPassword } from './password.js';

export type { Role };
export type NewAccount = { email: string; name: string; password: string; role: Role; confirmed: boolean };

/** What is wrong with the account, as its `code` for the client, with the message for the person. */
export class AccountError extends Error {
  constructor(readonly code: 'name' | 'email' | 'email_used', message: string) { super(message); }
}

export const normalEmail = (email: string) => email.trim().toLowerCase();
export function checkEmail(email: string): void {
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) throw new AccountError('email', 'Scrie o adresă de email validă.');
}

/** The trimmed name, or an AccountError (D-028, D-043 (b)): registration, the seed and the profile of DS-010 use it. */
export function checkName(raw: string): string {
  const name = raw.trim();
  if (!name) throw new AccountError('name', 'Scrie numele contului.');
  if (!nameValid(name)) throw new AccountError('name', `Numele trebuie să aibă între ${NAME_MIN} și ${NAME_MAX} de caractere.`);
  if (nameReserved(name)) throw new AccountError('name', NAME_RESERVED);
  return name;
}

/** Checks the account and inserts it; returns its id. Throws a message for the person, never the password. */
export async function createAccount(client: pg.ClientBase | pg.Pool, account: NewAccount): Promise<number> {
  const email = normalEmail(account.email);
  const name = checkName(account.name);
  checkEmail(email);
  checkPassword(account.password);
  try {
    const { rows: [row] } = await client.query<{ id: number }>(
      `INSERT INTO users (email, name, role, password_hash, email_confirmed_at)
       VALUES ($1, $2, $3, $4, CASE WHEN $5 THEN now() END) RETURNING id`,
      [email, name, account.role, await hashPassword(account.password), account.confirmed]);
    return row!.id;
  } catch (err) {
    if (isUniqueViolation(err)) throw new AccountError('email_used', `Pentru adresa ${email} există deja un cont.`);
    throw err;
  }
}

export const isUniqueViolation = (err: unknown) => (err as { code?: string }).code === '23505';
