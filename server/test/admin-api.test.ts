// Bucata 15: the Admin API of DS-006 (categories, SLAs) and DS-013 (accounts, roles) on the real PostGIS of D-023 (D-021, D-022,
// Q-037–Q-042). Each test builds its own app; the clock is Wednesday 25 Nov 2026, 12:00 in Bucharest.
import { addWorkingDays, bucharestDay } from '@proiect/shared';
import type { FastifyInstance } from 'fastify';
import pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { createAccount } from '../src/accounts/accounts.js';
import { createSession } from '../src/accounts/queries.js';
import { buildServer } from '../src/app.js';
import { setRole } from '../src/admin/queries.js';
import { reportContext } from '../src/reports/queries.js';

const url = process.env.TEST_DATABASE_URL ?? '';
const client = new pg.Client({ connectionString: url });
const db = new pg.Pool({ connectionString: url });
const NOW = new Date('2026-11-25T10:00:00Z');
const DAY = 24 * 60 * 60 * 1000;
let app: FastifyInstance;

type Account = { id: number; cookie: string };
let ana: Account, ion: Account, nou: Account, operator: Account, admin: Account, admin2: Account;
let otherAdmins: number[] = [];
const account = async (email: string, name: string, role: 'cetatean' | 'operator' | 'admin', confirmed = true): Promise<Account> => {
  const id = await createAccount(client, { email, name, password: 'parola-admin-api', role, confirmed });
  return { id, cookie: `sid=${await createSession(client, id, NOW, 365 * DAY)}` };
};
const TABLES = 'notification_events, status_changes, comments, votes, follows, sesizari, photos';
// What the tests add to or change in the 14 categories and 53 subcategories is undone after each test, so the other files see the
// migration's rows (schema, statistics)
type Original = { id: number; name: string; sla_days: number };
let originalCategories: Original[] = [], originalSubcategories: { id: number; category_id: number; name: string }[] = [];
const cleanCategories = async () => {
  await client.query('DELETE FROM subcategories WHERE id <> ALL($1)', [originalSubcategories.map(s => s.id)]);
  await client.query('DELETE FROM categories WHERE id <> ALL($1)', [originalCategories.map(c => c.id)]);
  for (const c of originalCategories) await client.query('UPDATE categories SET name = $2, sla_days = $3, hidden = false WHERE id = $1', [c.id, c.name, c.sla_days]);
  for (const s of originalSubcategories) await client.query('UPDATE subcategories SET name = $2, hidden = false WHERE id = $1', [s.id, s.name]);
};
const reset = async () => {
  await client.query(`TRUNCATE ${TABLES}`);
  await client.query("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%@adminapi.test')");
  await client.query("DELETE FROM users WHERE email LIKE '%@adminapi.test'");
};

beforeAll(async () => {
  await client.connect();
  await reset();
  originalCategories = (await client.query<Original>('SELECT id, name, sla_days FROM categories ORDER BY id')).rows;
  originalSubcategories = (await client.query('SELECT id, category_id, name FROM subcategories ORDER BY id')).rows;
  // The last-admin rule is global: the admins of other test files, if any are left, are operators while this file runs
  otherAdmins = (await client.query<{ id: number }>("UPDATE users SET role = 'operator' WHERE role = 'admin' RETURNING id")).rows.map(r => r.id);
  ana = await account('ana@adminapi.test', 'Ana P.', 'cetatean');
  ion = await account('ion@adminapi.test', 'Ion M.', 'cetatean');
  nou = await account('nou@adminapi.test', 'Nou N.', 'cetatean', false);
  operator = await account('op@adminapi.test', 'Oana Operator', 'operator');
  admin = await account('adm@adminapi.test', 'Adi Admin', 'admin');
  admin2 = await account('adm2@adminapi.test', 'Alex Admin', 'admin');
});
beforeEach(() => { app = buildServer({ db, now: () => NOW }); });
afterEach(async () => { await app.close(); await cleanCategories(); });
afterAll(async () => {
  await reset();
  if (otherAdmins.length) await client.query("UPDATE users SET role = 'admin' WHERE id = ANY($1)", [otherAdmins]);
  await client.end(); await db.end();
});

const call = (method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE', path: string, cookie: string | null = admin.cookie, payload?: object) =>
  app.inject({ method, url: path, remoteAddress: '10.0.0.1', headers: cookie ? { cookie } : {}, ...(payload ? { payload } : {}) });
type Sub = { id: number; name: string; hidden: boolean; count: number };
type Cat = { id: number; name: string; slaDays: number; hidden: boolean; count: number; open: number; subcategories: Sub[] };
const categories = async () => (await call('GET', '/api/admin/categories')).json() as Cat[];
const cat = async (name: string) => (await categories()).find(c => c.name === name)!;

/** A sesizare in a subcategory, with a given status and termen. */
let nextId = 700;
async function sesizare(sub: string, status: string, dueOn: string, author = ana.id) {
  const { rows: [p] } = await client.query<{ id: number }>("INSERT INTO photos (large, thumb) VALUES ('\\x00', '\\x00') RETURNING id");
  const { rows: [s] } = await client.query<{ id: number }>('SELECT id FROM subcategories WHERE name = $1', [sub]);
  const id = nextId++;
  await client.query(
    `INSERT INTO sesizari (id, author_id, subcategory_id, title, description, street, location, status, photo_id, reported_at, due_on)
     VALUES ($1, $2, $3, $4, 'Descrierea sesizării de test.', 'Strada Viena', ST_SetSRID(ST_MakePoint(24.13156, 45.81628), 4326)::geography,
       $5, $6, '2026-11-20T08:00:00Z', $7)`, [id, author, s!.id, `Sesizarea de test ${id}`, status, p!.id, dueOn]);
  return id;
}
beforeEach(async () => { await client.query(`TRUNCATE ${TABLES}`); });

describe('who may use /api/admin (D-022)', () => {
  const routes: ['GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE', string, object?][] = [
    ['GET', '/api/admin/categories'], ['POST', '/api/admin/categories', { name: 'Test x', slaDays: 5, subcategory: 'Test y' }],
    ['PATCH', '/api/admin/categories/1', { slaDays: 5 }], ['DELETE', '/api/admin/categories/1'],
    ['POST', '/api/admin/categories/1/subcategories', { name: 'Test z' }], ['PATCH', '/api/admin/subcategories/1', { name: 'Test z' }],
    ['DELETE', '/api/admin/subcategories/1'], ['GET', '/api/admin/users'], ['PUT', '/api/admin/users/:ion/role', { role: 'operator' }],
  ];
  test.each(routes)('%s %s: 401 for a vizitator, 403 for a Cetățean, an Operator and an unconfirmed account', async (method, route, body) => {
    const path = route.replace(':ion', String(ion.id));
    expect((await call(method, path, null, body)).json()).toMatchObject({ code: 'not_signed_in' });
    expect((await call(method, path, null, body)).statusCode).toBe(401);
    for (const who of [ana, operator]) {
      const res = await call(method, path, who.cookie, body);
      expect(res.statusCode).toBe(403);
      expect(res.json()).toMatchObject({ code: 'not_admin' });
    }
    expect((await call(method, path, nou.cookie, body)).json()).toMatchObject({ code: 'not_confirmed' });
  });

  test('nothing was changed by the refused requests', async () => {
    await call('PUT', `/api/admin/users/${ion.id}/role`, ana.cookie, { role: 'admin' });
    expect((await client.query('SELECT role FROM users WHERE id = $1', [ion.id])).rows[0].role).toBe('cetatean');
  });
});

describe('GET /api/admin/categories (DS-006)', () => {
  test('the 14 categories by SLA then id, each with its subcategories, its number of sesizări and how many are open', async () => {
    await sesizare('Groapă', 'noua', '2026-12-02');
    await sesizare('Groapă', 'in-lucru', '2026-12-02');
    await sesizare('Groapă', 'rezolvata', '2026-11-24');
    await sesizare('Groapă', 'fuzionata', '2026-12-02');
    const list = await categories();
    expect(list).toHaveLength(14);
    expect(list.map(c => c.slaDays)).toEqual([...list.map(c => c.slaDays)].sort((a, b) => a - b));
    expect(list.reduce((n, c) => n + c.subcategories.length, 0)).toBe(53);
    const strazi = list.find(c => c.name === 'Străzi și iluminat')!;
    expect(strazi).toMatchObject({ slaDays: 30, hidden: false, count: 4, open: 2 });
    expect(strazi.subcategories.find(s => s.name === 'Groapă')).toMatchObject({ hidden: false, count: 4 });
    expect(list.find(c => c.name === 'Salubritate')).toMatchObject({ count: 0, open: 0 });
  });
});

describe('the SLA of a category (D-021 (1), (2), Q-037)', () => {
  test('a new SLA is saved, the category changes place, and the answer is the category', async () => {
    const before = await cat('Străzi și iluminat');
    const res = await call('PATCH', `/api/admin/categories/${before.id}`, admin.cookie, { slaDays: 20 });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ id: before.id, name: 'Străzi și iluminat', slaDays: 20 });
    const list = await categories();
    expect(list.map(c => c.slaDays)).toEqual([...list.map(c => c.slaDays)].sort((a, b) => a - b));
    expect((await call('GET', '/api/categories')).json().find((c: { id: number }) => c.id === before.id).slaDays).toBe(20);
  });

  test('the open sesizări keep their termen; a reopened one takes the SLA in force the day it is reopened', async () => {
    const open = await sesizare('Groapă', 'noua', '2026-12-02');
    const done = await sesizare('Groapă', 'rezolvata', '2026-11-24');
    const { id } = await cat('Străzi și iluminat');
    expect((await call('PATCH', `/api/admin/categories/${id}`, admin.cookie, { slaDays: 20 })).statusCode).toBe(200);
    expect((await client.query("SELECT due_on::text AS d FROM sesizari WHERE id = $1", [open])).rows[0].d).toBe('2026-12-02');
    const res = await call('POST', `/api/sesizari/${done}/status`, operator.cookie,
      { from: 'rezolvata', to: 'confirmata', reason: 'Problema a reapărut la aceeași adresă.' });
    expect(res.statusCode).toBe(200);
    expect((await client.query('SELECT due_on::text AS d FROM sesizari WHERE id = $1', [done])).rows[0].d).toBe(addWorkingDays(bucharestDay(NOW), 20));
  });

  test.each([['0'], [261], [300], [2.5], ['abc'], [null], [-1]])('%s is refused with the message, and nothing changes', async value => {
    const { id, slaDays } = await cat('Străzi și iluminat');
    const res = await call('PATCH', `/api/admin/categories/${id}`, admin.cookie, { slaDays: value });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ code: 'invalid_sla', message: expect.stringContaining('1') });
    expect((await cat('Străzi și iluminat')).slaDays).toBe(slaDays);
  });

  test('260 and 1 are the limits that are allowed', async () => {
    const { id } = await cat('Străzi și iluminat');
    for (const n of [1, 260]) expect((await call('PATCH', `/api/admin/categories/${id}`, admin.cookie, { slaDays: n })).statusCode).toBe(200);
  });

  test('an unknown category is a 404', async () => {
    expect((await call('PATCH', '/api/admin/categories/999999', admin.cookie, { slaDays: 5 })).statusCode).toBe(404);
  });
});

describe('adding and renaming (D-021, D-014)', () => {
  test('a new category comes with its SLA and its first subcategory, and shows in the lists', async () => {
    const res = await call('POST', '/api/admin/categories', admin.cookie, { name: '  Test  Panouri ', slaDays: 10, subcategory: 'Test Panou căzut' });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ name: 'Test Panouri', slaDays: 10, hidden: false, count: 0, subcategories: [{ name: 'Test Panou căzut', count: 0 }] });
    expect((await call('GET', '/api/categories')).json()).toHaveLength(15);
    expect((await call('GET', '/api/subcategories')).json()).toHaveLength(54);
    expect((await categories()).findIndex(c => c.name === 'Test Panouri')).toBeGreaterThan(0);
  });

  test('a name already used (case, diacritics, spaces ignored) is a 409 that names the existing one; nothing is created', async () => {
    const res = await call('POST', '/api/admin/categories', admin.cookie, { name: 'salubritate', slaDays: 10, subcategory: 'Test unu' });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'name_taken', existing: 'Salubritate' });
    expect((await categories())).toHaveLength(14);
    expect((await client.query("SELECT 1 FROM subcategories WHERE name = 'Test unu'")).rowCount).toBe(0);
  });

  test.each([
    ['an empty name', { name: '  ', slaDays: 10, subcategory: 'Test a' }, 'invalid_name'],
    ['a name over 100 characters', { name: 'T'.repeat(101), slaDays: 10, subcategory: 'Test a' }, 'invalid_name'],
    ['no first subcategory', { name: 'Test b', slaDays: 10, subcategory: ' ' }, 'invalid_name'],
    ['a wrong SLA', { name: 'Test c', slaDays: 400, subcategory: 'Test a' }, 'invalid_sla'],
  ])('%s is a 400 and creates nothing', async (_, body, code) => {
    const res = await call('POST', '/api/admin/categories', admin.cookie, body);
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ code });
    expect(await categories()).toHaveLength(14);
  });

  test('a category is renamed, also by its case; its sesizări stay in it; another category\'s name is refused', async () => {
    await sesizare('Bănci', 'noua', '2026-12-02');
    const c = await cat('Protecția Mediului');
    expect((await call('PATCH', `/api/admin/categories/${c.id}`, admin.cookie, { name: 'Protecția mediului' })).json()).toMatchObject({ name: 'Protecția mediului' });
    const other = await cat('Vandalism');
    const res = await call('PATCH', `/api/admin/categories/${other.id}`, admin.cookie, { name: 'salubritate' });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'name_taken', existing: 'Salubritate' });
    expect((await cat('Vandalism')).count).toBe(1);
  });

  test('a subcategory is added to a category and renamed; only the names of its own category count', async () => {
    const salubritate = await cat('Salubritate'), vandalism = await cat('Vandalism');
    const added = await call('POST', `/api/admin/categories/${salubritate.id}/subcategories`, admin.cookie, { name: 'Test Gunoi pe stradă' });
    expect(added.statusCode).toBe(201);
    expect(added.json()).toMatchObject({ name: 'Test Gunoi pe stradă', hidden: false, count: 0 });
    // the same name in another category is fine
    expect((await call('POST', `/api/admin/categories/${vandalism.id}/subcategories`, admin.cookie, { name: 'Test Gunoi pe stradă' })).statusCode).toBe(201);
    const dup = await call('POST', `/api/admin/categories/${salubritate.id}/subcategories`, admin.cookie, { name: 'test gunoi pe strada' });
    expect(dup.statusCode).toBe(409);
    expect(dup.json()).toMatchObject({ code: 'name_taken', existing: 'Test Gunoi pe stradă' });
    const id = added.json().id as number;
    expect((await call('PATCH', `/api/admin/subcategories/${id}`, admin.cookie, { name: 'Test Gunoi' })).json()).toMatchObject({ id, name: 'Test Gunoi' });
    expect((await call('PATCH', `/api/admin/subcategories/${id}`, admin.cookie, { name: 'Pubele neridicate' })).statusCode).toBe(409);
    expect((await call('PATCH', `/api/admin/subcategories/${id}`, admin.cookie, { name: ' ' })).statusCode).toBe(400);
    expect((await call('POST', '/api/admin/categories/999999/subcategories', admin.cookie, { name: 'Test q' })).statusCode).toBe(404);
  });
});

describe('hidden from reporting, or deleted (D-021 (3), Q-038)', () => {
  test('a hidden category and its subcategories leave the report form, but not the filters; showing it again brings it back', async () => {
    const c = await cat('Animale pe domeniu public');
    const res = await call('PATCH', `/api/admin/categories/${c.id}`, admin.cookie, { hidden: true });
    expect(res.json()).toMatchObject({ hidden: true });
    const form = (await call('GET', '/api/categories?raportare=1')).json() as { id: number }[];
    expect(form).toHaveLength(13);
    expect(form.some(x => x.id === c.id)).toBe(false);
    expect((await call('GET', '/api/subcategories?raportare=1')).json()).toHaveLength(50);
    expect((await call('GET', '/api/categories')).json()).toHaveLength(14); // the filters and the statistics keep it
    expect((await call('GET', '/api/subcategories')).json()).toHaveLength(53);
    expect((await call('PATCH', `/api/admin/categories/${c.id}`, admin.cookie, { hidden: false })).json()).toMatchObject({ hidden: false });
    expect((await call('GET', '/api/categories?raportare=1')).json()).toHaveLength(14);
  });

  test('a hidden subcategory leaves the form, and a new report in it is refused', async () => {
    const c = await cat('Străzi și iluminat');
    const groapa = c.subcategories.find(s => s.name === 'Groapă')!;
    const pin = { lat: 45.81628, lon: 24.13156 };
    expect(await reportContext(db, groapa.id, pin)).toBeDefined();
    expect((await call('PATCH', `/api/admin/subcategories/${groapa.id}`, admin.cookie, { hidden: true })).json()).toMatchObject({ hidden: true });
    expect((await call('GET', '/api/subcategories?raportare=1')).json()).toHaveLength(52);
    expect(await reportContext(db, groapa.id, pin)).toBeUndefined();
    await call('PATCH', `/api/admin/subcategories/${groapa.id}`, admin.cookie, { hidden: false });
    expect(await reportContext(db, groapa.id, pin)).toBeDefined();
    // the same for a hidden category
    await call('PATCH', `/api/admin/categories/${c.id}`, admin.cookie, { hidden: true });
    expect(await reportContext(db, groapa.id, pin)).toBeUndefined();
  });

  test('a hidden category keeps its sesizări on the public list and in the filters', async () => {
    const id = await sesizare('Groapă', 'noua', '2026-12-02');
    const c = await cat('Străzi și iluminat');
    await call('PATCH', `/api/admin/categories/${c.id}`, admin.cookie, { hidden: true });
    expect((await call('GET', `/api/sesizari/${id}`, null)).statusCode).toBe(200);
    expect((await call('GET', `/api/sesizari?categorie=${c.id}`, null)).json().items).toHaveLength(1);
  });

  test('a category without sesizări is deleted with its subcategories', async () => {
    const created = (await call('POST', '/api/admin/categories', admin.cookie, { name: 'Test Goală', slaDays: 5, subcategory: 'Test Una' })).json() as Cat;
    expect((await call('DELETE', `/api/admin/categories/${created.id}`)).statusCode).toBe(204);
    expect(await categories()).toHaveLength(14);
    expect((await client.query("SELECT 1 FROM subcategories WHERE name = 'Test Una'")).rowCount).toBe(0);
    expect((await call('DELETE', `/api/admin/categories/${created.id}`)).statusCode).toBe(404);
  });

  test('a category with a sesizare, even a merged one, is not deleted: 409 has_sesizari, and everything stays', async () => {
    await sesizare('Pubele neridicate', 'fuzionata', '2026-12-02');
    const c = await cat('Salubritate');
    const res = await call('DELETE', `/api/admin/categories/${c.id}`);
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'has_sesizari' });
    expect((await cat('Salubritate')).subcategories).toHaveLength(4);
  });

  test('a subcategory is deleted only without sesizări and when it is not the only one of its category', async () => {
    await sesizare('Pubele neridicate', 'noua', '2026-12-02');
    const c = await cat('Salubritate');
    const used = c.subcategories.find(s => s.name === 'Pubele neridicate')!, free = c.subcategories.find(s => s.name === 'Stradă murdară')!;
    const refused = await call('DELETE', `/api/admin/subcategories/${used.id}`);
    expect(refused.statusCode).toBe(409);
    expect(refused.json()).toMatchObject({ code: 'has_sesizari' });
    expect((await call('DELETE', `/api/admin/subcategories/${free.id}`)).statusCode).toBe(204);
    await client.query('INSERT INTO subcategories (id, category_id, name) OVERRIDING SYSTEM VALUE VALUES ($1, $2, $3)', [free.id, c.id, free.name]); // put back, for the other files

    const solo = (await call('POST', '/api/admin/categories', admin.cookie, { name: 'Test Solo', slaDays: 5, subcategory: 'Test Singura' })).json() as Cat;
    const only = await call('DELETE', `/api/admin/subcategories/${solo.subcategories[0]!.id}`);
    expect(only.statusCode).toBe(409);
    expect(only.json()).toMatchObject({ code: 'only_subcategory' });
    expect((await call('DELETE', '/api/admin/subcategories/999999')).statusCode).toBe(404);
  });
});

type User = { id: number; name: string; email: string; role: string; confirmed: boolean; registeredAt: string; votes: number; follows: number; you: boolean };
const users = async (cookie = admin.cookie) => (await call('GET', '/api/admin/users', cookie)).json() as User[];

describe('GET /api/admin/users (DS-013, Q-042)', () => {
  test('every account, newest registration first, with its role, its state, its votes and follows, and which one is yours', async () => {
    await client.query("UPDATE users SET created_at = '2026-11-01T08:00:00Z' WHERE email = 'ana@adminapi.test'");
    await client.query("UPDATE users SET created_at = '2026-11-20T08:00:00Z' WHERE email = 'ion@adminapi.test'");
    const s = await sesizare('Groapă', 'noua', '2026-12-02');
    await client.query('INSERT INTO votes (sesizare_id, user_id) VALUES ($1, $2)', [s, ion.id]);
    await client.query('INSERT INTO follows (sesizare_id, user_id) VALUES ($1, $2)', [s, ion.id]);
    const list = await users();
    const times = list.map(u => Date.parse(u.registeredAt));
    expect(times).toEqual([...times].sort((a, b) => b - a));
    expect(list.length).toBeGreaterThanOrEqual(6);
    expect(list.find(u => u.id === ion.id)).toEqual({ id: ion.id, name: 'Ion M.', email: 'ion@adminapi.test', role: 'cetatean', confirmed: true,
      registeredAt: '2026-11-20T08:00:00.000Z', votes: 1, follows: 1, you: false });
    expect(list.find(u => u.id === nou.id)).toMatchObject({ confirmed: false });
    expect(list.filter(u => u.you).map(u => u.id)).toEqual([admin.id]);
    expect(JSON.stringify(list)).not.toMatch(/password|hash/i);
  });
});

describe('PUT /api/admin/users/:id/role (D-021 (4), D-022, Q-039, Q-041)', () => {
  const role = (id: number, to: string, cookie = admin.cookie) => call('PUT', `/api/admin/users/${id}/role`, cookie, { role: to });
  const roleOf = async (id: number) => (await client.query('SELECT role FROM users WHERE id = $1', [id])).rows[0].role as string;

  test('a Cetățean becomes Operator; their votes are not deleted and stop counting; the new role works at once', async () => {
    const s = await sesizare('Groapă', 'noua', '2026-12-02', ana.id);
    await client.query('INSERT INTO votes (sesizare_id, user_id) VALUES ($1, $2)', [s, ion.id]);
    expect((await call('GET', `/api/sesizari/${s}`, null)).json().votes).toBe(1);
    expect((await call('GET', '/api/triage', ion.cookie)).statusCode).toBe(403);
    const res = await role(ion.id, 'operator');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ id: ion.id, role: 'operator', votes: 1 });
    expect((await client.query('SELECT 1 FROM votes WHERE user_id = $1', [ion.id])).rowCount).toBe(1);
    expect((await call('GET', `/api/sesizari/${s}`, null)).json().votes).toBe(0);
    expect((await call('GET', '/api/triage', ion.cookie)).statusCode).toBe(200);
    // back to Cetățean: the vote counts again
    expect((await role(ion.id, 'cetatean')).json()).toMatchObject({ role: 'cetatean' });
    expect((await call('GET', `/api/sesizari/${s}`, null)).json().votes).toBe(1);
  });

  test('an Operator becomes Admin and opens the admin API; an Admin may demote another Admin', async () => {
    expect((await role(operator.id, 'admin')).statusCode).toBe(200);
    expect((await call('GET', '/api/admin/categories', operator.cookie)).statusCode).toBe(200);
    expect((await role(operator.id, 'operator')).statusCode).toBe(200);
    expect((await call('GET', '/api/admin/categories', operator.cookie)).statusCode).toBe(403);
  });

  test('an Admin cannot change their own role, whatever the role', async () => {
    for (const to of ['cetatean', 'operator', 'admin']) {
      const res = await role(admin.id, to);
      expect(res.statusCode).toBe(403);
      expect(res.json()).toMatchObject({ code: 'own_role' });
    }
    expect(await roleOf(admin.id)).toBe('admin');
  });

  test('an unconfirmed account does not change role', async () => {
    const res = await role(nou.id, 'operator');
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'account_unconfirmed' });
    expect(await roleOf(nou.id)).toBe('cetatean');
  });

  test('the same role again changes nothing and is not an error; an unknown account is a 404; an unknown role a 400', async () => {
    expect((await role(ana.id, 'cetatean')).statusCode).toBe(200);
    expect((await role(999999, 'operator')).statusCode).toBe(404);
    expect((await role(ana.id, 'superadmin')).statusCode).toBe(400);
    expect((await call('PUT', `/api/admin/users/${ana.id}/role`, admin.cookie, {})).statusCode).toBe(400);
    expect(await roleOf(ana.id)).toBe('cetatean');
  });

  test('two Admins demoting each other at once leave one: the second is refused (409 last_admin, or 403 when its session already says Operator)', async () => {
    const [a, b] = await Promise.all([role(admin2.id, 'operator', admin.cookie), role(admin.id, 'operator', admin2.cookie)]);
    expect(a.statusCode === 200 || b.statusCode === 200).toBe(true);
    expect([a.statusCode, b.statusCode].filter(c => c === 200)).toHaveLength(1);
    expect([a, b].find(r => r.statusCode !== 200)!.statusCode).toBeGreaterThanOrEqual(403);
    expect((await client.query("SELECT count(*)::int AS n FROM users WHERE role = 'admin'")).rows[0].n).toBe(1);
    await client.query("UPDATE users SET role = 'admin' WHERE id = ANY($1)", [[admin.id, admin2.id]]);
  });

  test('the last Admin is not demoted: with one Admin left, the change is refused and the role stays', async () => {
    await client.query("UPDATE users SET role = 'operator' WHERE id = $1", [admin.id]);
    const c = await db.connect();
    try {
      await c.query('BEGIN');
      expect(await setRole(c, operator.id, admin2.id, 'operator')).toEqual({ refused: 'last_admin' });
      await c.query('ROLLBACK');
    } finally { c.release(); await client.query("UPDATE users SET role = 'admin' WHERE id = $1", [admin.id]); }
    expect((await client.query('SELECT role FROM users WHERE id = $1', [admin2.id])).rows[0].role).toBe('admin');
  });
});
