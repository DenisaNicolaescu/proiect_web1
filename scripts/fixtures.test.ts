// The answers of the API in the screenshots (fixtures.ts): the 22 field sesizări of Field.md, as the seed writes them.
import { expect, test } from 'vitest';
import { FIXED_NOW, apiAnswer } from './fixtures.js';

const json = (path: string, mode: Parameters<typeof apiAnswer>[1] = 'date') => {
  const a = apiAnswer(new URL(path, 'http://x'), mode);
  return a && 'json' in a ? a : null;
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

test('photos come from the mocks\' EXIF-free JPEGs', () => {
  const a = apiAnswer(new URL('/api/sesizari/9/photo/thumb', 'http://x'), 'date');
  expect(a && 'file' in a && a.file).toMatch(/mocks\/photos\/sesizare_09\.jpg$/);
});
