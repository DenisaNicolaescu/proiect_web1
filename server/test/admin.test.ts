// Bucata 5: the first Admin comes from `npm run admin:create` (D-027 (3)), a separate account from "Denisa N." (D-022);
// the email is stored in lower case and is unique (D-017, D-035). The CLI's hidden password prompt is checked by hand.
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { checkRepeatedPassword, createAdmin } from '../src/accounts/admin.js';
import { verifyPassword } from '../src/accounts/password.js';

const client = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL ?? '' });
const cleanup = () => client.query("DELETE FROM users WHERE email LIKE '%@admin.test'");
beforeAll(async () => { await client.connect(); await cleanup(); });
afterAll(async () => { await cleanup(); await client.end(); });

describe('createAdmin', () => {
  test('creates a confirmed Admin, its email in lower case, its password only as a hash', async () => {
    const id = await createAdmin(client, { email: ' Prima@Admin.TEST ', name: ' Admin Primărie ', password: 'parola-admin' });
    const { rows: [u] } = await client.query('SELECT * FROM users WHERE id = $1', [id]);
    expect(u).toMatchObject({ email: 'prima@admin.test', name: 'Admin Primărie', role: 'admin' });
    expect(u.email_confirmed_at).toBeInstanceOf(Date);
    expect(u.password_hash).not.toContain('parola-admin');
    expect(await verifyPassword('parola-admin', u.password_hash)).toBe(true);
  });

  test('refuses an email that already has an account, whatever its case', async () => {
    await createAdmin(client, { email: 'dublu@admin.test', name: 'Admin', password: 'parola-admin' });
    await expect(createAdmin(client, { email: 'DUBLU@admin.test', name: 'Altul', password: 'parola-admin' }))
      .rejects.toThrow(/există deja un cont/);
  });

  test.each([
    ['a password under 8 characters', { email: 'scurta@admin.test', name: 'Admin', password: '1234567' }, /cel puțin 8 caractere/],
    ['an empty name', { email: 'nume@admin.test', name: '   ', password: 'parola-admin' }, /numele/],
    ['an address without @', { email: 'admin.test', name: 'Admin', password: 'parola-admin' }, /adresă de email/],
  ])('refuses %s, and creates nothing', async (_, account, message) => {
    await expect(createAdmin(client, account)).rejects.toThrow(message);
    const { rows } = await client.query('SELECT 1 FROM users WHERE email = $1', [account.email]);
    expect(rows).toHaveLength(0);
  });
});

describe('the password is typed twice in admin:create (owner, 2026-11-30)', () => {
  test('the same password twice passes', () => {
    expect(() => checkRepeatedPassword('parola-admin', 'parola-admin')).not.toThrow();
  });

  test.each([['parola-admin', 'parola-admim'], ['parola-admin', 'parola-admin '], ['parola-admin', '']])(
    '%j and %j do not match, and are refused', (password, repeated) => {
      expect(() => checkRepeatedPassword(password, repeated)).toThrow(/nu se potrivesc/);
    });
});
