CREATE TABLE IF NOT EXISTS cup_presence (
 id text PRIMARY KEY NOT NULL,
 tablet_seen integer NOT NULL DEFAULT 0,
 phone_seen integer NOT NULL DEFAULT 0,
 expires integer NOT NULL
);
CREATE INDEX IF NOT EXISTS cup_presence_expiry ON cup_presence (expires);
