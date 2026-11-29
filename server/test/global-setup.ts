// Before the server tests: undo every migration on sesizari_test, then run them again (D-023).
// Each run starts from an empty schema, and the Down sections are exercised every time.
import { runner } from 'node-pg-migrate';
import type { TestProject } from 'vitest/node';
import { MIGRATIONS_DIR, MIGRATIONS_TABLE, migrate } from '../src/db/migrate.js';

/** Throws unless the URL names a database ending in _test: the setup undoes every migration, so a wrong URL would
    empty the dev database (review of PR #3). The message names neither the URL nor its password. */
export function assertTestDatabase(url: string): void {
  let name: string;
  try {
    name = decodeURIComponent(new URL(url).pathname.slice(1));
  } catch {
    throw new Error('TEST_DATABASE_URL nu e un URL PostgreSQL valid (vezi .env.example).');
  }
  if (!name.endsWith('_test'))
    throw new Error(`TEST_DATABASE_URL trebuie să numească o bază de test, al cărei nume se termină în _test (acum: „${name || 'niciuna'}”). Testele anulează toate migrările din ea.`);
}

// The env of vitest.config.ts reaches the test workers only, so it is read from the project here.
export default async function setup(project: TestProject) {
  const url = project.config.env.TEST_DATABASE_URL;
  if (!url) throw new Error('TEST_DATABASE_URL lipsește: copiază .env.example în .env și pornește baza cu `npm run db:up`.');
  assertTestDatabase(url);
  await runner({ databaseUrl: url, dir: MIGRATIONS_DIR, migrationsTable: MIGRATIONS_TABLE, direction: 'down', count: Infinity, log: () => {} });
  await migrate(url);
}
