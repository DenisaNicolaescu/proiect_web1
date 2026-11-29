// Every view has exactly one <h1> in every state (DESIGN.md → Typography, Q-006).
import type { Page } from 'playwright';

/** null when the page has exactly one <h1>, otherwise what is wrong. */
export async function checkOneH1(page: Page): Promise<string | null> {
  const count = await page.locator('h1').count();
  return count === 1 ? null : `${count} elemente <h1> (trebuie exact 1)`;
}
