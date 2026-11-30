// D-023: "cât costă interogarea la 10.000 de sesizări?" (brief) as a measured number. `count` sesizări are generated inside
// the polygon of cartier.geojson; the duplicate query of POST /api/sesizari's suggestion (DUPLICATE_SQL, the same text) runs
// with EXPLAIN ANALYZE with the GIST index, then without it; and GET /api/sesizari, which has no pagination, is weighed
// (the risk noted in the Bucata 6 plan). Everything happens in the caller's transaction, which the caller rolls back: the
// index is dropped here, so the function refuses to run outside a transaction.
import { gzipSync } from 'node:zlib';
import { plural } from '@proiect/shared';
import type pg from 'pg';
import { DUPLICATE_SQL } from '../reports/queries.js';
import { listSesizari } from '../sesizari/queries.js';

// The query point: the duplicate pin of the DS-003 mock, on Strada Oslo, in the middle of the area
const POINT = { lat: 45.81445, lon: 24.13315 };
const CATEGORY = 'Străzi și iluminat';

const explain = async (client: pg.ClientBase, params: unknown[]) => {
  await client.query(DUPLICATE_SQL, params); // once, so the plan below is measured on a warm cache
  const { rows } = await client.query<{ 'QUERY PLAN': string }>(`EXPLAIN (ANALYZE, BUFFERS) ${DUPLICATE_SQL}`, params);
  return rows.map(r => r['QUERY PLAN']).join('\n');
};
const kb = (bytes: number) => `${Math.round(bytes / 1024).toLocaleString('ro-RO')} KB`;

export async function measure(client: pg.ClientBase, { count, now }: { count: number; now: Date }): Promise<string> {
  // SAVEPOINT exists only inside a transaction block: outside one, this throws before anything changes
  await client.query('SAVEPOINT masuratoare');
  await client.query('RELEASE SAVEPOINT masuratoare');

  const { rows: [author] } = await client.query<{ id: number }>(
    `INSERT INTO users (email, name, role, password_hash, email_confirmed_at)
     VALUES ('masuratoare@masuratoare.invalid', 'Măsurătoare', 'cetatean', 'fără parolă', $1) RETURNING id`, [now]);
  const { rows: [photo] } = await client.query<{ id: number }>(
    `INSERT INTO photos (large, thumb, uploaded_by, created_at) VALUES ('\\x00', '\\x00', $1, $2) RETURNING id`, [author!.id, now]);
  // Points inside the polygon (ST_GeneratePoints, fixed seed), random subcategory, open or closed status, reported in the last year
  await client.query('SELECT setseed(0.42)');
  await client.query(
    `INSERT INTO sesizari (author_id, subcategory_id, title, description, street, location, status, photo_id, reported_at, due_on)
     SELECT $1, subs[1 + floor(random() * array_length(subs, 1))::int], 'Sesizare generată ' || n, 'Generată pentru măsurătoarea D-023.',
       'Strada Oslo', g::geography, (ARRAY['noua', 'confirmata', 'in-lucru', 'rezolvata', 'respinsa'])[1 + floor(random() * 5)::int], $2,
       $3::timestamptz - random() * interval '365 days', $3::date + 30
     FROM (SELECT row_number() OVER () AS n, d.geom AS g
           FROM neighbourhood_area a, ST_Dump(ST_GeneratePoints(a.geom::geometry, $4, 42)) d) pts,
          (SELECT array_agg(id) AS subs FROM subcategories) s`,
    [author!.id, photo!.id, now, count]);
  await client.query('ANALYZE sesizari');

  const { rows: [cat] } = await client.query<{ id: number }>('SELECT id FROM categories WHERE name = $1', [CATEGORY]);
  const params = [POINT.lon, POINT.lat, cat!.id, now];
  const { rows: [total] } = await client.query<{ n: number }>('SELECT count(*)::int AS n FROM sesizari');
  const { rows: found } = await client.query(DUPLICATE_SQL, params);
  const withIndex = await explain(client, params);
  await client.query('DROP INDEX sesizari_location_idx');
  const withoutIndex = await explain(client, params);

  const started = performance.now();
  const list = await listSesizari(client, {}, now);
  const ms = performance.now() - started;
  const json = Buffer.from(JSON.stringify(list));
  const { rows: [versions] } = await client.query<{ pg: string; postgis: string }>(
    "SELECT current_setting('server_version') AS pg, postgis_lib_version() AS postgis");

  return `# Măsurătoarea interogării de 50 m (D-023)

Generat de \`npm run measure\` pe ${now.toISOString().slice(0, 10)}, PostgreSQL ${versions!.pg}, PostGIS ${versions!.postgis}, pe mașina de dezvoltare.
${plural(count, 'sesizare', 'sesizări')} generate în poligonul din \`docs/design/cartier.geojson\` (\`ST_GeneratePoints\`), cu subcategorie,
status și dată aleatoare (ultimul an); în total ${plural(total!.n, 'sesizare', 'sesizări')} în bază. Totul rulează într-o tranzacție anulată la final.

Interogarea e cea a sugestiei de duplicate de pe DS-003 (\`server/src/reports/queries.ts\`, \`DUPLICATE_SQL\`), pentru pinul
${POINT.lat}, ${POINT.lon} (Strada Oslo) și categoria „${CATEGORY}”: a găsit ${plural(found.length, 'duplicat', 'duplicate')}.

\`\`\`sql
${DUPLICATE_SQL}
\`\`\`

\`ST_DWithin(…, 50)\` lasă PostGIS să folosească indexul GIST \`sesizari_location_idx\`; \`ST_Distance < 50\` scoate exact 50 m (D-030 (1)).

## Cu indexul GIST

\`\`\`text
${withIndex}
\`\`\`

## Fără indexul GIST

\`\`\`text
${withoutIndex}
\`\`\`

## GET /api/sesizari fără paginare

Lista de pe DS-001 cu toate cele ${plural(list.items.length, 'sesizare', 'sesizări')} (fără fuzionate): ${kb(json.length)} de JSON
(${kb(gzipSync(json).length)} cu gzip, pe care serverul nu îl aplică azi), construită în ${Math.round(ms)} ms.
`;
}
