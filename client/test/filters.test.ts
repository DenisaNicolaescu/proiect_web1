// Bucata 6: the DS-001 filters live in the URL query, so "Înapoi la hartă" brings them back (assumption 5 of the plan).
import { expect, test } from 'vitest';
import { DEFAULT_FILTERS, activeCount, apiQuery, readFilters, writeFilters } from '../src/filters.js';

test('no query is the default: every category, every status, any time (Q-012, Q-011)', () => {
  expect(readFilters('')).toEqual(DEFAULT_FILTERS);
  expect(DEFAULT_FILTERS).toEqual({ categorie: null, status: [], raportata: 'oricand' });
  expect(writeFilters(DEFAULT_FILTERS)).toBe('');
  expect(apiQuery(DEFAULT_FILTERS)).toBe('');
  expect(activeCount(DEFAULT_FILTERS)).toBe(0);
});

test('filters round-trip through the URL, the statuses in their fixed order', () => {
  const f = { categorie: 3, status: ['rezolvata', 'noua'] as const, raportata: '7z' as const };
  const q = writeFilters({ ...f, status: [...f.status] });
  expect(q).toBe('?categorie=3&status=noua&status=rezolvata&raportata=7z');
  expect(readFilters(q)).toEqual({ categorie: 3, status: ['noua', 'rezolvata'], raportata: '7z' });
  expect(apiQuery(readFilters(q))).toBe('?categorie=3&status=noua&status=rezolvata&raportata=7z');
  expect(activeCount(readFilters(q))).toBe(4); // one category, two statuses, one interval
});

test('unknown or repeated values in the URL are dropped, never sent to the server', () => {
  expect(readFilters('?categorie=abc&status=fuzionata&status=noua&status=noua&raportata=2100-01-01&x=1'))
    .toEqual({ categorie: null, status: ['noua'], raportata: 'oricand' });
  expect(readFilters('?categorie=0').categorie).toBeNull();
  expect(readFilters('?categorie=99999999999').categorie).toBeNull();
});
