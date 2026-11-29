// Working days (D-004, D-024): the cases of docs/design/mocks/tests/workdays.test.js, plus termene that cross
// Easter, 30 November – 1 December and Christmas / New Year, the inverse, the Romanian time zone and the SLA limits (D-021).
import { expect, test } from 'vitest';
import { addWorkingDays, bucharestDay, holidayList, orthodoxEaster, workingDaysBetween } from '../src/index.js';

test('Orthodox Easter: 2026 = 12 April, 2027 = 2 May, and other known years', () => {
  expect(orthodoxEaster(2026)).toBe('2026-04-12');
  expect(orthodoxEaster(2027)).toBe('2027-05-02');
  expect(orthodoxEaster(2024)).toBe('2024-05-05');
  expect(orthodoxEaster(2025)).toBe('2025-04-20');
  expect(orthodoxEaster(2028)).toBe('2028-04-16');
  expect(orthodoxEaster(1900)).toBe('1900-04-22');
});

test('Orthodox Easter outside 1900–2099 throws: the Julian–Gregorian difference is 13 days only in that range', () => {
  for (const y of [1899, 2100]) expect(() => orthodoxEaster(y)).toThrow(RangeError);
  expect(() => orthodoxEaster(2100)).toThrow(/1900.*2099/);
  expect(() => holidayList(2100)).toThrow(RangeError);
  expect(orthodoxEaster(2099)).toMatch(/^2099-0[45]-\d{2}$/);
});

test('holidayList: one row per date, named, Vinerea Mare / Paști / Rusalii at −2, 0, +1, +49, +50', () => {
  const y26 = holidayList(2026), y27 = holidayList(2027);
  expect(y26).toHaveLength(16); // Rusaliile (a doua zi) falls on 1 June 2026, Ziua Copilului: one row
  expect(y27).toHaveLength(17);
  expect(y26.find(h => h.date === '2026-06-01')?.names).toEqual(['Ziua Copilului', 'Rusaliile (a doua zi)']);
  const moving = (list: typeof y26) => list.filter(h => /Paștele|Vinerea Mare|Rusaliile/.test(h.names.join())).map(h => h.date);
  expect(moving(y26)).toEqual(['2026-04-10', '2026-04-12', '2026-04-13', '2026-05-31', '2026-06-01']);
  expect(moving(y27)).toEqual(['2027-04-30', '2027-05-02', '2027-05-03', '2027-06-20', '2027-06-21']);
  for (const list of [y26, y27]) {
    expect(list.map(h => h.date)).toEqual([...list.map(h => h.date)].sort());
    expect(list.every(h => h.names.length > 0)).toBe(true);
  }
  expect(y26.map(h => h.date)).toEqual(expect.arrayContaining(['2026-01-01', '2026-01-02', '2026-01-06', '2026-01-07',
    '2026-01-24', '2026-05-01', '2026-08-15', '2026-11-30', '2026-12-01', '2026-12-25', '2026-12-26']));
});

test('workingDaysBetween: the cases of the mocks (the report day is not counted)', () => {
  expect(workingDaysBetween('2026-11-15', '2026-11-23')).toBe(6);
  expect(workingDaysBetween('2026-11-15', '2026-11-25')).toBe(8);
  expect(workingDaysBetween('2026-11-27', '2026-12-02')).toBe(1); // 30 Nov and 1 Dec off
  expect(workingDaysBetween('2026-04-09', '2026-04-14')).toBe(1); // Vinerea Mare and Lunea Paștelui off
  expect(workingDaysBetween('2026-11-23', '2026-11-23')).toBe(0);
});

test('addWorkingDays: a termen across Easter 2026', () => {
  // Wed 8 Apr: Thu 9 (1), Fri 10 Vinerea Mare, Sat, Sun 12 Paști, Mon 13 Lunea Paștelui, Tue 14 (2), Wed 15 (3)
  expect(addWorkingDays('2026-04-08', 3)).toBe('2026-04-15');
});

test('addWorkingDays: a termen across 30 November and 1 December 2026', () => {
  // Fri 27 Nov: Sat, Sun, Mon 30 Sfântul Andrei, Tue 1 Dec Ziua Națională, Wed 2 (1), Thu 3 (2), Fri 4 (3)
  expect(addWorkingDays('2026-11-27', 3)).toBe('2026-12-04');
});

test('addWorkingDays: a termen across Christmas, New Year, Boboteaza and Sfântul Ioan', () => {
  // Wed 23 Dec 2026: Thu 24 (1), Fri 25 off, Sat, Sun, Mon 28 (2), Tue 29 (3), Wed 30 (4), Thu 31 (5),
  // Fri 1 Jan off, Sat, Sun, Mon 4 (6), Tue 5 (7), Wed 6 Boboteaza, Thu 7 Sfântul Ioan, Fri 8 (8)
  expect(addWorkingDays('2026-12-23', 5)).toBe('2026-12-31');
  expect(addWorkingDays('2026-12-23', 8)).toBe('2027-01-08');
});

test('addWorkingDays: a sesizare reported on a Saturday counts from Monday', () => {
  expect(addWorkingDays('2026-11-14', 1)).toBe('2026-11-16');
});

test('addWorkingDays is the inverse of workingDaysBetween, for every start day of 2026 and SLA 1–30, and 260', () => {
  for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2027, 0, 1); t += 864e5) {
    const from = new Date(t).toISOString().slice(0, 10);
    for (const n of [1, 2, 3, 5, 10, 15, 30, 260]) {
      const end = addWorkingDays(from, n);
      expect(workingDaysBetween(from, end)).toBe(n);
      // the termen ends on a working day: the day before it holds one working day less
      const before = new Date(Date.parse(end + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
      expect(workingDaysBetween(from, before)).toBe(n - 1);
    }
  }
  expect(addWorkingDays('2026-11-15', 260) > '2027-11-01').toBe(true);
});

test('bucharestDay: the calendar day in Europe/Bucharest, winter (UTC+2) and summer (UTC+3)', () => {
  expect(bucharestDay(new Date('2026-01-15T21:30:00Z'))).toBe('2026-01-15');
  expect(bucharestDay(new Date('2026-01-15T22:30:00Z'))).toBe('2026-01-16');
  expect(bucharestDay(new Date('2026-07-15T20:30:00Z'))).toBe('2026-07-15');
  expect(bucharestDay(new Date('2026-07-15T21:30:00Z'))).toBe('2026-07-16');
});

test('an invalid date or an SLA that is not a whole number from 1 to 260 throws (D-021)', () => {
  for (const n of [0, -1, 261, 2.5, Number.NaN, Infinity]) expect(() => addWorkingDays('2026-11-15', n)).toThrow(RangeError);
  expect(() => addWorkingDays('2026-02-30', 1)).toThrow(/dată invalidă/);
  expect(() => workingDaysBetween('2026-11-15', undefined as unknown as string)).toThrow(/dată invalidă/);
  expect(() => workingDaysBetween('15 nov 2026', '2026-11-23')).toThrow(/dată invalidă/);
  expect(() => bucharestDay(new Date('nu e o dată'))).toThrow(/dată invalidă/);
});

test('workingDaysBetween throws when `to` is before `from` (review PR #2)', () => {
  expect(() => workingDaysBetween('2026-11-23', '2026-11-15')).toThrow(RangeError);
  expect(workingDaysBetween('2026-11-23', '2026-11-23')).toBe(0);
});

test('error messages do not repeat the text received (review PR #2)', () => {
  const input = '<img src=x onerror=alert(1)>';
  const message = (f: () => unknown) => { try { f(); } catch (e) { return (e as Error).message; } return ''; };
  for (const m of [message(() => workingDaysBetween(input, '2026-11-23')), message(() => workingDaysBetween('2026-11-15', input)),
    message(() => addWorkingDays(input, 1)), message(() => addWorkingDays('2026-11-15', input as unknown as number)),
    message(() => orthodoxEaster(input as unknown as number))]) {
    expect(m).not.toBe('');
    expect(m).not.toContain('<img');
  }
});
