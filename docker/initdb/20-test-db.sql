-- The test database (D-023): same PostGIS instance, separate from the dev data in "sesizari".
-- Runs only when the db volume is created for the first time.
CREATE DATABASE sesizari_test;
\connect sesizari_test
CREATE EXTENSION IF NOT EXISTS postgis;
