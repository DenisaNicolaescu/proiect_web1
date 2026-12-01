// The public statistics of DS-005 (D-016), computed from rows, never written by hand (brief → Definition of Done): the same
// function serves the server and the screenshots' fixtures. The resolution time is in working days (D-024), from the report to the
// last resolution (D-015); "în termen" compares that resolution with the termen in force (a reopening restarted it, D-015).
import { termen, type Category, type FilterStatus, type Status } from './sesizare.js';
import { bucharestDay, workingDaysBetween } from './workdays.js';

/** D-016: a category with fewer sesizări than this shows "Prea puține date" (0–2). */
export const MIN_STAT_N = 3;
const STATUS_COUNTED: readonly FilterStatus[] = ['noua', 'confirmata', 'in-lucru', 'rezolvata', 'respinsa'];
const OPEN: readonly Status[] = ['noua', 'confirmata', 'in-lucru'];

/** One sesizare for the statistics. resolvedAt: its last resolution, while it is rezolvată (null when it has none). */
export interface StatRow { category: string; status: Status; reportedAt: string; dueOn: string; resolvedAt: string | null }

export interface Figures {
  /** every sesizare but the fuzionate (a merged one counts once, through its primary, D-016) */
  n: number;
  resolved: number;
  /** nouă, confirmată, în lucru */
  open: number;
  /** the open ones whose termen is over now */
  over: number;
  /** the rezolvate that have a date of resolution: what `avg` and `inTime` are computed from */
  timed: number;
  /** mean resolution time in working days; null without a timed sesizare */
  avg: number | null;
  /** of the timed ones, resolved on or before the termen in force */
  inTime: number;
  byStatus: Record<FilterStatus, number>;
}
export interface CategoryFigures extends Figures { name: string; slaDays: number }
/** GET /api/statistics; today is the Bucharest day the figures are counted to. */
export interface Statistics { today: string; total: Figures; categories: CategoryFigures[] }

export function figures(rows: StatRow[], today: string): Figures {
  const all = rows.filter(r => r.status !== 'fuzionata');
  const resolved = all.filter(r => r.status === 'rezolvata');
  const open = all.filter(r => OPEN.includes(r.status));
  const timed = resolved.filter(r => r.resolvedAt !== null).map(r => ({ day: bucharestDay(new Date(r.resolvedAt!)), r }));
  const days = timed.map(({ day, r }) => workingDaysBetween(bucharestDay(new Date(r.reportedAt)), day));
  return {
    n: all.length, resolved: resolved.length, open: open.length,
    over: open.filter(r => { const t = termen(r.status, r.dueOn, today); return t !== null && 'over' in t; }).length,
    timed: timed.length, avg: days.length ? days.reduce((a, b) => a + b, 0) / days.length : null,
    inTime: timed.filter(({ day, r }) => day <= r.dueOn).length,
    byStatus: Object.fromEntries(STATUS_COUNTED.map(st => [st, all.filter(r => r.status === st).length])) as Record<FilterStatus, number>,
  };
}

/** The whole neighbourhood and every category (those without sesizări too), the ones with most sesizări first, then in the order of
    `categories` (the order the API lists them in, Q-046). */
export function statistics(rows: StatRow[], categories: Category[], today: string): Statistics {
  const per = categories.map((c, k) => ({ k, c: { ...figures(rows.filter(r => r.category === c.name), today), name: c.name, slaDays: c.slaDays } }))
    .sort((a, b) => b.c.n - a.c.n || a.k - b.k);
  return { today, total: figures(rows, today), categories: per.map(p => p.c) };
}
