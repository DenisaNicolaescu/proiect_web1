// Bucata 15: the checks of DS-006 (D-021) and the texts both sides use. The strings are those of docs/design/mocks/shared.js
// (tests/workdays.test.js checks the mock's own copy).
import { describe, expect, test } from 'vitest';
import { SLA_MAX } from '../src/workdays.js';
import { ITEM_NAME_MAX, SLA_MSG, nameError, slaError, takenCategory, takenSubcategory, tidyName } from '../src/admin.js';

describe('slaError (D-021 (1))', () => {
  test('a whole number from 1 to 260, spaces and a leading zero allowed', () => {
    expect(SLA_MAX).toBe(260);
    for (const ok of ['1', '20', '260', ' 20 ', '020', 20]) expect(slaError(ok)).toBe('');
  });
  test('over 260 and under 1 get the same message, naming the limits', () => {
    for (const out of ['400', '261', '0', '-3', 300, 0]) expect(slaError(out)).toBe(SLA_MSG.range);
    expect(SLA_MSG.range).toBe('SLA-ul poate fi de cel mult 260 de zile lucrătoare (cam un an). Scrie un număr între 1 și 260.');
  });
  test('anything that is not a whole number gets the integer message; nothing typed gets the empty one', () => {
    for (const bad of ['2,5', '2.5', 'abc', '1e2', '10 zile', 2.5, null, true]) expect(slaError(bad)).toBe(SLA_MSG.integer);
    for (const empty of ['', '   ', undefined]) expect(slaError(empty)).toBe(SLA_MSG.empty);
  });
});

describe('nameError', () => {
  const taken = (n: string) => `taken:${n}`;
  const cats = ['Salubritate', 'Utilități', 'Străzi și iluminat'];
  test('not empty, not taken: case, diacritics and spaces are ignored', () => {
    expect(nameError('', cats, 'categoriei', taken)).toBe('Scrie numele categoriei.');
    expect(nameError('   ', cats, 'subcategoriei', taken)).toBe('Scrie numele subcategoriei.');
    expect(nameError('salubritate', cats, 'categoriei', taken)).toBe('taken:Salubritate');
    expect(nameError('Utilitati', cats, 'categoriei', taken)).toBe('taken:Utilități');
    expect(nameError('  străzi   și  iluminat ', cats, 'categoriei', taken)).toBe('taken:Străzi și iluminat');
    expect(nameError('Panouri publicitare', cats, 'categoriei', taken)).toBe('');
  });
  test('at most ITEM_NAME_MAX characters, counted in characters (Q-079)', () => {
    expect(ITEM_NAME_MAX).toBe(100);
    expect(nameError('ă'.repeat(100), [], 'categoriei', taken)).toBe('');
    expect(nameError('ă'.repeat(101), [], 'categoriei', taken)).toBe('Numele categoriei poate avea cel mult 100 de caractere.');
    expect(nameError('😀'.repeat(101), [], 'subcategoriei', taken)).toBe('Numele subcategoriei poate avea cel mult 100 de caractere.');
  });
  test('a name with a control character is refused, as an empty one', () => {
    expect(nameError('Panou\0', [], 'categoriei', taken)).toBe('Scrie numele categoriei.');
  });
});

test('a saved name has its spaces trimmed and collapsed', () => {
  expect(tidyName('  Panouri   publicitare ')).toBe('Panouri publicitare');
});

test('the messages for a name already taken', () => {
  expect(takenCategory('Salubritate')).toBe('Există deja categoria „Salubritate”. Alege alt nume sau adaugă o subcategorie la ea.');
  expect(takenSubcategory('Salubritate')('Altele - Salubritate')).toBe('Există deja subcategoria „Altele” în „Salubritate”. Alege alt nume.');
});
