// Working days (D-004, D-024): no weekends, no statutory holidays of the Codul muncii, art. 139; Orthodox Easter by the
// Meeus Julian algorithm + 13 days (valid 1900–2099). Dates are ISO calendar days ("2026-11-15"), counted in UTC;
// bucharestDay() gives the day of an instant in Europe/Bucharest. A copy of the mocks' functions (docs/design/mocks/shared.js).

export const SLA_MIN = 1;
export const SLA_MAX = 260; // D-021: about one year of working days

const DAY = 864e5;
const isoDay = (t: number) => new Date(t).toISOString().slice(0, 10);
const utcDay = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);
const isIsoDate = (t: unknown): t is string =>
  typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t) && isoDay(Date.parse(t + 'T00:00:00Z')) === t;
function parse(t: unknown, fn: string): number {
  if (!isIsoDate(t)) throw new Error(`${fn}: dată invalidă (se așteaptă o zi calendaristică AAAA-LL-ZZ)`); // never echo the input
  return Date.parse(t + 'T00:00:00Z');
}

/** Orthodox Easter Sunday of year y, as an ISO day. Only 1900–2099: the Julian calendar is 13 days behind the
    Gregorian from 1 March 1900 to 28 February 2100; from March 2100 it is 14. */
export function orthodoxEaster(y: number): string {
  if (!Number.isInteger(y) || y < 1900 || y > 2099)
    throw new RangeError('orthodoxEaster: anul e în afara intervalului 1900–2099 (diferența de 13 zile se schimbă în 2100)');
  const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1;
  return isoDay(utcDay(y, month, day) + 13 * DAY);
}

const FIXED_HOLIDAYS: [number, number, string][] = [[1, 1, 'Anul Nou'], [1, 2, 'Anul Nou (a doua zi)'], [1, 6, 'Boboteaza'],
  [1, 7, 'Sfântul Ioan Botezătorul'], [1, 24, 'Ziua Unirii Principatelor Române'], [5, 1, 'Ziua Muncii'], [6, 1, 'Ziua Copilului'],
  [8, 15, 'Adormirea Maicii Domnului'], [11, 30, 'Sfântul Andrei'], [12, 1, 'Ziua Națională a României'], [12, 25, 'Crăciunul'],
  [12, 26, 'Crăciunul (a doua zi)']];

export interface Holiday { date: string; names: string[] }

/** The statutory holidays of year y, one row per date, by date (two names when two fall on one day, e.g. 1 June 2026). */
export function holidayList(y: number): Holiday[] {
  const e = Date.parse(orthodoxEaster(y) + 'T00:00:00Z'), off = (n: number) => isoDay(e + n * DAY);
  const all: [string, string][] = [...FIXED_HOLIDAYS.map(([m, d, name]): [string, string] => [isoDay(utcDay(y, m, d)), name]),
    [off(-2), 'Vinerea Mare'], [off(0), 'Paștele ortodox'], [off(1), 'Paștele ortodox (a doua zi)'],
    [off(49), 'Rusaliile'], [off(50), 'Rusaliile (a doua zi)']];
  const byDate = new Map<string, string[]>();
  for (const [date, name] of all) byDate.set(date, [...(byDate.get(date) ?? []), name]);
  return [...byDate].sort(([a], [b]) => a.localeCompare(b)).map(([date, names]) => ({ date, names }));
}

const holidayCache = new Map<number, Set<string>>();
function isWorkingDay(t: number): boolean {
  const d = new Date(t), wd = d.getUTCDay(), y = d.getUTCFullYear();
  if (wd === 0 || wd === 6) return false;
  let set = holidayCache.get(y);
  if (!set) holidayCache.set(y, (set = new Set(holidayList(y).map(h => h.date))));
  return !set.has(isoDay(t));
}

/** Working days after `from` up to and including `to`; the day of `from` (report or reopening) is not counted.
    `to` before `from` throws. */
export function workingDaysBetween(from: string, to: string): number {
  const start = parse(from, 'workingDaysBetween'), end = parse(to, 'workingDaysBetween');
  if (end < start) throw new RangeError('workingDaysBetween: data de sfârșit e înaintea celei de început');
  let n = 0;
  for (let t = start + DAY; t <= end; t += DAY) if (isWorkingDay(t)) n++;
  return n;
}

/** The day a termen of n working days ends: the n-th working day after `from`. n is a whole number from 1 to 260 (D-021). */
export function addWorkingDays(from: string, n: number): string {
  let t = parse(from, 'addWorkingDays');
  if (!Number.isInteger(n) || n < SLA_MIN || n > SLA_MAX)
    throw new RangeError(`addWorkingDays: SLA-ul trebuie să fie un număr întreg între ${SLA_MIN} și ${SLA_MAX}`);
  for (let left = n; left > 0; ) if (isWorkingDay((t += DAY))) left--;
  return isoDay(t);
}

const bucharest = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit' });
/** The calendar day of an instant in Europe/Bucharest (D-024), as an ISO day. */
export function bucharestDay(instant: Date): string {
  if (Number.isNaN(instant.getTime())) throw new Error('bucharestDay: dată invalidă');
  return bucharest.format(instant);
}
