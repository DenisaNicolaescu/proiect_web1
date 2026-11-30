-- Up Migration
-- Bucata 9: reporting (D-033, D-042). A photo row keeps who uploaded it (D-042 (1)) and the size of its large JPEG, for <img>
-- (D-042 (9): null for rows written before); the uploads that no sesizare uses are deleted after 24 hours by created_at (D-042 (4)).
ALTER TABLE photos
  ADD COLUMN uploaded_by integer REFERENCES users (id),
  ADD COLUMN width integer CHECK (width > 0),
  ADD COLUMN height integer CHECK (height > 0);
CREATE INDEX photos_created_at_idx ON photos (created_at);
-- The deletion asks whether a sesizare uses the photo
CREATE INDEX sesizari_photo_idx ON sesizari (photo_id);

-- D-042 (7): the street is one of the 16 official names (D-014 (4)), at most 100 characters, already trimmed (review of PR #5)
ALTER TABLE sesizari ADD CONSTRAINT sesizari_street_length CHECK (street = btrim(street) AND char_length(street) BETWEEN 1 AND 100);

-- Down Migration
ALTER TABLE sesizari DROP CONSTRAINT sesizari_street_length;
DROP INDEX sesizari_photo_idx;
DROP INDEX photos_created_at_idx;
ALTER TABLE photos DROP COLUMN height, DROP COLUMN width, DROP COLUMN uploaded_by;
