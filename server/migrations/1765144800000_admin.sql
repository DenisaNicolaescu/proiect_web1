-- Up Migration
-- Bucata 15: DS-006 hides a category or subcategory that has sesizări from the report form instead of deleting it (D-021 (3), Q-038).
-- Its sesizări, the filters, the statistics and the exports keep it: only DS-003 and POST /api/sesizari read this column.
ALTER TABLE categories ADD COLUMN hidden boolean NOT NULL DEFAULT false;
ALTER TABLE subcategories ADD COLUMN hidden boolean NOT NULL DEFAULT false;

-- Down Migration
ALTER TABLE subcategories DROP COLUMN hidden;
ALTER TABLE categories DROP COLUMN hidden;
