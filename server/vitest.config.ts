// Server tests read TEST_DATABASE_URL from the repo's .env (D-023: a real PostGIS from docker compose).
// global-setup.ts rebuilds the schema of sesizari_test from the migrations before the tests.
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig({
  // One file at a time: seed.test.ts and sesizari.test.ts both empty the sesizari table of the one test database
  test: { env: loadEnv('test', repoRoot, ''), globalSetup: ['test/global-setup.ts'], fileParallelism: false },
});
