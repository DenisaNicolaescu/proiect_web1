// Bucata 8: where sign-in goes back to (PATTERN-004, A6 of the plan) and the checks the client makes before sending
// (D-016, D-028: the same values as the server; the list of very common passwords stays on the server, D-041 (1)).
import { expect, test } from 'vitest';
import { authHref, loginHref, nameProblem, passwordProblem, returnTo, signedInToast } from '../src/auth.js';
import { showPwLabel } from '../src/components/AuthField.js';
import { withoutParam } from '../src/router.js';

test('back to the sesizare it was opened from, with its label', () => {
  expect(returnTo('?din=DS-002&id=9')).toEqual({ href: '/issues/9', label: 'Înapoi la sesizarea #9', query: '?din=DS-002&id=9' });
});

test('without din, or from the map: the map', () => {
  const map = { href: '/', label: 'Înapoi la hartă', query: '?din=DS-001' };
  expect(returnTo('')).toEqual(map);
  expect(returnTo('?din=DS-001')).toEqual(map);
});

test('DS-003: after sign-in, back to reporting (PATTERN-004; the owner, Bucata 9b)', () => {
  expect(returnTo('?din=DS-003')).toEqual({ href: '/report', label: 'Înapoi la raportare', query: '?din=DS-003' });
});

test('a bad id or anything else goes back to the map, never to another site', () => {
  for (const q of ['?din=DS-002&id=abc', '?din=DS-002&id=0', '?din=DS-002', '?din=https://rau.example', '?din=DS-007'])
    expect(returnTo(q).href).toBe('/');
});

test('the sign-in link carries where it was opened from', () => {
  expect(loginHref('DS-002', 9)).toBe('/auth/login?din=DS-002&id=9');
  expect(loginHref('DS-001')).toBe('/auth/login?din=DS-001');
  expect(loginHref('DS-003')).toBe('/auth/login?din=DS-003');
});

test('the password: empty, under 8 characters (counted as characters), or fine', () => {
  expect(passwordProblem('')).toBe('Scrie parola.');
  expect(passwordProblem('sibiu1')).toBe('Parola are doar 6 caractere. Alege una de cel puțin 8.');
  expect(passwordProblem('ăîșțâăî')).toBe('Parola are doar 7 caractere. Alege una de cel puțin 8.');
  expect(passwordProblem('sibiu-26')).toBeNull();
});

test('the name: 2–50 characters after trimming (D-028)', () => {
  expect(nameProblem('  ')).toBe('Scrie numele.');
  expect(nameProblem(' A ')).toBe('Numele trebuie să aibă între 2 și 50 de caractere.');
  expect(nameProblem('A'.repeat(51))).toBe('Numele trebuie să aibă între 2 și 50 de caractere.');
  expect(nameProblem(' Ana P. ')).toBeNull();
});

test('the reserved names, whatever the case, diacritics and spaces (D-043 (b))', () => {
  for (const name of ['Operator', ' oPeRaToR ', 'Cetățean anonim', 'cetatean  anonim', 'Cetăţean anonim'])
    expect(nameProblem(name), name).toBe('Numele acesta e rezervat. Alege alt nume.');
  expect(nameProblem('Operatorul Ion')).toBeNull();
});

test('"Bine ai revenit" with the first name; an unconfirmed account also reads what to do (DS-007)', () => {
  expect(signedInToast({ name: 'Ana Popescu', confirmed: true })).toEqual({ title: 'Bine ai revenit, Ana!' });
  expect(signedInToast({ name: 'Ana Popescu', confirmed: false }))
    .toEqual({ title: 'Bine ai revenit, Ana!', text: 'Confirmă-ți emailul ca să poți raporta, vota și comenta.' });
});

test('"Creează cont" and "Intră în cont" are links that keep where sign-in goes back to (Q-059)', () => {
  expect(authHref('register', '?din=DS-002&id=9')).toBe('/auth/register?din=DS-002&id=9');
  expect(authHref('login', '?din=DS-001')).toBe('/auth/login?din=DS-001');
});

test('a used link is taken out of the address, and the rest of it stays (Q-057)', () => {
  expect(withoutParam('?confirmare=abc', 'confirmare')).toBe('');
  expect(withoutParam('?token=abc&din=DS-002&id=9', 'token')).toBe('?din=DS-002&id=9');
  expect(withoutParam('?din=DS-001', 'token')).toBe('?din=DS-001');
  expect(withoutParam('', 'token')).toBe('');
});

test('the password button is named after what it does now (Q-059)', () => {
  expect(showPwLabel(false)).toBe('Arată parola');
  expect(showPwLabel(true)).toBe('Ascunde parola');
});
