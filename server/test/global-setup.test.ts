// The global setup undoes every migration, so it must refuse any database but a test one (review of PR #3).
import { expect, test } from 'vitest';
import { assertTestDatabase } from './global-setup.js';

test('a database whose name ends in _test is accepted', () => {
  expect(() => assertTestDatabase('postgres://sesizari:secret@127.0.0.1:5432/sesizari_test')).not.toThrow();
});

test('the dev database, or any name not ending in _test, is refused without repeating the password', () => {
  for (const url of ['postgres://sesizari:secret@127.0.0.1:5432/sesizari', 'postgres://sesizari:secret@127.0.0.1:5432/test_sesizari',
    'postgres://sesizari:secret@127.0.0.1:5432/']) {
    expect(() => assertTestDatabase(url)).toThrow(/_test/);
    expect(() => assertTestDatabase(url)).not.toThrow(/secret/);
  }
});

test('a text that is not a URL is refused without repeating it', () => {
  expect(() => assertTestDatabase('nu e un url secret')).toThrow(/TEST_DATABASE_URL/);
  expect(() => assertTestDatabase('nu e un url secret')).not.toThrow(/secret/);
});
