// Creating an account, shared by the seed (D-027 (2)) and `npm run admin:create` (D-027 (3)); registration (Bucata 8) will use it too.
// D-035: the email in lower case; D-017: one address, one account.
import type pg from 'pg';
import { checkPassword, hashPassword } from './password.js';

export type Role = 'cetatean' | 'operator' | 'admin';
export type NewAccount = { email: string; name: string; password: string; role: Role; confirmed: boolean };

/** Checks the account and inserts it; returns its id. Throws a message for the person, never the password. */
export async function createAccount(client: pg.ClientBase, account: NewAccount): Promise<number> {
  const email = account.email.trim().toLowerCase();
  const name = account.name.trim();
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) throw new Error('Scrie o adresă de email validă.');
  if (!name) throw new Error('Scrie numele contului.');
  checkPassword(account.password);
  try {
    const { rows: [row] } = await client.query<{ id: number }>(
      `INSERT INTO users (email, name, role, password_hash, email_confirmed_at)
       VALUES ($1, $2, $3, $4, CASE WHEN $5 THEN now() END) RETURNING id`,
      [email, name, account.role, await hashPassword(account.password), account.confirmed]);
    return row!.id;
  } catch (err) {
    if ((err as { code?: string }).code === '23505') throw new Error(`Pentru adresa ${email} există deja un cont.`);
    throw err;
  }
}
