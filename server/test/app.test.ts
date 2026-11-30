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

test('a server error: the visitor gets a generic 500, the real error goes to the log', async () => {
  const lines: string[] = [];
  const failing = { query: () => Promise.reject(new Error('connect ECONNREFUSED 127.0.0.1:5432')) } as unknown as pg.Pool;
  const broken = buildServer({ db: failing, logger: { level: 'error', stream: { write: (l: string) => { lines.push(l); } } } });
  try {
    const res = await broken.inject({ method: 'GET', url: '/api/categories' });
    expect(res.statusCode).toBe(500);
    expect(res.json()).toEqual({ statusCode: 500, error: 'Internal Server Error', message: 'A apărut o eroare pe server.' });
    expect(res.body).not.toContain('ECONNREFUSED');
    expect(lines.join('')).toContain('connect ECONNREFUSED 127.0.0.1:5432');
    // A client error keeps its own 4xx answer
    expect((await broken.inject({ method: 'GET', url: '/api/sesizari/abc' })).statusCode).toBe(400);
  } finally { await broken.close(); }
});
