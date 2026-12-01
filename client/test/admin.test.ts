// Bucata 15: DS-006 and DS-013 without the views: their titles, the texts of the role dialog (D-022), the list's filter and search
// (Q-042), the texts of a refusal and the calls of /api/admin.
import type { AdminUser } from '@proiect/shared';
import { afterEach, expect, test, vi } from 'vitest';
import { adminCall, categoryRefusal, doneText, effectItems, roleRefusal, usersShown } from '../src/admin.js';
import { ADMIN_CATEGORIES_TITLE, ADMIN_USERS_TITLE } from '../src/views/useTitle.js';

afterEach(() => { vi.unstubAllGlobals(); });

test('the two admin pages have their own titles', () => {
  expect(ADMIN_CATEGORIES_TITLE).toBe('Categorii și SLA · Administrare · Harta sesizărilor');
  expect(ADMIN_USERS_TITLE).toBe('Utilizatori și roluri · Administrare · Harta sesizărilor');
});

const u = (id: number, name: string, email: string, role: AdminUser['role'], over: Partial<AdminUser> = {}): AdminUser =>
  ({ id, name, email, role, confirmed: true, registeredAt: '2026-11-10T08:00:00Z', votes: 0, follows: 0, you: false, ...over });
const LIST = [u(1, 'Ioana M.', 'ioana.m@exemplu.ro', 'admin', { you: true }), u(2, 'Radu T.', 'radu.t@exemplu.ro', 'operator'),
  u(3, 'Denisa N.', 'cont.seed@exemplu.ro', 'cetatean'), u(4, 'Ștefan Țurcanu', 'stefan@exemplu.ro', 'cetatean')];

test('the list is filtered by role and searched by name or email, without diacritics or case (Q-042)', () => {
  expect(usersShown(LIST, 'toate', '').map(x => x.id)).toEqual([1, 2, 3, 4]);
  expect(usersShown(LIST, 'cetatean', '').map(x => x.id)).toEqual([3, 4]);
  expect(usersShown(LIST, 'toate', 'DENISA').map(x => x.id)).toEqual([3]);
  expect(usersShown(LIST, 'toate', 'exemplu.ro').map(x => x.id)).toEqual([1, 2, 3, 4]);
  expect(usersShown(LIST, 'toate', 'stefan turcanu').map(x => x.id)).toEqual([4]);
  expect(usersShown(LIST, 'operator', 'denisa')).toEqual([]);
  expect(usersShown(LIST, 'toate', '  ioana ').map(x => x.id)).toEqual([1]);
});

test('promoting a Cetățean: the votes stop counting and are not deleted, the follows stay without emails (D-022)', () => {
  const items = effectItems(u(3, 'Denisa N.', 'd@exemplu.ro', 'cetatean', { votes: 22, follows: 22 }), 'operator');
  expect(items).toHaveLength(4);
  expect(items[0]).toBe('Cele 22 de voturi ale contului nu mai contează cât timp e operator. Nu se șterg: contează din nou dacă revine la cetățean.');
  expect(items[1]).toContain('Cele 22 de urmăriri rămân, dar nu mai trimit emailuri');
  expect(items[2]).toContain('Nu mai poate raporta, vota sau urmări');
  expect(items[3]).toBe('Poate schimba statusul și uni sau despărți sesizări.');
  expect(effectItems(u(3, 'D', 'd@e.ro', 'cetatean', { votes: 1, follows: 1 }), 'admin')[3]).toContain('categoriile, SLA-urile și rolurile');
  expect(effectItems(u(3, 'D', 'd@e.ro', 'cetatean', { votes: 1, follows: 1 }), 'admin')[0]).toContain('Cele un vot');
});

test('back to Cetățean: the votes count and the follows email again; between staff roles only the access changes', () => {
  const back = effectItems(u(2, 'Radu T.', 'r@e.ro', 'operator', { votes: 2, follows: 2 }), 'cetatean');
  expect(back[0]).toBe('Voturile lui (2) contează din nou: nu s-au șters cât a fost operator.');
  expect(back[1]).toBe('Urmăririle lui (2) trimit iar emailuri de notificare.');
  expect(back[3]).toBe('Pierde accesul la coada de triaj. Sesizările pe care le-a raportat rămân.');
  expect(effectItems(u(5, 'A', 'a@e.ro', 'admin'), 'cetatean')[3]).toContain('și la Administrare');
  expect(effectItems(u(5, 'A', 'a@e.ro', 'admin'), 'operator')).toEqual(['Pierde accesul la Administrare (categorii, SLA, utilizatori). Rămâne în coada de triaj.']);
  expect(effectItems(u(2, 'R', 'r@e.ro', 'operator'), 'admin')).toEqual(['Primește acces la Administrare: categorii, SLA-uri și rolurile tuturor, inclusiv ale celorlalți admini.']);
});

test('the success message says what changed for the votes and follows', () => {
  expect(doneText(u(3, 'Denisa N.', 'd@e.ro', 'cetatean', { votes: 22 }), 'cetatean', 'operator'))
    .toBe('Cele 22 de voturi ale contului nu mai contează cât e operator; nu s-au șters. Urmăririle rămân, fără emailuri. Contul nu mai poate raporta și vede de acum coada de triaj.');
  expect(doneText(u(2, 'R', 'r@e.ro', 'operator'), 'operator', 'cetatean')).toContain('Voturile lui contează din nou');
  expect(doneText(u(2, 'R', 'r@e.ro', 'operator'), 'operator', 'admin')).toBe('Contul vede de acum Administrare.');
});

test('a refused role change says why, in the mock\'s words', () => {
  expect(roleRefusal({ ok: false, status: 409, code: 'last_admin' })).toContain('singurul admin');
  expect(roleRefusal({ ok: false, status: 403, code: 'own_role' })).toBe('Nu îți poți schimba propriul rol.');
  expect(roleRefusal({ ok: false, status: 409, code: 'account_unconfirmed' })).toBe('Contul trebuie să-și confirme întâi emailul.');
  expect(roleRefusal({ ok: false, status: 0 })).toBe('Nu am putut schimba rolul. Verifică-ți conexiunea la internet și încearcă din nou.');
});

test('a refused category change says why', () => {
  expect(categoryRefusal({ ok: false, status: 409, code: 'has_sesizari' })).toContain('are sesizări');
  expect(categoryRefusal({ ok: false, status: 409, code: 'only_subcategory' })).toContain('singura subcategorie');
  expect(categoryRefusal({ ok: false, status: 500 })).toBe('Nu am putut salva. Verifică-ți conexiunea la internet și încearcă din nou.');
});

test('adminCall sends JSON, answers the body, and turns a refusal or a network failure into a result, never a throw', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify({ id: 4 }), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify({ code: 'last_admin', message: 'x' }), { status: 409 }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
    .mockRejectedValueOnce(new TypeError('offline'));
  vi.stubGlobal('fetch', fetchMock);
  expect(await adminCall('PUT', '/users/4/role', { role: 'operator' })).toEqual({ ok: true, data: { id: 4 } });
  expect(fetchMock.mock.calls[0]![0]).toBe('/api/admin/users/4/role');
  expect(fetchMock.mock.calls[0]![1]).toMatchObject({ method: 'PUT', body: '{"role":"operator"}' });
  expect(await adminCall('PUT', '/users/4/role', { role: 'x' })).toMatchObject({ ok: false, status: 409, code: 'last_admin' });
  expect(await adminCall('DELETE', '/categories/4')).toEqual({ ok: true, data: undefined });
  expect(await adminCall('GET', '/users')).toEqual({ ok: false, status: 0 });
});
