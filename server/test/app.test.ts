import { afterAll, expect, test } from 'vitest';
import { buildServer } from '../src/app.js';

const app = buildServer();
afterAll(() => app.close());

test('the server starts and answers an unknown path with a 404 in JSON', async () => {
  const res = await app.inject({ method: 'GET', url: '/nu-exista' });
  expect(res.statusCode).toBe(404);
  expect(res.headers['content-type']).toMatch(/^application\/json/);
  expect(res.json()).toMatchObject({ statusCode: 404 });
});
