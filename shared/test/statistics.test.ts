// Bucata 16: the figures of DS-005 (D-016, D-015, D-024), computed from rows, never written by hand.
// Today is Wednesday 25 Nov 2026 (the mocks' day).
import { describe, expect, test } from 'vitest';
import { MIN_STAT_N, figures, statistics, type StatRow } from '../src/statistics.js';

const TODAY = '2026-11-25';
// reported 8:00 UTC, resolved 9:00 UTC: the same Bucharest day as the UTC one (D-024 (4))
const row = (status: StatRow['status'], reported: string, dueOn: string, resolved: string | null = null, category = 'Străzi și iluminat'): StatRow =>
  ({ category, status, reportedAt: `${reported}T08:00:00.000Z`, dueOn, resolvedAt: resolved && `${resolved}T09:00:00.000Z` });

describe('figures (D-016)', () => {
  test('no rows: zeros and no average', () => {
    expect(figures([], TODAY)).toEqual({ n: 0, resolved: 0, open: 0, over: 0, timed: 0, avg: null, inTime: 0,
      byStatus: { 'noua': 0, 'confirmata': 0, 'in-lucru': 0, 'rezolvata': 0, 'respinsa': 0 } });
  });

  test('% rezolvate counts the respinse in the total and leaves the fuzionate out', () => {
    const f = figures([row('rezolvata', '2026-11-02', '2026-11-05', '2026-11-04'), row('respinsa', '2026-11-02', '2026-11-05'),
      row('noua', '2026-11-20', '2026-12-02'), row('fuzionata', '2026-11-20', '2026-12-02')], TODAY);
    expect(f.n).toBe(3);
    expect(f.resolved).toBe(1);
    expect(f.byStatus).toEqual({ 'noua': 1, 'confirmata': 0, 'in-lucru': 0, 'rezolvata': 1, 'respinsa': 1 });
  });

  test('termen depășit: only open sesizări whose termen is over now', () => {
    const f = figures([row('noua', '2026-11-10', '2026-11-13'), row('in-lucru', '2026-11-10', '2026-11-24'),
      row('confirmata', '2026-11-20', '2026-11-25'), row('confirmata', '2026-11-20', '2026-12-02'),
      row('rezolvata', '2026-11-02', '2026-11-05', '2026-11-09'), row('respinsa', '2026-11-02', '2026-11-05')], TODAY);
    expect(f.open).toBe(4);
    expect(f.over).toBe(2); // due on 25 Nov is not over yet (D-037); resolved and rejected ones are not open
  });

  test('the resolution time is in working days, from the report to the last resolution; the average is over the timed ones', () => {
    // 2 Nov (Mon) → 4 Nov: 2 days; 2 Nov → 9 Nov (Mon): 5 days, the weekend is not counted
    const f = figures([row('rezolvata', '2026-11-02', '2026-11-05', '2026-11-04'), row('rezolvata', '2026-11-02', '2026-11-05', '2026-11-09')], TODAY);
    expect(f.timed).toBe(2);
    expect(f.avg).toBe(3.5);
  });

  test('a rezolvată without a resolution date is a rezolvată, but not in the average nor in "în termen"', () => {
    const f = figures([row('rezolvata', '2026-11-02', '2026-11-05', '2026-11-04'), row('rezolvata', '2026-11-02', '2026-11-05')], TODAY);
    expect(f.resolved).toBe(2);
    expect(f.timed).toBe(1);
    expect(f.avg).toBe(2);
    expect(f.inTime).toBe(1);
  });

  test('"în termen" compares the last resolution with the termen in force (a reopening restarted it, D-015)', () => {
    const f = figures([
      row('rezolvata', '2026-11-02', '2026-11-05', '2026-11-05'), // on the termen day: in time
      row('rezolvata', '2026-11-02', '2026-11-05', '2026-11-06'), // a day late
      row('rezolvata', '2026-11-02', '2026-11-17', '2026-11-16'), // reopened: the termen in force is the new one
    ], TODAY);
    expect(f.timed).toBe(3);
    expect(f.inTime).toBe(2);
  });
});

describe('statistics per category', () => {
  const categories = [{ id: 1, name: 'Animale pe domeniu public', slaDays: 3 }, { id: 2, name: 'Străzi și iluminat', slaDays: 30 }, { id: 3, name: 'Parcuri', slaDays: 30 }];

  test('every category, the ones with most sesizări first, then the order of the categories; the total over all', () => {
    const s = statistics([row('noua', '2026-11-20', '2026-12-02'), row('noua', '2026-11-20', '2026-12-02'), row('noua', '2026-11-20', '2026-12-02', null, 'Animale pe domeniu public')],
      categories, TODAY);
    expect(s.today).toBe(TODAY);
    expect(s.total.n).toBe(3);
    expect(s.categories.map(c => [c.name, c.n])).toEqual([['Străzi și iluminat', 2], ['Animale pe domeniu public', 1], ['Parcuri', 0]]);
    expect(s.categories[1]!.slaDays).toBe(3);
  });

  test('"Prea puține date" starts below 3 sesizări', () => {
    expect(MIN_STAT_N).toBe(3);
  });
});
