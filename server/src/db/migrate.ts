// `npm run db:migrate` and the tests' global setup: the SQL migrations of server/migrations (node-pg-migrate, D-031),
// then the rows of the GeoJSON files (geo.ts). Running it again changes nothing.
import { fileURLToPath } from 'node:url';
import { runner } from 'node-pg-migrate';
import pg from 'pg';
import { loadGeo } from './geo.js';

export const MIGRATIONS_DIR = fileURLToPath(new URL('../../migrations', import.meta.url));
export const MIGRATIONS_TABLE = 'pgmigrations';

export async function migrate(databaseUrl: string, log: (msg: string) => void = () => {}): Promise<void> {
  await runner({ databaseUrl, dir: MIGRATIONS_DIR, migrationsTable: MIGRATIONS_TABLE, direction: 'up', log });
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await loadGeo(client);
  } finally {
    await client.end();
  }
}
