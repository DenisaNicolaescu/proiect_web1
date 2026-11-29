// The client's tokens are a copy of the mocks' tokens (D-031, PATTERN-007 candidate): the mocks keep
// docs/design/mocks/shared.css (PATTERN-002), so this test fails on any difference between the two.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

// selector → { --name: value } for every rule that declares custom properties; --mock-* are mock frames, not tokens
function tokens(css: string): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  for (const [, selector, body] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const vars = [...body!.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].filter(([, name]) => !name!.startsWith('--mock-'));
    if (!vars.length) continue;
    const key = selector!.trim().replace(/\s+/g, ' ');
    out[key] = { ...out[key], ...Object.fromEntries(vars.map(([, n, v]) => [n!, v!.trim()])) };
  }
  return out;
}

test('client tokens.css has exactly the tokens of the mocks, light and dark', () => {
  // only the token section of shared.css: later rules declare component variables (--sc, --sbg), not tokens
  const mocks = tokens(read('../../docs/design/mocks/shared.css').split('/* ── Base')[0]!);
  const client = tokens(read('../src/styles/tokens.css'));
  expect(Object.keys(mocks)).toEqual([':root, [data-theme="light"]', '[data-theme="dark"]', ':root']);
  expect(client).toEqual(mocks);
});
