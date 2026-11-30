// Bucata 5: the seed reads Field.md strictly (D-036 (3)): the 22 sesizări inside the area (D-009), with the names of seed.js.
import { readFileSync } from 'node:fs';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { FIELD_FILE, parseField } from '../src/seed/field.js';

const reports = parseField(readFileSync(FIELD_FILE, 'utf8'));
const byId = (id: number) => reports.find(r => r.id === id)!;

describe('parseField on Field.md', () => {
  test('22 sesizări: #01–#23 without #06; #24 is excluded too (D-009)', () => {
    expect(reports.map(r => r.id)).toEqual([1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23]);
  });

  test('#01 field by field; the time is Europe/Bucharest (UTC+2 in November, D-036 (2))', () => {
    expect(byId(1)).toEqual({
      id: 1,
      title: 'Asfalt surpat în jurul capacului de canal și bordură deteriorată',
      category: 'Străzi și iluminat',
      subcategory: 'Capac canalizare lipsă / defect',
      street: 'Strada Michelangelo',
      reper: null,
      lat: 45.81419,
      lon: 24.13381,
      reportedAt: new Date('2026-11-15T10:32:00Z'),
      description: 'Surpare adâncă a stratului de asfalt exact în jurul unui capac de canalizare la colțul intersecției',
    });
  });

  test('#9 and #12: the street nearest the pin, the other one in the reper (D-036 (3)); the one-line title of #23', () => {
    expect([byId(9).street, byId(9).reper]).toEqual(['Strada Lisabona', 'intersecția cu Strada Orhideelor']);
    expect([byId(12).street, byId(12).reper]).toEqual(['Strada Klagenfurt', 'intersecția cu Strada Oslo']);
    expect(reports.filter(r => r.reper !== null).map(r => r.id)).toEqual([9, 12]);
    expect(byId(23).title).toBe('Cablu electric de încărcare auto întins pe trotuar din proprietate privată');
    expect(byId(23).reportedAt).toEqual(new Date('2026-11-15T11:03:00Z'));
  });

  test('a sesizare without one of its lines stops the parse, naming it', () => {
    const text = readFileSync(FIELD_FILE, 'utf8').replace('Coordonate GPS: 45,81455° N, 24,13427° E\n', '');
    expect(() => parseField(text)).toThrow(/#02.*Coordonate GPS/);
  });
});

describe('the names of Field.md exist in the database (D-004)', () => {
  const client = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL ?? '' });
  beforeAll(() => client.connect());
  afterAll(() => client.end());

  test('every category / subcategory pair is one of the 53 subcategories', async () => {
    const { rows } = await client.query<{ pair: string }>(
      "SELECT c.name || ' / ' || s.name AS pair FROM subcategories s JOIN categories c ON c.id = s.category_id");
    const known = new Set(rows.map(r => r.pair));
    expect(reports.filter(r => !known.has(`${r.category} / ${r.subcategory}`)).map(r => r.id)).toEqual([]);
  });
});

describe('the streets of Field.md are streets of the area (D-014, D-036 (3))', () => {
  const client = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL ?? '' });
  beforeAll(() => client.connect());
  afterAll(() => client.end());

  test('every street is one of the 16 in_area streets, and the nearest one to the pin (D-014 (6))', async () => {
    const wrong = [];
    for (const r of reports) {
      const { rows: [near] } = await client.query<{ name: string }>(
        `SELECT name FROM streets WHERE in_area
         ORDER BY ST_Distance(geom, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography) LIMIT 1`, [r.lon, r.lat]);
      if (near?.name !== r.street) wrong.push(`#${r.id} ${r.street} (cea mai apropiată: ${near?.name})`);
    }
    expect(wrong).toEqual([]);
  });
});
