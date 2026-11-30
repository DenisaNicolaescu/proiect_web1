// Bucata 6: the DS-001 filters live in the URL query, so "Înapoi la hartă" brings them back (assumption 5 of the plan).
import { expect, test } from 'vitest';
import type { SesizareListItem } from '@proiect/shared';
import { DEFAULT_FILTERS, activeCount, apiQuery, listState, readFilters, writeFilters } from '../src/filters.js';

const ITEM = { id: 9 } as SesizareListItem;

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

test('the list state: "Nicio sesizare încă" only when the area has none and no filter is set (Q-053)', () => {
  expect(listState({ status: 'ok', data: { total: 0, items: [] } }, DEFAULT_FILTERS)).toBe('none');
  // a filter set on an area without sesizări keeps the filters' message, with "Șterge filtrele"
  expect(listState({ status: 'ok', data: { total: 0, items: [] } }, readFilters('?status=noua'))).toBe('empty');
  expect(listState({ status: 'ok', data: { total: 22, items: [] } }, readFilters('?status=rezolvata'))).toBe('empty');
  expect(listState({ status: 'ok', data: { total: 1, items: [ITEM] } }, DEFAULT_FILTERS)).toBe('ok');
  expect(listState({ status: 'loading' }, DEFAULT_FILTERS)).toBe('loading');
  expect(listState({ status: 'error' }, DEFAULT_FILTERS)).toBe('error');
  expect(listState({ status: 'notfound' }, DEFAULT_FILTERS)).toBe('error');
});
