// D-023: server tests run on the real PostGIS of docker compose, never on a mock.
import pg from 'pg';
import { expect, test } from 'vitest';

test('the test database is a real PostGIS', async () => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('TEST_DATABASE_URL lipsește: copiază .env.example în .env și pornește baza cu `npm run db:up`.');
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const { rows } = await client.query<{ db: string; postgis: string }>(
      'SELECT current_database() AS db, postgis_version() AS postgis');
    expect(rows[0]?.db).toBe('sesizari_test');
    expect(rows[0]?.postgis).toMatch(/^3\./);
  } finally {
    await client.end();
  }
});
