// The answers of the API in the screenshots (fixtures.ts): the 22 field sesizări of Field.md, as the seed writes them.
import { beforeEach, describe, expect, test } from 'vitest';
import { FIXED_NOW, apiAnswer, resetAdmin, type SessionMode } from './fixtures.js';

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

// Bucata 10b: the vote, follow and comments of DS-002 in the screenshots. The viewer follows the session; the answers follow
// the sesizare (#10 fails, #12 is over the vote limit) or the comment's text ("eroare", "limita", "unita"), as DS-003 follows its title.
const engage = (path: string, method: string, session: SessionMode = 'cetatean', body: object = {}) =>
  apiAnswer(new URL(path, 'http://x'), 'date', { method, body: body as Record<string, unknown>, session }) as { status: number; json: unknown };

test('the detail carries the viewer of the session: none for a vizitator; #4 is the Cetățean\'s own sesizare (Q-016)', () => {
  expect(engage('/api/sesizari/9', 'GET', 'vizitator').json).toMatchObject({ viewer: null, comments: [] });
  expect(engage('/api/sesizari/9', 'GET').json).toMatchObject({ viewer: { voted: false, following: false, author: false } });
  expect(engage('/api/sesizari/9', 'GET', 'neconfirmat').json).toMatchObject({ viewer: { voted: false, following: false, author: false } });
  expect(engage('/api/sesizari/9', 'GET', 'operator').json).toMatchObject({ viewer: { voted: false, following: false, author: false } });
  expect(engage('/api/sesizari/4', 'GET').json).toMatchObject({ author: 'Ana P.', viewer: { voted: true, following: true, author: true } });
  expect(engage('/api/sesizari/4', 'GET', 'vizitator').json).toMatchObject({ author: 'Ana P.', viewer: null });
  expect(engage('/api/sesizari/4', 'GET', 'operator').json).toMatchObject({ viewer: { author: false } });
});

test('a vote and a follow: the state after it; #10 fails with a 500, a vote on #12 is over the D-006 limit', () => {
  expect(engage('/api/sesizari/9/vote', 'PUT')).toEqual({ status: 200, json: { votes: 2, voted: true } });
  expect(engage('/api/sesizari/9/vote', 'DELETE')).toEqual({ status: 200, json: { votes: 1, voted: false } });
  expect(engage('/api/sesizari/9/follow', 'PUT')).toEqual({ status: 200, json: { following: true } });
  expect(engage('/api/sesizari/9/follow', 'DELETE')).toEqual({ status: 200, json: { following: false } });
  expect(engage('/api/sesizari/10/vote', 'PUT').status).toBe(500);
  expect(engage('/api/sesizari/10/follow', 'PUT').status).toBe(500);
  expect(engage('/api/sesizari/12/vote', 'PUT')).toMatchObject({ status: 429, json: { code: 'too_many_requests' } });
});

test('a comment: published with the name (or "Operator", Q-064); "eroare", "limita" and "unita" reach the failure, the limit and a refusal', () => {
  expect(engage('/api/sesizari/9/comments', 'POST', 'cetatean', { text: 'Și eu am observat.' })).toEqual({ status: 201,
    json: { id: 1, author: 'Ana Popescu', byOperator: false, text: 'Și eu am observat.', createdAt: FIXED_NOW.toISOString() } });
  expect(engage('/api/sesizari/9/comments', 'POST', 'operator', { text: 'Am verificat.' })).toMatchObject({ json: { author: 'Operator', byOperator: true } });
  expect(engage('/api/sesizari/9/comments', 'POST', 'cetatean', { text: 'eroare de rețea' }).status).toBe(500);
  expect(engage('/api/sesizari/9/comments', 'POST', 'cetatean', { text: 'limita atinsă' })).toMatchObject({ status: 429, json: { code: 'too_many_requests' } });
  expect(engage('/api/sesizari/9/comments', 'POST', 'cetatean', { text: 'unita între timp' })).toMatchObject({ status: 409, json: { code: 'merged' } });
});

test('the long state has 15 comments on #17, oldest first, one of them long', () => {
  const d = json('/api/sesizari/17', 'lung')!.json as { comments: { createdAt: string; text: string; author: string }[] };
  expect(d.comments).toHaveLength(15);
  expect(d.comments.map(c => c.createdAt)).toEqual([...d.comments.map(c => c.createdAt)].sort());
  expect(Math.max(...d.comments.map(c => c.text.length))).toBeGreaterThan(150);
  expect(d.comments.some(c => c.author === 'Operator')).toBe(true);
});

// Bucata 11b: the triage in the screenshots. A few sesizări carry example statuses and steps (DS-002, DS-004, DS-011) on their
// detail and in the queue; the map's list stays as the seed writes it (nouă).
const req = (path: string, init: { method?: string; body?: object; session?: SessionMode } = {}, mode: Parameters<typeof apiAnswer>[1] = 'date') =>
  apiAnswer(new URL(path, 'http://x'), mode, { method: init.method ?? 'GET', body: (init.body ?? {}) as Record<string, unknown>, session: init.session ?? 'operator' }) as
    { status: number; json: any } | { file: string } | null;

test('the queue: the open sesizări by SLA, with the summary; filters by status, category and street; only for staff', () => {
  const q = req('/api/triage') as { status: number; json: { open: number; late: number; items: { id: number; status: string; termen: unknown }[] } };
  expect(q.status).toBe(200);
  expect(q.json.items.every(i => ['noua', 'confirmata', 'in-lucru'].includes(i.status))).toBe(true);
  expect(q.json.open).toBe(q.json.items.length);
  expect(q.json.late).toBeGreaterThan(0);
  const closed = (req('/api/triage?status=rezolvata&status=respinsa') as { json: { items: { id: number }[] } }).json.items.map(i => i.id);
  expect(closed.sort()).toEqual([20, 22]);
  const oslo = (req('/api/triage?strada=Strada+Oslo') as { json: { items: { street: string }[] } }).json.items;
  expect(oslo.length).toBeGreaterThan(0);
  expect(oslo.every(i => i.street === 'Strada Oslo')).toBe(true);
  expect((req('/api/triage', { session: 'cetatean' }) as { status: number }).status).toBe(403);
  expect((req('/api/triage', {}, 'gol') as { json: { items: unknown[]; open: number } }).json).toMatchObject({ items: [] });
  expect((req('/api/triage', {}, 'nimic') as { json: unknown }).json).toEqual({ open: 0, late: 0, items: [] });
});

test('the detail of an example sesizare carries its steps; an Operator also gets the followers and the SLA', () => {
  const d = (req('/api/sesizari/18') as { json: any }).json;
  expect(d.status).toBe('confirmata');
  expect(d.history.map((c: { to: string }) => c.to)).toEqual(['confirmata', 'in-lucru', 'rezolvata', 'confirmata']);
  expect(d.history.at(-1)).toMatchObject({ from: 'rezolvata', reason: expect.any(String) });
  expect(d.triage).toEqual({ followers: expect.any(Number), slaDays: expect.any(Number) });
  expect((req('/api/sesizari/18', { session: 'vizitator' }) as { json: any }).json.triage).toBeNull();
  const photo = req('/api/sesizari/20/status/3/photo/large');
  expect(photo && 'file' in photo && photo.file).toMatch(/mocks\/photos\/large\/sesizare_20\.jpg$/);
});

test('a status change: saved, stale (#21, Q-072), failed or never answered, by the reason typed', () => {
  const post = (id: number, body: object) => req(`/api/sesizari/${id}/status`, { method: 'POST', body });
  expect(post(9, { from: 'noua', to: 'confirmata' })).toMatchObject({ status: 200, json: { id: 9, status: 'confirmata' } });
  expect(post(21, { from: 'noua', to: 'confirmata' })).toMatchObject({ status: 409, json: { code: 'stale_status', status: 'confirmata' } });
  expect(post(9, { from: 'noua', to: 'respinsa', reason: 'eroare: nu e în cartier' })).toMatchObject({ status: 500 });
  expect(post(9, { from: 'noua', to: 'respinsa', reason: 'incarcare: nu e în cartier' })).toBeNull();
});

// Bucata 12: the merge and unmerge of DS-012 in the screenshots
test('the possible duplicates of #14 are #17 (12 m) and #15 (38 m); the queue marks them with the closest (D-005, D-030)', () => {
  expect(req('/api/sesizari/14/duplicates')).toMatchObject({ status: 200, json: { items: [{ id: 17, distance: 12 }, { id: 15, distance: 38 }] } });
  expect((req('/api/sesizari/16/duplicates') as { json: { items: unknown[] } }).json.items).toEqual([]);
  expect((req('/api/triage') as { json: { duplicates: Record<number, number> } }).json.duplicates).toMatchObject({ 14: 17, 15: 14, 17: 14, 1: 13, 13: 1 });
  expect((req('/api/sesizari/14/duplicates', { session: 'cetatean' }) as { status: number }).status).toBe(403);
});

test('the preview of a pair counts the common account once; a pair that is no duplicate is refused', () => {
  const p = (req('/api/sesizari/14/merge-preview?cu=15') as { json: any }).json;
  expect(p.distance).toBe(38);
  expect(p.effects[14]).toMatchObject({ votes: 1, commonVotes: 1 });
  expect(req('/api/sesizari/14/merge-preview?cu=16')).toMatchObject({ status: 400, json: { code: 'not_duplicates' } });
});

test('merging: #15 was merged meanwhile (conflict), #17 fails, #13 never answers, others work; the unmerge is in the "unite" mode', () => {
  const post = (id: number, path = 'merge', body: object = { into: 14 }) => req(`/api/sesizari/${id}/${path}`, { method: 'POST', body });
  expect(post(15)).toMatchObject({ status: 409, json: { code: 'already_merged', mergedInto: 17 } });
  expect(post(17)).toMatchObject({ status: 500 });
  expect(post(13)).toBeNull();
  expect(post(14, 'merge', { into: 17 })).toMatchObject({ status: 200, json: { id: 17, merges: [{ id: 14 }] } });
  expect(req('/api/sesizari/1/unmerge-preview')).toMatchObject({ status: 409, json: { code: 'not_merged' } });
  const unite = (path: string) => req(path, {}, 'unite') as { json: any };
  expect(unite('/api/sesizari/1').json).toMatchObject({ status: 'fuzionata', mergedInto: 13, termen: null });
  expect(unite('/api/sesizari/13').json).toMatchObject({ merges: [{ id: 1 }], comments: [{ from: 1 }] });
  expect(unite('/api/sesizari/1/unmerge-preview').json).toMatchObject({ secondary: { id: 1, status: 'noua' }, primary: { id: 13 } });
});

// Bucata 16: DS-005
test('the statistics are computed from the sesizări, not written: the mock\'s example statuses', () => {
  const t = (json('/api/statistics')!.json as { today: string; total: { n: number; resolved: number; timed: number; avg: number; inTime: number; over: number } });
  expect(t.today).toBe('2026-11-25');
  expect(t.total).toMatchObject({ n: 22, resolved: 2, timed: 2, avg: 6, inTime: 0 }); // #18 and #20: 15 → 23 Nov = 6 working days, over their termen
  expect(json('/api/statistics', 'nimic')!.json).toMatchObject({ total: { n: 0, avg: null } });
  expect((json('/api/statistics', 'lung')!.json as { total: { n: number } }).total.n).toBe(22 * 57);
});

// Bucata 15: /api/admin answers the admin screens (DS-006, DS-013) with a model that follows what a state sends
describe('the admin fixtures (DS-006, DS-013)', () => {
  const call = (path: string, session: SessionMode = 'admin', method = 'GET', body: Record<string, unknown> = {}, mode: Parameters<typeof apiAnswer>[1] = 'date') => {
    const a = apiAnswer(new URL(path, 'http://x'), mode, { method, body, session });
    return a && 'status' in a ? a as { status: number; json?: any } : null;
  };
  beforeEach(() => resetAdmin());

  test('only an Admin is answered: 401 for a vizitator, 403 for the others', () => {
    expect(call('/api/admin/categories', 'vizitator')!.status).toBe(401);
    for (const s of ['cetatean', 'neconfirmat', 'operator'] as const) expect(call('/api/admin/users', s)!.status).toBe(403);
  });

  test('the 14 categories by SLA, with the field sesizări as counts; the open ones are the mock\'s example statuses', () => {
    const list = call('/api/admin/categories')!.json as { name: string; slaDays: number; count: number; open: number; subcategories: unknown[] }[];
    expect(list).toHaveLength(14);
    expect(list.map(c => c.slaDays)).toEqual([...list.map(c => c.slaDays)].sort((a, b) => a - b));
    expect(list.reduce((n, c) => n + c.count, 0)).toBe(22);
    expect(list.reduce((n, c) => n + c.subcategories.length, 0)).toBe(53);
    expect(list.find(c => c.name === 'Fumat în spații interzise')!.count).toBe(0);
    resetAdmin(); // the model is built once per page, in the mode of its first request
    expect(call('/api/admin/categories', 'admin', 'GET', {}, 'nimic')!.json.every((c: { count: number }) => c.count === 0)).toBe(true);
  });

  test('a change is kept for the next request: SLA, name, hidden, a new category, a delete', () => {
    const list = () => call('/api/admin/categories')!.json as { id: number; name: string; slaDays: number; hidden: boolean; count: number }[];
    const street = list().find(c => c.name === 'Străzi și iluminat')!;
    expect(call(`/api/admin/categories/${street.id}`, 'admin', 'PATCH', { slaDays: 20 })!.status).toBe(200);
    expect(list().find(c => c.id === street.id)!.slaDays).toBe(20);
    expect(call(`/api/admin/categories/${street.id}`, 'admin', 'PATCH', { slaDays: 300 })!.json.code).toBe('invalid_sla');
    expect(call(`/api/admin/categories/${street.id}`, 'admin', 'PATCH', { slaDays: 99 })!.status).toBe(500);
    expect(call(`/api/admin/categories/${street.id}`, 'admin', 'PATCH', { name: 'salubritate' })!.json).toMatchObject({ code: 'name_taken', existing: 'Salubritate' });
    expect(call(`/api/admin/categories/${street.id}`, 'admin', 'PATCH', { hidden: true })!.json.hidden).toBe(true);
    expect(call('/api/admin/categories', 'admin', 'POST', { name: 'Panouri publicitare', slaDays: 10, subcategory: 'Panou căzut' })!.status).toBe(201);
    expect(list().some(c => c.name === 'Panouri publicitare')).toBe(true);
    expect(call(`/api/admin/categories/${street.id}`, 'admin', 'DELETE')!.json.code).toBe('has_sesizari');
    const empty = list().find(c => c.name === 'Fumat în spații interzise')!;
    expect(call(`/api/admin/categories/${empty.id}`, 'admin', 'DELETE')!.status).toBe(204);
    expect(list().some(c => c.id === empty.id)).toBe(false);
  });

  test('the accounts, newest first; a role change follows the rules of the server', () => {
    const users = () => call('/api/admin/users')!.json as { id: number; name: string; role: string; you: boolean; registeredAt: string }[];
    expect(users()).toHaveLength(8);
    expect(users().map(u => u.registeredAt)).toEqual([...users().map(u => u.registeredAt)].sort().reverse());
    const denisa = users().find(u => u.name === 'Denisa N.')!;
    expect(call(`/api/admin/users/${denisa.id}/role`, 'admin', 'PUT', { role: 'operator' })!.json.role).toBe('operator');
    expect(users().find(u => u.id === denisa.id)!.role).toBe('operator');
    expect(call(`/api/admin/users/${users().find(u => u.you)!.id}/role`, 'admin', 'PUT', { role: 'operator' })!.json.code).toBe('own_role');
    expect(call(`/api/admin/users/${users().find(u => u.name === 'Andrei C.')!.id}/role`, 'admin', 'PUT', { role: 'operator' })!.json.code).toBe('account_unconfirmed');
    expect(call(`/api/admin/users/${users().find(u => u.name === 'Mihai P.')!.id}/role`, 'admin', 'PUT', { role: 'operator' })!.status).toBe(500);
    expect(call(`/api/admin/users/${users().find(u => u.name === 'Cristina D.')!.id}/role`, 'admin', 'PUT', { role: 'operator' })).toBeNull();
    resetAdmin();
    expect(call('/api/admin/users', 'admin', 'GET', {}, 'solo')!.json.filter((u: { role: string }) => u.role === 'admin')).toHaveLength(1);
    resetAdmin();
    expect(call('/api/admin/users', 'admin', 'GET', {}, 'nimic')!.json).toHaveLength(1);
  });

  test('the session of an Admin is the Admin account of the screens, and the loading and error modes follow the mode', () => {
    expect(call('/api/auth/me', 'admin')!.json.user).toMatchObject({ role: 'admin', name: 'Ioana M.' });
    expect(call('/api/admin/users', 'admin', 'GET', {}, 'eroare')!.status).toBe(500);
    expect(call('/api/admin/users', 'admin', 'GET', {}, 'incarcare')).toBeNull();
  });
});

describe('DS-010 answers (Bucata 14)', () => {
  const ask = (path: string, session: SessionMode, method = 'GET', body: Record<string, unknown> = {}) => {
    const a = apiAnswer(new URL(path, 'http://x'), 'date', { method, body, session });
    return a && 'status' in a ? a as { status: number; json?: Record<string, unknown> } : null;
  };
  test('the profile, the switch, the name and the password follow what a state types', () => {
    expect(ask('/api/auth/profile', 'cetatean')!.json).toEqual({ notify: true });
    expect(ask('/api/auth/notify', 'cetatean', 'POST', { notify: false })!.json).toEqual({ notify: false });
    expect(ask('/api/auth/notify', 'cetatean', 'POST', { notify: true })!.status).toBe(200);
    expect(ask('/api/auth/profile', 'cetatean', 'POST', { name: 'Maria P.' })!.status).toBe(200);
    expect(ask('/api/auth/profile', 'cetatean', 'POST', { name: '' })!.status).toBe(400);
    expect(ask('/api/auth/profile', 'cetatean', 'POST', { name: 'eroare' })!.status).toBe(500);
    expect(ask('/api/auth/password', 'cetatean', 'POST', { current: 'gresita', password: 'parola-noua-1' })!.status).toBe(401);
    expect(ask('/api/auth/password', 'cetatean', 'POST', { current: 'blocat', password: 'parola-noua-1' })!.status).toBe(429);
    expect(ask('/api/auth/password', 'cetatean', 'POST', { current: 'parola-exemplu', password: '12345678' })!.json).toMatchObject({ code: 'password_common' });
    expect(ask('/api/auth/password', 'cetatean', 'POST', { current: 'parola-exemplu', password: 'parola-noua-1' })!.status).toBe(204);
  });
  test('the unsubscribe token: a good one, one already off, and one that does not exist', () => {
    expect(ask('/api/unsubscribe/bun', 'vizitator')!.json).toEqual({ notify: true });
    expect(ask('/api/unsubscribe/oprit', 'vizitator')!.json).toEqual({ notify: false });
    expect(ask('/api/unsubscribe/nu-exista', 'vizitator')!.status).toBe(404);
    expect(ask('/api/unsubscribe', 'vizitator', 'POST', { token: 'bun', notify: false })!.json).toEqual({ notify: false });
    expect(ask('/api/unsubscribe', 'vizitator', 'POST', { token: 'eroare', notify: false })!.status).toBe(500);
  });
});

describe('DS-009 answers (Bucata 14)', () => {
  const ask = (session: SessionMode, mode: Parameters<typeof apiAnswer>[1] = 'date') => {
    const a = apiAnswer(new URL('/api/me/sesizari', 'http://x'), mode, { method: 'GET', body: {}, session });
    return a && 'status' in a ? a as { status: number; json?: Record<string, unknown> } : null;
  };
  type Mine = { reported: { id: number; mine: boolean; anonymous: boolean; mergedInto: number | null; status: string }[]; following: unknown[] };
  test('a Cetățean has both lists: every field sesizare, #13 anonymous, #1 merged into #13', () => {
    const a = ask('cetatean')!;
    expect(a.status).toBe(200);
    const { reported, following } = a.json as unknown as Mine;
    expect(reported).toHaveLength(22);
    expect(following).toEqual(reported);
    expect(reported.every(i => i.mine)).toBe(true);
    expect(reported.filter(i => i.anonymous).map(i => i.id)).toEqual([13]);
    expect(reported.find(i => i.id === 1)).toMatchObject({ status: 'fuzionata', mergedInto: 13 });
  });
  test('the states: empty lists, and the refusals of each other role', () => {
    expect(ask('cetatean', 'gol')!.json).toEqual({ reported: [], following: [] });
    expect(ask('vizitator')!.status).toBe(401);
    expect(ask('neconfirmat')!.status).toBe(403);
    expect(ask('operator')!.status).toBe(403);
    expect(ask('admin')!.status).toBe(403);
  });
});
