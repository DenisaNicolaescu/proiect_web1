// The polygon of the area and the streets come only from their GeoJSON files (D-009, D-014 (9)); the migrations create
// the tables and loadGeo puts the rows back after them, in one transaction. Sesizări keep their street as text (D-014),
// so replacing the rows of streets touches nothing else.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import type pg from 'pg';

export const AREA_FILE = fileURLToPath(new URL('../../../docs/design/cartier.geojson', import.meta.url));
export const STREETS_FILE = fileURLToPath(new URL('../../../docs/design/strazi.geojson', import.meta.url));

type Geometry = { type: string; coordinates: unknown };
type Street = { name: string; in_area: boolean; aliases: string[]; geometry: Geometry };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

function features(file: string): unknown[] {
  const json: unknown = JSON.parse(readFileSync(file, 'utf8'));
  if (!isObject(json) || json.type !== 'FeatureCollection' || !Array.isArray(json.features))
    throw new Error(`${basename(file)} nu e un FeatureCollection GeoJSON.`);
  return json.features;
}

const geometryOf = (f: unknown, type: string): Geometry | undefined =>
  isObject(f) && isObject(f.geometry) && f.geometry.type === type ? (f.geometry as Geometry) : undefined;

function readArea(file: string): Geometry {
  const list = features(file);
  const geometry = list.length === 1 ? geometryOf(list[0], 'Polygon') : undefined;
  if (!geometry) throw new Error(`${basename(file)} trebuie să aibă un singur poligon (D-009).`);
  return geometry;
}

function readStreets(file: string): Street[] {
  return features(file).map((f, i) => {
    const p = isObject(f) && isObject(f.properties) ? f.properties : {};
    const aliases = p.aliases ?? [];
    const geometry = geometryOf(f, 'MultiLineString');
    if (typeof p.name !== 'string' || typeof p.in_area !== 'boolean' || !geometry
      || !Array.isArray(aliases) || !aliases.every(a => typeof a === 'string'))
      throw new Error(`${basename(file)}: strada nr. ${i + 1} trebuie să aibă name, in_area, aliases (opțional) și o geometrie MultiLineString (D-014).`);
    return { name: p.name, in_area: p.in_area, aliases, geometry };
  });
}

export async function loadGeo(client: pg.ClientBase, files = { area: AREA_FILE, streets: STREETS_FILE }): Promise<void> {
  // Both files are read and checked before anything changes in the database
  const area = readArea(files.area);
  const streets = readStreets(files.streets);
  const fromGeoJson = (i: number) => `ST_SetSRID(ST_GeomFromGeoJSON($${i}), 4326)::geography`;
  await client.query('BEGIN');
  try {
    await client.query('DELETE FROM neighbourhood_area');
    await client.query(`INSERT INTO neighbourhood_area (id, geom) VALUES (1, ${fromGeoJson(1)})`, [JSON.stringify(area)]);
    await client.query('DELETE FROM streets');
    for (const s of streets)
      await client.query(`INSERT INTO streets (name, in_area, aliases, geom) VALUES ($1, $2, $3, ${fromGeoJson(4)})`,
        [s.name, s.in_area, s.aliases, JSON.stringify(s.geometry)]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
}
