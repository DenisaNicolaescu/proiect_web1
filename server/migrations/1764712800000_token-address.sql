-- Up Migration
-- D-017: a confirmation link confirms only the address it was sent to, and a reset link works only while the account still
-- has the address it was sent to (D-016). The link keeps that address; a change of address makes the old links useless.
ALTER TABLE account_tokens ADD COLUMN email text;
UPDATE account_tokens t SET email = u.email FROM users u WHERE u.id = t.user_id;
ALTER TABLE account_tokens ALTER COLUMN email SET NOT NULL;

-- Down Migration
ALTER TABLE account_tokens DROP COLUMN email;
