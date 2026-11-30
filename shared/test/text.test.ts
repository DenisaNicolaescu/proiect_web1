// D-028: the lengths of the text fields are counted in characters (code points), as PostgreSQL's char_length, never in
// UTF-16 units: an emoji is one character.
import { expect, test } from 'vitest';
import { charLength, clipChars, nameReserved } from '../src/index.js';

test('charLength counts an emoji as one character', () => {
  expect(charLength('abc')).toBe(3);
  expect(charLength('👍👍')).toBe(2);
  expect('👍👍'.length).toBe(4);
  expect(charLength('ăîșțâ')).toBe(5);
});

test('clipChars keeps at most max characters and never cuts an emoji in two', () => {
  expect(clipChars('👍'.repeat(101), 100)).toBe('👍'.repeat(100));
  expect(clipChars('a👍b', 2)).toBe('a👍');
  expect(clipChars('scurt', 100)).toBe('scurt');
});

test('nameReserved ignores case, diacritics (comma and cedilla) and spaces (D-043 (b))', () => {
  for (const name of ['Operator', 'OPERATOR', ' o p e r a t o r ', 'Cetățean anonim', 'CETATEAN ANONIM', 'Cetăţean\tanonim', 'cetățeananonim'])
    expect(nameReserved(name), name).toBe(true);
  for (const name of ['Operatorul Ion', 'Ana', 'Cetățean', 'anonim']) expect(nameReserved(name), name).toBe(false);
});
