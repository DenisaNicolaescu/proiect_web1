import { chromium, type Browser } from 'playwright';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { checkOneH1 } from './h1.js';

let browser: Browser;
beforeAll(async () => { browser = await chromium.launch(); });
afterAll(() => browser?.close());

async function check(html: string) {
  const page = await browser.newPage();
  await page.setContent(html);
  try { return await checkOneH1(page); } finally { await page.close(); }
}

test('a view with exactly one <h1> passes', async () => {
  expect(await check('<main><h1>Harta sesizărilor</h1><h2>Listă</h2></main>')).toBeNull();
});

test('a view without an <h1> fails, with the count', async () => {
  expect(await check('<main><h2>Listă</h2></main>')).toBe('0 elemente <h1> (trebuie exact 1)');
});

test('a view with two <h1> fails, with the count', async () => {
  expect(await check('<h1>A</h1><section><h1>B</h1></section>')).toBe('2 elemente <h1> (trebuie exact 1)');
});
