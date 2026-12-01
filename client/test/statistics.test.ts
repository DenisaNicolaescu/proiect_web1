// Bucata 16: DS-005 at /statistics: its title, the "Statistici" link and the texts of the figures without the view.
import { expect, test } from 'vitest';
import { STATISTICS_TITLE } from '../src/views/useTitle.js';
import { avgText, pct } from '../src/statistics.js';

test('the statistics page has its own title', () => {
  expect(STATISTICS_TITLE).toBe('Statistici publice · Harta sesizărilor');
});

test('the share is a rounded whole percent, 0 of nothing', () => {
  expect(pct(2, 22)).toBe(9);
  expect(pct(1, 3)).toBe(33);
  expect(pct(0, 0)).toBe(0);
});

test('the average has one decimal at most, with a decimal comma, and "zile lucrătoare" (D-024)', () => {
  expect(avgText(5.6666)).toBe('5,7 zile lucrătoare');
  expect(avgText(3.5)).toBe('3,5 zile lucrătoare');
  expect(avgText(6)).toBe('6 zile lucrătoare');
  expect(avgText(1)).toBe('1 zi lucrătoare');
});
