// The dev server sends /api to the Fastify server on PORT (from the repo's .env), so the client calls the API on its own origin.
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const port = loadEnv('development', repoRoot, '').PORT ?? '3000';

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': `http://127.0.0.1:${port}` } },
  test: { include: ['test/**/*.test.ts'] },
});
