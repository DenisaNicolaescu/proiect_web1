-- Up Migration
-- Bucata 13: the switch of the notification emails (D-019, D-032) and the unsubscribe token of DS-014 (D-019).
-- notify: on for every account; DS-010 (Bucata 14) and the unsubscribe page change it. Off, the follows stay.
-- unsubscribe_token: one per person, the same in every email and with no expiry (D-019), so unlike the sessions and the links
-- of D-041 (2) it is kept as it is (the email must carry it again); it is made when the first email goes out. It can only
-- stop or restart that person's notification emails, nothing else.
ALTER TABLE users ADD COLUMN notify boolean NOT NULL DEFAULT true;
ALTER TABLE users ADD COLUMN unsubscribe_token text UNIQUE;

-- Down Migration
ALTER TABLE users DROP COLUMN unsubscribe_token;
ALTER TABLE users DROP COLUMN notify;
