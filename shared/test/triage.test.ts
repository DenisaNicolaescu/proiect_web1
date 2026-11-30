// Bucata 11: the steps of the status workflow (D-015, Q-023) and the order of the triage queue (Q-025).
import { describe, expect, test } from 'vitest';
import { NEXT_STATUS, needsReason, triageOrder, type TriageOrderItem } from '../src/triage.js';

describe('the steps (D-015)', () => {
  test('forward one step, respinsă from any open status, reopening to confirmată, none from fuzionată', () => {
    expect(NEXT_STATUS).toEqual({
      'noua': ['confirmata', 'respinsa'], 'confirmata': ['in-lucru', 'respinsa'], 'in-lucru': ['rezolvata', 'respinsa'],
      'rezolvata': ['confirmata'], 'respinsa': ['confirmata'], 'fuzionata': [],
    });
  });
  test('a reason to reject and to reopen, not otherwise', () => {
    expect(needsReason('noua', 'respinsa')).toBe(true);
    expect(needsReason('in-lucru', 'respinsa')).toBe(true);
    expect(needsReason('rezolvata', 'confirmata')).toBe(true);
    expect(needsReason('respinsa', 'confirmata')).toBe(true);
    expect(needsReason('noua', 'confirmata')).toBe(false);
    expect(needsReason('in-lucru', 'rezolvata')).toBe(false);
  });
});

describe('the order of the queue (Q-025)', () => {
  const at = (day: number) => `2026-11-${String(day).padStart(2, '0')}T08:00:00.000Z`;
  const it = (id: number, termen: TriageOrderItem['termen'], votes = 1, day = 10): TriageOrderItem => ({ id, termen, votes, reportedAt: at(day) });
  const order = (items: TriageOrderItem[]) => [...items].sort(triageOrder).map(i => i.id);

  test('late first, most days over first; then the fewest days left', () => {
    expect(order([it(1, { left: 5 }), it(2, { over: 1 }), it(3, { left: 1 }), it(4, { over: 3 })])).toEqual([4, 2, 3, 1]);
  });
  test('on the same SLA: more people affected first, then the lower #id', () => {
    expect(order([it(9, { over: 2 }, 1), it(7, { over: 2 }, 4), it(8, { over: 2 }, 1)])).toEqual([7, 8, 9]);
    expect(order([it(5, { left: 2 }, 3), it(3, { left: 2 }, 3)])).toEqual([3, 5]);
  });
  test('the closed ones (no SLA) last, newest first, whatever their votes', () => {
    expect(order([it(1, null, 50, 3), it(2, { left: 30 }), it(3, null, 0, 20), it(4, null, 9, 20)])).toEqual([2, 4, 3, 1]);
  });
});
