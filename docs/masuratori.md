# Măsurătoarea interogării de 50 m (D-023)

Generat de `npm run measure` pe 2026-11-30, PostgreSQL 17.5 (Debian 17.5-1.pgdg110+1), PostGIS 3.5.2, pe mașina de dezvoltare.
10.000 de sesizări generate în poligonul din `docs/design/cartier.geojson` (`ST_GeneratePoints`), cu subcategorie,
status și dată aleatoare (ultimul an); în total 10.000 de sesizări în bază. Totul rulează într-o tranzacție anulată la final.

Interogarea e cea a sugestiei de duplicate de pe DS-003 (`server/src/reports/queries.ts`, `DUPLICATE_SQL`), pentru pinul
45.81445, 24.13315 (Strada Oslo) și categoria „Străzi și iluminat”: a găsit 7 duplicate.

```sql
SELECT s.id, s.title, s.status, sc.name AS subcategory, s.street, round(ST_Distance(s.location, p.g))::int AS distance,
    ST_Y(s.location::geometry) AS lat, ST_X(s.location::geometry) AS lon
  FROM sesizari s JOIN subcategories sc ON sc.id = s.subcategory_id,
    (SELECT ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography AS g) p
  WHERE sc.category_id = $3 AND s.status IN ('noua', 'confirmata', 'in-lucru')
    AND s.reported_at >= $4::timestamptz - interval '720 hours'
    AND ST_DWithin(s.location, p.g, 50) AND ST_Distance(s.location, p.g) < 50
  ORDER BY ST_Distance(s.location, p.g), s.id
```

`ST_DWithin(…, 50)` lasă PostGIS să folosească indexul GIST `sesizari_location_idx`; `ST_Distance < 50` scoate exact 50 m (D-030 (1)).

## Cu indexul GIST

```text
Sort  (cost=23869.16..23869.16 rows=1 width=98) (actual time=0.601..0.602 rows=7 loops=1)
  Sort Key: (st_distance(s.location, '0101000020E610000060764F1E16223840151DC9E53FE84640'::geography, true)), s.id
  Sort Method: quicksort  Memory: 25kB
  Buffers: shared hit=285
  ->  Nested Loop  (cost=39.34..23869.15 rows=1 width=98) (actual time=0.319..0.594 rows=7 loops=1)
        Join Filter: (sc.id = s.subcategory_id)
        Rows Removed by Join Filter: 275
        Buffers: shared hit=285
        ->  Bitmap Heap Scan on sesizari s  (cost=39.34..23842.36 rows=1 width=83) (actual time=0.162..0.495 rows=34 loops=1)
              Filter: ((status = ANY ('{noua,confirmata,in-lucru}'::text[])) AND (reported_at >= ('2026-11-30 19:45:50.216+00'::timestamp with time zone - '720:00:00'::interval)) AND st_dwithin(location, '0101000020E610000060764F1E16223840151DC9E53FE84640'::geography, '50'::double precision, true) AND (st_distance(location, '0101000020E610000060764F1E16223840151DC9E53FE84640'::geography, true) < '50'::double precision))
              Rows Removed by Filter: 1010
              Heap Blocks: exact=231
              Buffers: shared hit=251
              ->  Bitmap Index Scan on sesizari_location_idx  (cost=0.00..39.34 rows=942 width=0) (actual time=0.113..0.113 rows=1044 loops=1)
                    Index Cond: (location && _st_expand('0101000020E610000060764F1E16223840151DC9E53FE84640'::geography, '50'::double precision))
                    Buffers: shared hit=20
        ->  Seq Scan on subcategories sc  (cost=0.00..1.66 rows=9 width=27) (actual time=0.001..0.002 rows=8 loops=34)
              Filter: (category_id = 12)
              Rows Removed by Filter: 43
              Buffers: shared hit=34
Planning:
  Buffers: shared hit=4
Planning Time: 0.872 ms
Execution Time: 0.626 ms
```

## Fără indexul GIST

```text
Sort  (cost=250472.30..250472.30 rows=1 width=98) (actual time=6.555..6.557 rows=7 loops=1)
  Sort Key: (st_distance(s.location, '0101000020E610000060764F1E16223840151DC9E53FE84640'::geography, true)), s.id
  Sort Method: quicksort  Memory: 25kB
  Buffers: shared hit=267
  ->  Nested Loop  (cost=0.00..250472.29 rows=1 width=98) (actual time=5.654..6.548 rows=7 loops=1)
        Join Filter: (sc.id = s.subcategory_id)
        Rows Removed by Join Filter: 275
        Buffers: shared hit=267
        ->  Seq Scan on sesizari s  (cost=0.00..250445.50 rows=1 width=83) (actual time=5.100..6.433 rows=34 loops=1)
              Filter: ((status = ANY ('{noua,confirmata,in-lucru}'::text[])) AND (reported_at >= ('2026-11-30 19:45:50.216+00'::timestamp with time zone - '720:00:00'::interval)) AND st_dwithin(location, '0101000020E610000060764F1E16223840151DC9E53FE84640'::geography, '50'::double precision, true) AND (st_distance(location, '0101000020E610000060764F1E16223840151DC9E53FE84640'::geography, true) < '50'::double precision))
              Rows Removed by Filter: 9966
              Buffers: shared hit=233
        ->  Seq Scan on subcategories sc  (cost=0.00..1.66 rows=9 width=27) (actual time=0.002..0.002 rows=8 loops=34)
              Filter: (category_id = 12)
              Rows Removed by Filter: 43
              Buffers: shared hit=34
Planning:
  Buffers: shared hit=4
Planning Time: 0.125 ms
JIT:
  Functions: 10
  Options: Inlining false, Optimization false, Expressions true, Deforming true
  Timing: Generation 0.371 ms (Deform 0.165 ms), Inlining 0.000 ms, Optimization 0.242 ms, Emission 4.735 ms, Total 5.348 ms
Execution Time: 6.973 ms
```

## GET /api/sesizari fără paginare

Lista de pe DS-001 cu toate cele 10.000 de sesizări (fără fuzionate): 2.736 KB de JSON
(374 KB cu gzip, pe care serverul nu îl aplică azi), construită în 183 ms.
