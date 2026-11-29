// The root tests: the screenshot script (scripts/). Each workspace runs its own tests.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['scripts/**/*.test.ts'], testTimeout: 30_000 },
});
