-- Up Migration
-- Bucata 10: the comments of DS-002, text only (Q-004), 1–1,000 characters after trimming (D-028), oldest first (Q-066).
-- by_operator is set when the comment is written (Q-064): an Operator or Admin comments as "Operator", and a later change of
-- role does not rename old comments. The votes and follows already exist (Bucata 5).
CREATE TABLE comments (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sesizare_id integer NOT NULL REFERENCES sesizari (id),
  user_id     integer NOT NULL REFERENCES users (id),
  by_operator boolean NOT NULL,
  text        text NOT NULL CHECK (text = btrim(text) AND char_length(text) BETWEEN 1 AND 1000),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX comments_sesizare_idx ON comments (sesizare_id, created_at, id);

-- Down Migration
DROP TABLE comments;
