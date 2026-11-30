// The client's icons are a copy of the mocks' sprite (docs/design/mocks/shared.js), like the tokens (PATTERN-007 candidate):
// this test fails on any difference between the two, so an icon changes in both places together.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { SYMBOLS } from '../src/icons.js';

const symbols = (text: string) => Object.fromEntries([...text.matchAll(/<symbol id="([\w-]+)"[^>]*>[\s\S]*?<\/symbol>/g)].map(m => [m[1]!, m[0]]));

test('client icons equal the symbols of the mocks', () => {
  const js = readFileSync(new URL('../../docs/design/mocks/shared.js', import.meta.url), 'utf8');
  const mocks = symbols(js.split("insertAdjacentHTML('afterbegin', `")[1]!.split('</svg>`')[0]!);
  expect(Object.keys(mocks).length).toBeGreaterThan(40);
  expect(symbols(SYMBOLS)).toEqual(mocks);
});
