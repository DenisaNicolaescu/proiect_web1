// npm run screens — screenshots of the views in client/screens.config.ts (Q-006): Playwright against the Vite
// dev server, light and dark (Q-045: the theme follows the system, so it is emulated), telefon and desktop.
// Saved as docs/design/screens/<DS-id>.<light|dark>.<telefon|desktop>.png. Every state of every view must
// have exactly one <h1>; otherwise the script lists them and exits with 1. /api/** is answered by fixtures.ts and the
// page's clock is fixed, so the screenshots are the same at every run, without the server or the database.
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { screens } from '../client/screens.config.js';
import { FIXED_NOW, apiAnswer, type ApiMode } from './fixtures.js';
import { checkOneH1 } from './h1.js';

const SIZES = {
  telefon: { width: 320, height: 760 }, // the smallest Mobile width (DESIGN.md → Breakpoints)
  desktop: { width: 1280, height: 800 }, // the mocks' desktop frame
} as const;
const THEMES = ['light', 'dark'] as const;

const clientRoot = fileURLToPath(new URL('../client/', import.meta.url));
const outDir = fileURLToPath(new URL('../docs/design/screens/', import.meta.url));

if (screens.length === 0) {
  console.log('0 ecrane în client/screens.config.ts: nimic de capturat.');
  process.exit(0);
}

mkdirSync(outDir, { recursive: true });
const vite = await createServer({ root: clientRoot, configFile: `${clientRoot}vite.config.ts`, server: { port: 0, host: '127.0.0.1' } });
await vite.listen();
const base = vite.resolvedUrls?.local[0];
const browser = await chromium.launch();
const problems: string[] = [];
let shots = 0;

try {
  if (!base) throw new Error('Serverul Vite nu a pornit.');
  for (const screen of screens) {
    for (const theme of THEMES) {
      for (const [size, viewport] of Object.entries(SIZES)) {
        const context = await browser.newContext({ viewport, colorScheme: theme });
        const page = await context.newPage();
        await page.clock.setSystemTime(FIXED_NOW); // starts at 25 Nov and runs: a frozen clock stops Leaflet's tile fade-in
        let mode: ApiMode = 'date';
        await page.route('**/api/**', route => {
          const answer = apiAnswer(new URL(route.request().url()), mode);
          if (!answer) return; // the loading state: this request never gets an answer
          return 'file' in answer ? route.fulfill({ path: answer.file, contentType: 'image/jpeg' })
            : route.fulfill({ status: answer.status, json: answer.json });
        });
        for (const [i, state] of screen.states.entries()) {
          mode = state.api ?? 'date';
          // An unanswered request keeps the network busy: the loading state waits for its message instead
          await page.goto(new URL(state.path, base).href, { waitUntil: mode === 'incarcare' ? 'load' : 'networkidle' });
          if (mode === 'incarcare') await page.getByRole('status').first().waitFor();
          const h1 = await checkOneH1(page);
          if (h1) problems.push(`${screen.id} · ${state.name} · ${theme} · ${size}: ${h1}`);
          if (i === 0) {
            await page.screenshot({ path: `${outDir}${screen.id}.${theme}.${size}.png`, fullPage: true });
            shots++;
          }
        }
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
  await vite.close();
}

console.log(`${shots} capturi în docs/design/screens/.`);
if (problems.length) {
  console.error(`Verificarea „un singur <h1>” a picat:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  process.exit(1);
}
