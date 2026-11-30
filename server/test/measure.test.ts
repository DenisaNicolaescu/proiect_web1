// Bucata 9: the measurement of D-023 (the 50 m duplicate query at 10,000 sesizări, with and without the GIST index) and the
// weight of GET /api/sesizari without pagination. Here on a few sesizări, in a transaction that is rolled back; the real
// run on 10,000 is `npm run measure`, which writes docs/masuratori.md.
import pg from 'pg';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { measure } from '../src/measure/measure.js';

const client = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL ?? '' });
beforeAll(() => client.connect());
afterAll(() => client.end());

test('generates the sesizări inside the area, writes both plans and the size of the list, and leaves nothing behind', async () => {
  const before = Number((await client.query('SELECT count(*) FROM sesizari')).rows[0].count);
  await client.query('BEGIN');
  let text: string;
  try {
    text = await measure(client, { count: 300, now: new Date('2026-11-25T10:00:00Z') });
    const { rows: [r] } = await client.query(
      `SELECT count(*)::int AS n, bool_and(ST_Covers(a.geom, s.location)) AS inside FROM sesizari s, neighbourhood_area a`);
    expect(r).toEqual({ n: before + 300, inside: true });
  } finally {
    await client.query('ROLLBACK');
  }
  expect(text).toContain('300 de sesizări');
  expect(text).toMatch(/## Cu indexul GIST[\s\S]*Execution Time/);
  expect(text).toMatch(/## Fără indexul GIST[\s\S]*Seq Scan on sesizari[\s\S]*Execution Time/);
  expect(text).toMatch(/GET \/api\/sesizari[\s\S]*\d+ KB[\s\S]*gzip/);
  expect(text).toContain('ST_DWithin');
  // the index is back after the rollback
  expect((await client.query("SELECT 1 FROM pg_indexes WHERE indexname = 'sesizari_location_idx'")).rowCount).toBe(1);
  expect(Number((await client.query('SELECT count(*) FROM sesizari')).rows[0].count)).toBe(before);
});
