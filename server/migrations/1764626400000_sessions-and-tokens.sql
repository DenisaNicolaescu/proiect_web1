-- Up Migration
-- Bucata 8: sessions (D-031 (6)) and the links of the account emails (D-016, D-017), each stored only as the SHA-256 hash
-- of its token (D-041 (2)); the length of the account name (D-028). Rows go with their account (ON DELETE CASCADE).

-- D-041 (2): a session lasts 30 days from sign-in; signing out deletes it; a reset deletes all of an account's (D-029)
CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id    integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_user_idx ON sessions (user_id);

-- D-016: one link of each kind per account, so a new link replaces (cancels) the old one; created_at gives the 60 s resend
CREATE TABLE account_tokens (
  user_id    integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind       text NOT NULL CHECK (kind IN ('confirm', 'reset')),
  token_hash text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (user_id, kind)
);

-- D-028: the account name has 2–50 characters, already trimmed
ALTER TABLE users ADD CONSTRAINT users_name_length CHECK (char_length(name) BETWEEN 2 AND 50);

-- Down Migration
ALTER TABLE users DROP CONSTRAINT users_name_length;
DROP TABLE account_tokens;
DROP TABLE sessions;
