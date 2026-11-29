// Before the server tests: undo every migration on sesizari_test, then run them again (D-023).
// Each run starts from an empty schema, and the Down sections are exercised every time.
import { runner } from 'node-pg-migrate';
import type { TestProject } from 'vitest/node';
import { MIGRATIONS_DIR, MIGRATIONS_TABLE, migrate } from '../src/db/migrate.js';

// The env of vitest.config.ts reaches the test workers only, so it is read from the project here.
export default async function setup(project: TestProject) {
  const url = project.config.env.TEST_DATABASE_URL;
  if (!url) throw new Error('TEST_DATABASE_URL lipsește: copiază .env.example în .env și pornește baza cu `npm run db:up`.');
  await runner({ databaseUrl: url, dir: MIGRATIONS_DIR, migrationsTable: MIGRATIONS_TABLE, direction: 'down', count: Infinity, log: () => {} });
  await migrate(url);
}
