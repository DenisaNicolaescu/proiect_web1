// Bucata 9: the Stradă field of DS-003 (D-014) and the area check of the pin (D-009), moved from docs/design/mocks/shared.js
// into @proiect/shared (D-031 (2)), so the client and the server (D-042 (7)) use the same code on docs/design/*.geojson.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { insideArea, streetIndex, streetKey, type AreaCollection, type StreetCollection } from '../src/streets.js';

const read = <T>(name: string) => JSON.parse(readFileSync(new URL(`../../docs/design/${name}`, import.meta.url), 'utf8')) as T;
const streets = streetIndex(read<StreetCollection>('strazi.geojson'));
const area = read<AreaCollection>('cartier.geojson');

// Points of Field.md and of the DS-003 mock
const P13 = { lat: 45.81445, lon: 24.13315 }; // the mock's duplicate pin, on Strada Oslo
const OUT = { lat: 45.818, lon: 24.129 }; // north-west of the polygon (mock)

describe('streetKey (D-014 (3)): no case, diacritics, punctuation or prefix', () => {
  test.each([
    ['Strada Oslo', 'oslo'], ['str. oslo', 'oslo'], ['STR OSLO', 'oslo'], ['Aleea Monet', 'monet'], ['Al. Monet', 'monet'],
    ['  Strada   Leonardo da Vinci ', 'leonardo da vinci'], ['Țiglari', 'tiglari'], ['Lacul-lui-Binder', 'lacul lui binder'],
  ])('%s → %s', (text, key) => expect(streetKey(text)).toBe(key));
});

describe('the 16 streets of the area (D-014 (4))', () => {
  test('names: the 16 in_area streets, alphabetical', () => {
    expect(streets.names).toHaveLength(16);
    expect(streets.names[0]).toBe('Aleea Monet');
    expect(streets.names).toContain('Strada Boticelli');
    expect(streets.names).not.toContain('Strada Londra');
  });
});

describe('resolveStreet: the text when the person leaves the field (D-014 (3), (5))', () => {
  test('a name of the area, however written, becomes its official name', () => {
    expect(streets.resolve('str oslo')).toEqual({ status: 'ok', name: 'Strada Oslo' });
    expect(streets.resolve('Botticelli')).toEqual({ status: 'ok', name: 'Strada Boticelli' });
    expect(streets.resolve('aleea monet')).toEqual({ status: 'ok', name: 'Aleea Monet' });
  });
  test('one of the 6 streets around the area is outside; any other name is none; nothing is empty', () => {
    expect(streets.resolve('str londra')).toMatchObject({ status: 'outside' });
    expect(streets.resolve('Strada Florilor')).toEqual({ status: 'none' });
    expect(streets.resolve('  ')).toEqual({ status: 'empty' });
  });
});

describe('streetSuggestions: while typing (D-014 (2))', () => {
  test('the area streets that contain the text, alphabetical; the 6 around never', () => {
    expect(streets.suggestions('oslo')).toEqual(['Strada Oslo']);
    expect(streets.suggestions('botticelli')).toEqual(['Strada Boticelli']);
    expect(streets.suggestions('londra')).toEqual([]);
    expect(streets.suggestions('')).toEqual([]);
    const ro = streets.suggestions('ro');
    expect(ro).toEqual([...ro].sort((a, b) => a.localeCompare(b, 'ro')));
    expect(ro).toContain('Strada Roma');
  });
});

describe('the pin → street rule (D-014 (6))', () => {
  test('the nearest street to the mock pin is Strada Oslo, at a few metres', () => {
    const near = streets.nearest(P13);
    expect(near.name).toBe('Strada Oslo');
    expect(near.d).toBeLessThan(20);
  });
  test('a street chosen by hand stays at most 10 m from the pin; otherwise the nearest one, deduced', () => {
    expect(streets.forPin(P13, 'Strada Oslo', true)).toEqual({ name: 'Strada Oslo', auto: false });
    const far = streets.names.find(n => streets.distance(P13, n) > 10)!;
    expect(streets.forPin(P13, far, true)).toEqual({ name: 'Strada Oslo', auto: true });
    expect(streets.forPin(P13, '', false)).toEqual({ name: 'Strada Oslo', auto: true });
  });
  test('the distance to an unknown street is Infinity', () => {
    expect(streets.distance(P13, 'Strada Florilor')).toBe(Infinity);
  });
});

describe('insideArea (D-009): the polygon of cartier.geojson, no buffer', () => {
  test('the mock pin is inside, a point north-west of the polygon is not', () => {
    expect(insideArea(area, P13)).toBe(true);
    expect(insideArea(area, OUT)).toBe(false);
  });
});
