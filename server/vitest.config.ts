// Server tests read TEST_DATABASE_URL from the repo's .env (D-023: a real PostGIS from docker compose).
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig({
  test: { env: loadEnv('test', repoRoot, '') },
});
