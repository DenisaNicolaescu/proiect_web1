// npm run measure: the measurement of D-023 on the test database (TEST_DATABASE_URL in .env), brought up to the latest
// migration first, in a transaction that is rolled back, so no row and no index change. Writes docs/masuratori.md.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { migrate } from '../db/migrate.js';
import { measure } from './measure.js';

const OUT = fileURLToPath(new URL('../../../docs/masuratori.md', import.meta.url));
const url = process.env.TEST_DATABASE_URL;
if (!url) {
  console.error('TEST_DATABASE_URL lipsește: copiază .env.example în .env și pornește baza cu `npm run db:up`.');
  process.exit(1);
}
await migrate(url);
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query('BEGIN');
  const text = await measure(client, { count: 10_000, now: new Date() });
  writeFileSync(OUT, text);
  console.log(`Am scris ${OUT}.`);
} finally {
  await client.query('ROLLBACK').catch(() => undefined);
  await client.end();
}
