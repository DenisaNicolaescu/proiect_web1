// npm run db:seed: the 22 field sesizări in the database of DATABASE_URL (D-027), after `npm run db:migrate`.
// The account's email and password come from SEED_EMAIL and SEED_PASSWORD in .env (D-027 (2)).
import pg from 'pg';
import { seedCredentials, seedDatabase } from './seed.js';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL lipsește: copiază .env.example în .env și pornește baza cu `npm run db:up`.');
  process.exit(1);
}
const client = new pg.Client({ connectionString: url });
try {
  const credentials = seedCredentials(process.env);
  await client.connect();
  const started = Date.now();
  const { sesizari, originals } = await seedDatabase(client, credentials);
  console.log(`Am adăugat ${sesizari} sesizări (${originals} din originalele .heic, ${sesizari - originals} din pozele fără EXIF ale repo-ului) ` +
    `în ${Math.round((Date.now() - started) / 1000)} s.`);
} catch (err) {
  console.error((err as Error).message);
  process.exitCode = 1;
} finally {
  await client.end();
}
