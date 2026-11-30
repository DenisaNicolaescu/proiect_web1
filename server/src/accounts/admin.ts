// D-027 (3): the first Admin, a confirmed account of its own (D-022: an Admin does not report, vote or follow).
import type pg from 'pg';
import { createAccount } from './accounts.js';

export const createAdmin = (client: pg.ClientBase, a: { email: string; name: string; password: string }) =>
  createAccount(client, { ...a, role: 'admin', confirmed: true });

/** admin:create asks for the password twice, as it is not shown while typed (owner, 2026-11-30). */
export function checkRepeatedPassword(password: string, repeated: string): void {
  if (password !== repeated) throw new Error('Parolele nu se potrivesc. Rulează comanda din nou.');
}
