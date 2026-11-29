// Bucata 3: the reference tables (D-004, D-009, D-014, D-021) on the real PostGIS of D-023.
// global-setup.ts has already undone every migration and run them again on sesizari_test.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { AREA_FILE, STREETS_FILE, loadGeo } from '../src/db/geo.js';
import { migrate } from '../src/db/migrate.js';

const url = process.env.TEST_DATABASE_URL ?? '';
const client = new pg.Client({ connectionString: url });
beforeAll(() => client.connect());
afterAll(() => client.end());

const rows = async <T extends pg.QueryResultRow>(sql: string, params: unknown[] = []) =>
  (await client.query<T>(sql, params)).rows;

// D-004 and Interview.md (Primăria's reply no. 93006/16.11.2026), in the order of CATEGORY_TREE in docs/design/mocks/shared.js;
// "Pistă blocată" corrects Primăria's "Pista blocată" (D-004)
const CATEGORIES: [string, number, string[]][] = [
  ['Animale pe domeniu public', 3, ['Câine agresiv', 'Animal fără lesă', 'Animal mort abandonat']],
  ['Salubritate', 3, ['Stradă murdară', 'Deșeuri abandonate', 'Coș de gunoi lipsă sau deteriorat', 'Pubele neridicate']],
  ['Utilități', 5, ['Capac lipsă (canalizare, telecomunicații, etc.)', 'Defecte (țevi sparte, branșament gaz, canalizare, hidranți, etc.)']],
  ['Trafic auto, semne de circulație și parcări', 5, ['Semn de circulație lipsă sau deteriorat', 'Semafor defect',
    'Indicator poziționat greșit', 'Parcare neregulamentară', 'Vehicul abandonat']],
  ['Fumat în spații interzise', 5, ['Restaurant/Bar/Club/Cafenea', 'Terasă închisă', 'Administrație Publică', 'Transport Public',
    'Loc de joacă', 'Instituție de învățământ']],
  ['Transport în comun', 10, ['Stații de autobuz', 'Autobuz']],
  ['Angajați în serviciul public', 10, ['Personal cu comportament abuziv', 'Personal cu comportament inadecvat']],
  ['Vandalism', 15, ['Bănci', 'Locuri de joacă', 'Stâlpi de iluminat', 'Semnalizare rutieră', 'Stâlpi delimitare']],
  ['Parcuri și spații verzi', 15, ['Spațiu verde neîngrijit', 'Lipsă iluminat', 'Alee în parc blocată', 'Loc de joacă deteriorat',
    'Copac cu risc de prăbușire']],
  ['Bicicliști', 15, ['Pistă blocată', 'Pistă deteriorată', 'Semnalizare greșită', 'Semnalizare deteriorată']],
  ['Protecția Mediului', 15, ['Protecția Mediului']],
  ['Străzi și iluminat', 30, ['Groapă', 'Stradă inundată', 'Drum înzăpezit sau înghețat', 'Copac prăbușit sau cu risc', 'Stradă blocată',
    'Iluminat public defect / lipsă', 'Capac canalizare lipsă / defect', 'Trotuar deteriorat', 'Altele - Străzi și Iluminat']],
  ['Construcții', 30, ['Construcție ilegală', 'Șantier neîngrădit', 'Construcție periculoasă', 'Construcție dezafectată sau abandonată']],
  ['Diverse', 30, ['Diverse']],
];

// D-014 (4) and (5)
const IN_AREA = ['Aleea Monet', 'Strada Boticelli', 'Strada Cuptorului', 'Strada El Greco', 'Strada Klagenfurt', 'Strada Landshut',
  'Strada Leonardo da Vinci', 'Strada Lisabona', 'Strada Michelangelo', 'Strada Orhideelor', 'Strada Oslo', 'Strada Picasso',
  'Strada Rembrandt', 'Strada Roma', 'Strada Rubens', 'Strada Viena'];
const AROUND = ['Strada Bratislava', 'Strada Deventer', 'Strada Lacul lui Binder', 'Strada Londra', 'Strada Madrid', 'Strada Țiglari'];

describe('categories (D-004, D-021)', () => {
  test('the 14 categories, by SLA then id, with the SLAs of D-004 and the subcategories of Interview.md in Primăria order', async () => {
    const got = await rows<{ name: string; sla_days: number; subs: string[] }>(`
      SELECT c.name, c.sla_days, array_agg(s.name ORDER BY s.id) AS subs
      FROM categories c JOIN subcategories s ON s.category_id = c.id
      GROUP BY c.id ORDER BY c.sla_days, c.id`);
    expect(got.map(r => [r.name, r.sla_days, r.subs])).toEqual(CATEGORIES);
  });

  // 23514: check_violation (1–260, D-021); 22P02: not a whole number
  test.each([['0', '23514'], ['261', '23514'], ['2.5', '22P02']])('an SLA of %s working days is refused (%s)', async (sla, code) => {
    await expect(client.query('UPDATE categories SET sla_days = $1 WHERE name = $2', [sla, 'Diverse'])).rejects.toMatchObject({ code });
  });
});

describe('the neighbourhood area (D-009)', () => {
  test('is exactly the polygon of cartier.geojson, in one row', async () => {
    const file = JSON.parse(readFileSync(AREA_FILE, 'utf8'));
    const got = await rows<{ n: number; same: boolean }>(`
      SELECT count(*)::int AS n, bool_and(ST_Equals(geom::geometry, ST_SetSRID(ST_GeomFromGeoJSON($1), 4326))) AS same
      FROM neighbourhood_area`, [JSON.stringify(file.features[0].geometry)]);
    expect(got[0]).toEqual({ n: 1, same: true });
  });

  test('a second row is refused', async () => {
    await expect(client.query('INSERT INTO neighbourhood_area (id, geom) SELECT 2, geom FROM neighbourhood_area'))
      .rejects.toMatchObject({ code: '23514' });
  });

  // ST_Contains has no geography version in PostGIS; on geography the check is ST_Covers (for Bucata 9)
  test('ST_Covers: a point inside the polygon is covered, one outside is not', async () => {
    const covers = async (lon: number, lat: number) => (await rows<{ c: boolean }>(
      `SELECT ST_Covers(geom, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography) AS c FROM neighbourhood_area`, [lon, lat]))[0]?.c;
    expect(await covers(24.1335, 45.8150)).toBe(true);
    expect(await covers(24.1400, 45.8150)).toBe(false);
  });
});

describe('streets (D-014)', () => {
  test('the 16 streets of the area touch the polygon, the 6 around it do not', async () => {
    const got = await rows<{ name: string; in_area: boolean; touches: boolean }>(`
      SELECT s.name, s.in_area, ST_Intersects(s.geom, a.geom) AS touches
      FROM streets s CROSS JOIN neighbourhood_area a ORDER BY s.name`);
    expect(got.filter(r => r.in_area).map(r => r.name).sort()).toEqual([...IN_AREA].sort());
    expect(got.filter(r => !r.in_area).map(r => r.name).sort()).toEqual([...AROUND].sort());
    expect(got.filter(r => r.touches !== r.in_area)).toEqual([]);
  });

  test('"Botticelli" is an alias of Strada Boticelli, and no other street has one', async () => {
    const got = await rows<{ name: string; aliases: string[] }>(
      `SELECT name, aliases FROM streets WHERE cardinality(aliases) > 0`);
    expect(got).toEqual([{ name: 'Strada Boticelli', aliases: ['Botticelli'] }]);
  });
});

describe('migrate and loadGeo', () => {
  test('running migrate again changes nothing', async () => {
    const count = async () => (await rows<{ n: string }>(`SELECT
      (SELECT count(*) FROM categories) || '/' || (SELECT count(*) FROM subcategories) || '/' ||
      (SELECT count(*) FROM streets) || '/' || (SELECT count(*) FROM neighbourhood_area) AS n`))[0]?.n;
    expect(await count()).toBe('14/53/22/1');
    await migrate(url);
    expect(await count()).toBe('14/53/22/1');
  });

  test('a GeoJSON file of the wrong shape is refused with a clear message, and the rows stay', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'geo-'));
    const bad = join(dir, 'cartier.geojson');
    writeFileSync(bad, JSON.stringify({ type: 'FeatureCollection', features: [] }));
    await expect(loadGeo(client, { area: bad, streets: STREETS_FILE })).rejects.toThrow(/cartier\.geojson.*un singur poligon/);
    const streets = join(dir, 'strazi.geojson');
    writeFileSync(streets, JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: { name: 'X' },
      geometry: { type: 'Point', coordinates: [24.13, 45.81] } }] }));
    await expect(loadGeo(client, { area: AREA_FILE, streets })).rejects.toThrow(/strazi\.geojson/);
    expect((await rows<{ n: number }>('SELECT count(*)::int AS n FROM streets'))[0]?.n).toBe(22);
  });
});
