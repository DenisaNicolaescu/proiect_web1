// D-027 (3): the first Admin, a confirmed account of its own (D-022: an Admin does not report, vote or follow).
import type pg from 'pg';
import { createAccount } from './accounts.js';

export const createAdmin = (client: pg.ClientBase, a: { email: string; name: string; password: string }) =>
  createAccount(client, { ...a, role: 'admin', confirmed: true });
