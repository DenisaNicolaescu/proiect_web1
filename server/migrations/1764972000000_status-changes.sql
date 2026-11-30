-- Up Migration
-- Bucata 11: the status history of DS-002 and DS-011 (D-015). One row per step, by an Operator or Admin (D-022). The reason
-- (D-028: 5–500 characters, trimmed) is kept exactly when the step needs one: to reject, and to reopen a rezolvată or respinsă
-- sesizare; the resolution photo (D-033, D-034) exactly when the step is to rezolvată. Merges (Bucata 12) come later.
CREATE TABLE status_changes (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sesizare_id integer NOT NULL REFERENCES sesizari (id),
  from_status text NOT NULL CHECK (from_status IN ('noua', 'confirmata', 'in-lucru', 'rezolvata', 'respinsa', 'fuzionata')),
  to_status   text NOT NULL CHECK (to_status IN ('noua', 'confirmata', 'in-lucru', 'rezolvata', 'respinsa', 'fuzionata')),
  reason      text CHECK (reason = btrim(reason) AND char_length(reason) BETWEEN 5 AND 500),
  photo_id    integer REFERENCES photos (id),
  changed_by  integer NOT NULL REFERENCES users (id),
  changed_at  timestamptz NOT NULL DEFAULT now(),
  CHECK ((reason IS NOT NULL) = (to_status = 'respinsa' OR from_status IN ('rezolvata', 'respinsa'))),
  CHECK ((photo_id IS NOT NULL) = (to_status = 'rezolvata'))
);
CREATE INDEX status_changes_sesizare_idx ON status_changes (sesizare_id, changed_at, id);
-- D-042 (4), (6): the cleanup of old uploads and the claim of an upload ask whether a status change uses the photo
CREATE INDEX status_changes_photo_idx ON status_changes (photo_id);

-- D-032: one row per Cetățean follower, written in the transaction of the change; the job of Bucata 13 sends them and sets sent_at
CREATE TABLE notification_events (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    integer NOT NULL REFERENCES users (id),
  change_id  integer NOT NULL REFERENCES status_changes (id),
  created_at timestamptz NOT NULL,
  sent_at    timestamptz
);
CREATE INDEX notification_events_unsent_idx ON notification_events (user_id, created_at) WHERE sent_at IS NULL;

-- Down Migration
DROP TABLE notification_events;
DROP TABLE status_changes;
