// The answers of the API in the screenshots (fixtures.ts): the 22 field sesizări of Field.md, as the seed writes them.
import { expect, test } from 'vitest';
import { FIXED_NOW, apiAnswer, type SessionMode } from './fixtures.js';

const json = (path: string, mode: Parameters<typeof apiAnswer>[1] = 'date') => {
  const a = apiAnswer(new URL(path, 'http://x'), mode);
  return a && 'status' in a ? a as { status: number; json: unknown } : null;
};

test('the list holds the 22 sesizări of Field.md, newest first, nouă, with the author\'s vote', () => {
  const a = json('/api/sesizari')!;
  expect(a.status).toBe(200);
  const { total, items } = a.json as { total: number; items: { id: number; status: string; votes: number }[] };
  expect(total).toBe(22);
  expect(items.map(i => i.id)).toEqual([23, 22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 5, 4, 3, 2, 1]);
  expect(new Set(items.map(i => i.status))).toEqual(new Set(['noua']));
  expect(items.every(i => i.votes === 1)).toBe(true);
  expect(FIXED_NOW.toISOString()).toBe('2026-11-25T10:00:00.000Z');
});

test('the detail of a field sesizare, and a 404 for #6 (outside the area, not in the seed)', () => {
  expect(json('/api/sesizari/9')!.json).toMatchObject({ id: 9, author: 'Denisa N.', street: expect.any(String) });
  expect(json('/api/sesizari/6')!.status).toBe(404);
});

test('the categories come from the migration, by SLA then id', () => {
  const cats = json('/api/categories')!.json as { slaDays: number }[];
  expect(cats).toHaveLength(14);
  expect(cats.map(c => c.slaDays)).toEqual([...cats.map(c => c.slaDays)].sort((a, b) => a - b));
});

test('the states: empty, error, loading (no answer), long text', () => {
  expect((json('/api/sesizari', 'gol')!.json as { items: unknown[] }).items).toEqual([]);
  expect(json('/api/sesizari', 'eroare')!.status).toBe(500);
  expect(json('/api/sesizari/9', 'eroare')!.status).toBe(500);
  expect(apiAnswer(new URL('/api/sesizari', 'http://x'), 'incarcare')).toBeNull();
  const long = json('/api/sesizari', 'lung')!.json as { total: number; items: { title: string }[] };
  expect(long.total).toBe(128);
  expect(Math.max(...long.items.map(i => i.title.length))).toBeGreaterThan(100);
});

test('the area without any sesizare: the list and its total are empty (Q-053)', () => {
  expect(json('/api/sesizari', 'nimic')!.json).toEqual({ total: 0, items: [] });
});

test('photos come from the mocks\' EXIF-free JPEGs', () => {
  const a = apiAnswer(new URL('/api/sesizari/9/photo/thumb', 'http://x'), 'date');
  expect(a && 'file' in a && a.file).toMatch(/mocks\/photos\/sesizare_09\.jpg$/);
});

// Bucata 8: /api/auth in the screenshots. The answer follows what the state types (the email, the password, the token),
// so every state of DS-007 and DS-008 is reached by its steps without a server (PATTERN-007).
const auth = (path: string, init: { method?: string; body?: object; session?: SessionMode } = {}) =>
  apiAnswer(new URL(path, 'http://x'), 'date', { method: init.method ?? 'POST', body: (init.body ?? {}) as Record<string, unknown>, session: init.session ?? 'vizitator' });

test('GET /api/auth/me answers the session of the state', () => {
  expect(auth('/api/auth/me', { method: 'GET' })).toEqual({ status: 200, json: { user: null } });
  expect(auth('/api/auth/me', { method: 'GET', session: 'cetatean' })).toMatchObject({ json: { user: { name: 'Ana Popescu', confirmed: true } } });
  expect(auth('/api/auth/me', { method: 'GET', session: 'neconfirmat' })).toMatchObject({ json: { user: { confirmed: false } } });
});

test('sign-in: a wrong password, too many attempts, a connection error, a request that never answers, or the account', () => {
  expect(auth('/api/auth/login', { body: { email: 'gresit@exemplu.ro' } })).toMatchObject({ status: 401, json: { code: 'wrong_credentials' } });
  expect(auth('/api/auth/login', { body: { email: 'blocat@exemplu.ro' } })).toMatchObject({ status: 429, json: { code: 'too_many_attempts' } });
  expect(auth('/api/auth/login', { body: { email: 'eroare@exemplu.ro' } })).toMatchObject({ status: 500 });
  expect(auth('/api/auth/login', { body: { email: 'incarcare@exemplu.ro' } })).toBeNull();
  expect(auth('/api/auth/login', { body: { email: 'ana.popescu@exemplu.ro' } })).toMatchObject({ status: 200, json: { user: { confirmed: true } } });
  expect(auth('/api/auth/login', { body: { email: 'neconfirmat@exemplu.ro' } })).toMatchObject({ status: 200, json: { user: { confirmed: false } } });
});

test('registration: an address already used, a very common password, or a new unconfirmed account with the address typed', () => {
  expect(auth('/api/auth/register', { body: { email: 'folosit@exemplu.ro', password: 'parola-exemplu' } })).toMatchObject({ status: 409, json: { code: 'email_used' } });
  expect(auth('/api/auth/register', { body: { email: 'a@exemplu.ro', password: '12345678' } })).toMatchObject({ status: 400, json: { code: 'password_common' } });
  expect(auth('/api/auth/register', { body: { name: 'Ana Popescu', email: 'lung@exemplu.ro', password: 'parola-exemplu' } }))
    .toMatchObject({ status: 201, json: { user: { email: 'lung@exemplu.ro', confirmed: false } } });
});

test('the links: a token that starts with "expirat" has expired; the others work', () => {
  expect(auth('/api/auth/confirm', { body: { token: 'expirat' } })).toMatchObject({ status: 410 });
  expect(auth('/api/auth/confirm', { body: { token: 'bun' } })).toMatchObject({ status: 200 });
  expect(auth('/api/auth/reset/expirat', { method: 'GET' })).toMatchObject({ status: 410 });
  expect(auth('/api/auth/reset/bun', { method: 'GET' })).toMatchObject({ status: 200, json: { email: 'ana.popescu@exemplu.ro' } });
  expect(auth('/api/auth/reset', { body: { token: 'bun', password: '12345678' } })).toMatchObject({ status: 400, json: { code: 'password_common' } });
  expect(auth('/api/auth/reset', { body: { token: 'bun', password: 'parola-noua' } })).toEqual({ status: 204 });
  expect(auth('/api/auth/reset/request', { body: { email: 'ana.popescu@exemplu.ro' } })).toEqual({ status: 204 });
  expect(auth('/api/auth/confirm/resend')).toEqual({ status: 204 });
  expect(auth('/api/auth/email', { body: { email: 'curand@exemplu.ro' } })).toMatchObject({ status: 429, json: { code: 'too_soon' } });
  expect(auth('/api/auth/email', { body: { email: 'ana.p@exemplu.ro' } })).toMatchObject({ status: 200, json: { user: { email: 'ana.p@exemplu.ro' } } });
});

// Bucata 9b: reporting on DS-003. The answers follow what the steps of a state send, as the account forms do (PATTERN-007).
test('the subcategories come from the migration, in its order, each with its category', () => {
  const subs = json('/api/subcategories')!.json as { id: number; categoryId: number; name: string }[];
  expect(subs[0]).toEqual({ id: 1, categoryId: 1, name: 'Câine agresiv' });
  expect(subs.map(s => s.id)).toEqual(subs.map((_, k) => k + 1));
  expect(subs.some(s => s.name === 'Groapă')).toBe(true);
});

test('an upload answers its preview and the GPS of the example photo, on Strada Oslo (the mock\'s duplicate pin)', () => {
  const a = auth('/api/uploads', { session: 'cetatean' }) as { status: number; json: { id: number; preview: string; gps: unknown } };
  expect(a.status).toBe(201);
  expect(a.json.preview).toMatch(/^data:image\/jpeg;base64,\/9j\//);
  expect(a.json.gps).toEqual({ lat: 45.81445, lon: 24.13315 });
});

test('the duplicates near a pin: same category, strictly under 50 m, the nearest first (D-030)', () => {
  const subs = json('/api/subcategories')!.json as { categoryId: number; name: string }[];
  const strazi = subs.find(s => s.name === 'Groapă')!.categoryId;
  const d = json(`/api/sesizari/duplicate?lat=45.81445&lon=24.13315&categorie=${strazi}`)!.json as { items: { id: number; distance: number }[] };
  expect(d.items.map(i => i.id)).toEqual([13, 12]);
  expect(d.items[0]!.distance).toBeLessThan(d.items[1]!.distance);
  expect(d.items.every(i => i.distance < 50)).toBe(true);
  expect((json(`/api/sesizari/duplicate?lat=45.81445&lon=24.13315&categorie=${strazi === 1 ? 2 : 1}`)!.json as { items: unknown[] }).items).toEqual([]);
});

test('the upload never answers in the loading mode (the progress of the photo on DS-003)', () => {
  expect(apiAnswer(new URL('/api/uploads', 'http://x'), 'incarcare', { method: 'POST', body: {}, session: 'cetatean' })).toBeNull();
});

test('a report: the new sesizare #25; a title starting with "eroare", "limita" or "incarcare" reaches the error, the D-006 limit or the sending state', () => {
  const body = { uploadId: 1, lat: 45.81445, lon: 24.13315, subcategoryId: 40, title: 'Groapă pe carosabil', description: 'Groapă adâncă pe carosabil.',
    street: 'Strada Oslo', reper: null, anonymous: false };
  expect(auth('/api/sesizari', { session: 'cetatean', body })).toMatchObject({ status: 201,
    json: { id: 25, title: 'Groapă pe carosabil', street: 'Strada Oslo', status: 'noua', votes: 1, category: 'Străzi și iluminat', subcategory: 'Groapă' } });
  expect(auth('/api/sesizari', { session: 'cetatean', body: { ...body, title: 'eroare de rețea' } })).toMatchObject({ status: 500 });
  expect(auth('/api/sesizari', { session: 'cetatean', body: { ...body, title: 'limita atinsă' } })).toMatchObject({ status: 429, json: { code: 'too_many_requests' } });
  expect(auth('/api/sesizari', { session: 'cetatean', body: { ...body, title: 'incarcare lungă' } })).toBeNull();
});

test('an operator session, for the views a work account sees differently (D-022)', () => {
  expect(auth('/api/auth/me', { method: 'GET', session: 'operator' })).toMatchObject({ json: { user: { role: 'operator', confirmed: true } } });
});
