// Bucata 6: the termen a person sees (D-037), the Romanian plurals and the age of a sesizare ("acum 10 zile").
import { describe, expect, test } from 'vitest';
import { ageText, plural, subName, termen, termenText, zile } from '../src/sesizare.js';

describe('termen (D-037): today counts while it is a working day', () => {
  test('the due day itself shows 1 working day left', () => {
    expect(termen('noua', '2026-11-27', '2026-11-27')).toEqual({ left: 1 }); // a Friday
  });
  test('a Sunday before a Monday termen shows 1 (the Sunday does not count)', () => {
    expect(termen('confirmata', '2026-11-23', '2026-11-22')).toEqual({ left: 1 });
  });
  test('the days left skip 30 November and 1 December', () => {
    // Thu 26 (today), Fri 27, Wed 2, Thu 3; Sat, Sun, Mon 30 Nov and Tue 1 Dec are not working days
    expect(termen('in-lucru', '2026-12-03', '2026-11-26')).toEqual({ left: 4 });
  });
  test('the days left skip Vinerea Mare and the Easter Monday of 2027', () => {
    // Thu 29 Apr (today), Tue 4 May; Fri 30 Apr, Sat 1 May, Sun 2 May (Easter), Mon 3 May are not working days
    expect(termen('noua', '2027-05-04', '2027-04-29')).toEqual({ left: 2 });
  });
  test('a Saturday right after a Friday termen is late by 1, not 0', () => {
    expect(termen('noua', '2026-11-27', '2026-11-28')).toEqual({ over: 1 });
  });
  test('30 November, a holiday after a Friday termen, is still late by 1', () => {
    expect(termen('noua', '2026-11-27', '2026-11-30')).toEqual({ over: 1 });
  });
  test('late by the working days after the termen', () => {
    expect(termen('noua', '2026-11-27', '2026-12-03')).toEqual({ over: 2 }); // Wed 2 and Thu 3 December
  });
  test('rezolvată, respinsă and fuzionată have no termen', () => {
    for (const st of ['rezolvata', 'respinsa', 'fuzionata'] as const) expect(termen(st, '2026-11-27', '2026-12-03')).toBeNull();
  });
});

describe('texts', () => {
  test('termenText, as on the mocks (slaBadge)', () => {
    expect(termenText({ left: 1 })).toBe('Mai este 1 zi lucrătoare');
    expect(termenText({ left: 5 })).toBe('Mai sunt 5 zile lucrătoare');
    expect(termenText({ over: 20 })).toBe('Termen depășit cu 20 de zile lucrătoare');
  });
  test('plural adds "de" from 20, and for a round hundred', () => {
    expect(plural(1, 'vot', 'voturi')).toBe('1 vot');
    expect(plural(19, 'vot', 'voturi')).toBe('19 voturi');
    expect(plural(20, 'vot', 'voturi')).toBe('20 de voturi');
    expect(plural(101, 'vot', 'voturi')).toBe('101 voturi');
    expect(plural(1248, 'vot', 'voturi')).toBe('1.248 de voturi');
    expect(zile(2)).toBe('2 zile lucrătoare');
  });
  test('ageText in calendar days', () => {
    expect(ageText('2026-11-25', '2026-11-25')).toBe('azi');
    expect(ageText('2026-11-24', '2026-11-25')).toBe('ieri');
    expect(ageText('2026-11-15', '2026-11-25')).toBe('acum 10 zile');
    expect(ageText('2026-11-05', '2026-11-25')).toBe('acum 20 de zile');
    expect(ageText('2026-10-26', '2026-11-25')).toBe('acum 30 de zile');
    expect(ageText('2026-10-25', '2026-11-25')).toBe('acum 1 lună');
    expect(ageText('2026-08-22', '2026-11-25')).toBe('acum 3 luni');
    expect(ageText('2025-11-25', '2026-11-25')).toBe('acum 1 an');
    expect(ageText('2024-09-01', '2026-11-25')).toBe('acum 2 ani');
  });
  test('subName shows "Altele" for the "Altele - …" subcategories', () => {
    expect(subName('Altele - Străzi și Iluminat')).toBe('Altele');
    expect(subName('Groapă')).toBe('Groapă');
  });
});
