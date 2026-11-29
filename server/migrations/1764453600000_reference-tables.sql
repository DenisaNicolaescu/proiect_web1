-- Up Migration
-- Bucata 3: the reference tables. The rows of neighbourhood_area and streets come from docs/design/cartier.geojson
-- and docs/design/strazi.geojson, loaded by loadGeo (server/src/db/geo.ts) after the migrations (D-009, D-014 (9)).

-- Aria cartierului (D-009): one polygon, no buffer. A point is inside when ST_Covers(geom, point): ST_Contains has
-- no geography version in PostGIS.
CREATE TABLE neighbourhood_area (
  id   smallint PRIMARY KEY CHECK (id = 1),
  geom geography(Polygon, 4326) NOT NULL
);

-- D-014: the 16 streets of the area (in_area) and the 6 known around it, with their other spellings
CREATE TABLE streets (
  id      integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name    text NOT NULL UNIQUE,
  in_area boolean NOT NULL,
  aliases text[] NOT NULL DEFAULT '{}',
  geom    geography(MultiLineString, 4326) NOT NULL
);

-- D-004: the SLA is set on the main category and inherited by its subcategories; D-021 (1): 1 to 260 working days.
-- Order (answer to A2, Bucata 3): categories by sla_days, then id; subcategories by id.
CREATE TABLE categories (
  id       integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name     text NOT NULL UNIQUE,
  sla_days integer NOT NULL CHECK (sla_days BETWEEN 1 AND 260)
);

CREATE TABLE subcategories (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id integer NOT NULL REFERENCES categories (id),
  name        text NOT NULL,
  UNIQUE (category_id, name)
);

-- The 14 categories of Primăria's reply no. 93006/16.11.2026 (Interview.md) with the default SLAs of D-004, in the order
-- of CATEGORY_TREE in docs/design/mocks/shared.js. An Admin changes them later (D-021).
INSERT INTO categories (name, sla_days) VALUES
  ('Animale pe domeniu public', 3),
  ('Salubritate', 3),
  ('Utilități', 5),
  ('Trafic auto, semne de circulație și parcări', 5),
  ('Fumat în spații interzise', 5),
  ('Transport în comun', 10),
  ('Angajați în serviciul public', 10),
  ('Vandalism', 15),
  ('Parcuri și spații verzi', 15),
  ('Bicicliști', 15),
  ('Protecția Mediului', 15),
  ('Străzi și iluminat', 30),
  ('Construcții', 30),
  ('Diverse', 30);

-- Their subcategories, in Primăria's order; "Pistă blocată" corrects Primăria's "Pista blocată" (D-004) (the rows of one VALUES list get their ids in this order)
INSERT INTO subcategories (category_id, name) VALUES
  ((SELECT id FROM categories WHERE name = 'Animale pe domeniu public'), 'Câine agresiv'),
  ((SELECT id FROM categories WHERE name = 'Animale pe domeniu public'), 'Animal fără lesă'),
  ((SELECT id FROM categories WHERE name = 'Animale pe domeniu public'), 'Animal mort abandonat'),
  ((SELECT id FROM categories WHERE name = 'Salubritate'), 'Stradă murdară'),
  ((SELECT id FROM categories WHERE name = 'Salubritate'), 'Deșeuri abandonate'),
  ((SELECT id FROM categories WHERE name = 'Salubritate'), 'Coș de gunoi lipsă sau deteriorat'),
  ((SELECT id FROM categories WHERE name = 'Salubritate'), 'Pubele neridicate'),
  ((SELECT id FROM categories WHERE name = 'Utilități'), 'Capac lipsă (canalizare, telecomunicații, etc.)'),
  ((SELECT id FROM categories WHERE name = 'Utilități'), 'Defecte (țevi sparte, branșament gaz, canalizare, hidranți, etc.)'),
  ((SELECT id FROM categories WHERE name = 'Trafic auto, semne de circulație și parcări'), 'Semn de circulație lipsă sau deteriorat'),
  ((SELECT id FROM categories WHERE name = 'Trafic auto, semne de circulație și parcări'), 'Semafor defect'),
  ((SELECT id FROM categories WHERE name = 'Trafic auto, semne de circulație și parcări'), 'Indicator poziționat greșit'),
  ((SELECT id FROM categories WHERE name = 'Trafic auto, semne de circulație și parcări'), 'Parcare neregulamentară'),
  ((SELECT id FROM categories WHERE name = 'Trafic auto, semne de circulație și parcări'), 'Vehicul abandonat'),
  ((SELECT id FROM categories WHERE name = 'Fumat în spații interzise'), 'Restaurant/Bar/Club/Cafenea'),
  ((SELECT id FROM categories WHERE name = 'Fumat în spații interzise'), 'Terasă închisă'),
  ((SELECT id FROM categories WHERE name = 'Fumat în spații interzise'), 'Administrație Publică'),
  ((SELECT id FROM categories WHERE name = 'Fumat în spații interzise'), 'Transport Public'),
  ((SELECT id FROM categories WHERE name = 'Fumat în spații interzise'), 'Loc de joacă'),
  ((SELECT id FROM categories WHERE name = 'Fumat în spații interzise'), 'Instituție de învățământ'),
  ((SELECT id FROM categories WHERE name = 'Transport în comun'), 'Stații de autobuz'),
  ((SELECT id FROM categories WHERE name = 'Transport în comun'), 'Autobuz'),
  ((SELECT id FROM categories WHERE name = 'Angajați în serviciul public'), 'Personal cu comportament abuziv'),
  ((SELECT id FROM categories WHERE name = 'Angajați în serviciul public'), 'Personal cu comportament inadecvat'),
  ((SELECT id FROM categories WHERE name = 'Vandalism'), 'Bănci'),
  ((SELECT id FROM categories WHERE name = 'Vandalism'), 'Locuri de joacă'),
  ((SELECT id FROM categories WHERE name = 'Vandalism'), 'Stâlpi de iluminat'),
  ((SELECT id FROM categories WHERE name = 'Vandalism'), 'Semnalizare rutieră'),
  ((SELECT id FROM categories WHERE name = 'Vandalism'), 'Stâlpi delimitare'),
  ((SELECT id FROM categories WHERE name = 'Parcuri și spații verzi'), 'Spațiu verde neîngrijit'),
  ((SELECT id FROM categories WHERE name = 'Parcuri și spații verzi'), 'Lipsă iluminat'),
  ((SELECT id FROM categories WHERE name = 'Parcuri și spații verzi'), 'Alee în parc blocată'),
  ((SELECT id FROM categories WHERE name = 'Parcuri și spații verzi'), 'Loc de joacă deteriorat'),
  ((SELECT id FROM categories WHERE name = 'Parcuri și spații verzi'), 'Copac cu risc de prăbușire'),
  ((SELECT id FROM categories WHERE name = 'Bicicliști'), 'Pistă blocată'),
  ((SELECT id FROM categories WHERE name = 'Bicicliști'), 'Pistă deteriorată'),
  ((SELECT id FROM categories WHERE name = 'Bicicliști'), 'Semnalizare greșită'),
  ((SELECT id FROM categories WHERE name = 'Bicicliști'), 'Semnalizare deteriorată'),
  ((SELECT id FROM categories WHERE name = 'Protecția Mediului'), 'Protecția Mediului'),
  ((SELECT id FROM categories WHERE name = 'Străzi și iluminat'), 'Groapă'),
  ((SELECT id FROM categories WHERE name = 'Străzi și iluminat'), 'Stradă inundată'),
  ((SELECT id FROM categories WHERE name = 'Străzi și iluminat'), 'Drum înzăpezit sau înghețat'),
  ((SELECT id FROM categories WHERE name = 'Străzi și iluminat'), 'Copac prăbușit sau cu risc'),
  ((SELECT id FROM categories WHERE name = 'Străzi și iluminat'), 'Stradă blocată'),
  ((SELECT id FROM categories WHERE name = 'Străzi și iluminat'), 'Iluminat public defect / lipsă'),
  ((SELECT id FROM categories WHERE name = 'Străzi și iluminat'), 'Capac canalizare lipsă / defect'),
  ((SELECT id FROM categories WHERE name = 'Străzi și iluminat'), 'Trotuar deteriorat'),
  ((SELECT id FROM categories WHERE name = 'Străzi și iluminat'), 'Altele - Străzi și Iluminat'),
  ((SELECT id FROM categories WHERE name = 'Construcții'), 'Construcție ilegală'),
  ((SELECT id FROM categories WHERE name = 'Construcții'), 'Șantier neîngrădit'),
  ((SELECT id FROM categories WHERE name = 'Construcții'), 'Construcție periculoasă'),
  ((SELECT id FROM categories WHERE name = 'Construcții'), 'Construcție dezafectată sau abandonată'),
  ((SELECT id FROM categories WHERE name = 'Diverse'), 'Diverse');

-- Down Migration
DROP TABLE subcategories;
DROP TABLE categories;
DROP TABLE streets;
DROP TABLE neighbourhood_area;
