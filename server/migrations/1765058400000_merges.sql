-- Up Migration
-- Bucata 12: merge and unmerge (D-005, D-030). A merge deletes and moves nothing: the secondary sesizare gets merged_into_id and
-- status fuzionată, and the votes, comments, photo and followers of the pair are counted together by the queries, so an unmerge
-- only clears the link and puts back the status of before (the from_status of the merge step). A merge and an unmerge are steps
-- of the secondary's status history (D-015); other_id is the primary of the pair in those two steps, and only in them.
ALTER TABLE sesizari ADD COLUMN merged_into_id integer REFERENCES sesizari (id) CHECK (merged_into_id <> id);
CREATE INDEX sesizari_merged_idx ON sesizari (merged_into_id) WHERE merged_into_id IS NOT NULL;
ALTER TABLE status_changes ADD COLUMN other_id integer REFERENCES sesizari (id);
ALTER TABLE status_changes ADD CONSTRAINT status_changes_other_chk CHECK ((other_id IS NOT NULL) = (to_status = 'fuzionata' OR from_status = 'fuzionata'));
CREATE INDEX status_changes_other_idx ON status_changes (other_id) WHERE other_id IS NOT NULL;

-- Down Migration
DROP INDEX status_changes_other_idx;
ALTER TABLE status_changes DROP CONSTRAINT status_changes_other_chk;
ALTER TABLE status_changes DROP COLUMN other_id;
DROP INDEX sesizari_merged_idx;
ALTER TABLE sesizari DROP COLUMN merged_into_id;
