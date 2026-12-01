// Bucata 14: DS-009 without the view: the tab kept in the URL (?fila=urmarite), the other tab for the arrow keys, the words of the counts
// and of the merge link (D-005), and the routes and header link of the view.
import type { MyListItem } from '@proiect/shared';
import { expect, test } from 'vitest';
import { returnTo } from '../src/auth.js';
import { MINE_API, TABS, count, mergedLink, otherTab, persoane, readTab, tabQuery } from '../src/mine.js';

test('only ?fila=urmarite opens "Urmărite"; no query, or anything else, is "Raportate de mine"', () => {
  expect(readTab('')).toBe('raportate');
  expect(readTab('?fila=urmarite')).toBe('urmarite');
  expect(readTab('?fila=raportate')).toBe('raportate');
  expect(readTab('?fila=altceva')).toBe('raportate');
  expect(readTab('?x=1&fila=urmarite')).toBe('urmarite');
});

test('a tab round-trips through its URL; the first tab keeps /me/reports clean', () => {
  expect(tabQuery('raportate')).toBe('');
  expect(tabQuery('urmarite')).toBe('?fila=urmarite');
  for (const t of TABS) expect(readTab(tabQuery(t))).toBe(t);
});

test('the arrow keys go to the other tab and back', () => {
  expect(otherTab('raportate')).toBe('urmarite');
  expect(otherTab('urmarite')).toBe('raportate');
});

test('the people affected: "1 persoană afectată", plural with the Romanian "de" from 20 on, thousands with a dot', () => {
  expect(persoane(0)).toBe('0 persoane afectate');
  expect(persoane(1)).toBe('1 persoană afectată');
  expect(persoane(5)).toBe('5 persoane afectate');
  expect(persoane(19)).toBe('19 persoane afectate');
  expect(persoane(20)).toBe('20 de persoane afectate');
  expect(persoane(1234)).toBe('1.234 de persoane afectate');
  expect(count(1234)).toBe('1.234');
});

test('a merged sesizare links to its primary; any other has no link (D-005)', () => {
  expect(mergedLink({ mergedInto: 14 } as MyListItem)).toEqual({ href: '/issues/14', text: 'Unită cu #14: vezi sesizarea principală' });
  expect(mergedLink({ mergedInto: null } as MyListItem)).toBeNull();
});

test('the call is the one endpoint with both lists; sign-in from DS-009 comes back to /me/reports (PATTERN-004)', () => {
  expect(MINE_API).toBe('/api/me/sesizari');
  expect(returnTo('?din=DS-009')).toEqual({ href: '/me/reports', label: 'Înapoi la sesizările mele', query: '?din=DS-009' });
});
