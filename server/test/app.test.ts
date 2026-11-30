import pg from 'pg';
import { afterAll, expect, test } from 'vitest';
import { buildServer } from '../src/app.js';

const db = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL ?? '' });
const app = buildServer({ db });
afterAll(async () => { await app.close(); await db.end(); });

test('the server starts and answers an unknown path with a 404 in JSON', async () => {
  const res = await app.inject({ method: 'GET', url: '/nu-exista' });
  expect(res.statusCode).toBe(404);
  expect(res.headers['content-type']).toMatch(/^application\/json/);
  expect(res.json()).toMatchObject({ statusCode: 404 });
});
