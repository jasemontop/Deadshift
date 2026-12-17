SELECT pg_advisory_xact_lock(654901706);
CREATE SCHEMA IF NOT EXISTS deadshift_private;
REVOKE ALL ON SCHEMA deadshift_private FROM PUBLIC;
CREATE TABLE IF NOT EXISTS deadshift_private.survivors (
 id TEXT PRIMARY KEY, handle TEXT NOT NULL UNIQUE, name TEXT NOT NULL, seal TEXT NOT NULL DEFAULT '',
 wave INTEGER NOT NULL DEFAULT 0, kills INTEGER NOT NULL DEFAULT 0,
 balance NUMERIC NOT NULL DEFAULT 0, earned NUMERIC NOT NULL DEFAULT 0, spent NUMERIC NOT NULL DEFAULT 0,
 updated BIGINT NOT NULL, banned BIGINT NOT NULL DEFAULT 0, reason TEXT NOT NULL DEFAULT ''
);
--> statement-breakpoint
-- Only widen the existing integer columns on the first 8.8 startup.
DO $wallet$
BEGIN
 IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='deadshift_private'
    AND table_name='survivors' AND column_name IN ('balance','earned','spent') AND data_type <> 'numeric') THEN
   ALTER TABLE deadshift_private.survivors ALTER COLUMN balance TYPE NUMERIC,
    ALTER COLUMN earned TYPE NUMERIC, ALTER COLUMN spent TYPE NUMERIC;
 END IF;
END $wallet$;
--> statement-breakpoint
ALTER TABLE deadshift_private.survivors ADD COLUMN IF NOT EXISTS daily_day INTEGER NOT NULL DEFAULT -1;
ALTER TABLE deadshift_private.survivors ADD COLUMN IF NOT EXISTS daily_count INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS survivors_wave ON deadshift_private.survivors(wave DESC,handle);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS survivors_kills ON deadshift_private.survivors(kills DESC,handle);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS survivors_balance ON deadshift_private.survivors(balance DESC,handle);
--> statement-breakpoint
ALTER TABLE deadshift_private.survivors ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE deadshift_private.survivors FROM PUBLIC;

CREATE TABLE IF NOT EXISTS deadshift_private.accounts75(
 id TEXT PRIMARY KEY, salt TEXT NOT NULL, verifier TEXT NOT NULL,
 progress TEXT NOT NULL DEFAULT '{}', revision INTEGER NOT NULL DEFAULT 0,
 failures INTEGER NOT NULL DEFAULT 0, attempts_at BIGINT NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS deadshift_private.sessions75(
 token TEXT PRIMARY KEY, player TEXT NOT NULL, created BIGINT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS sessions75_player ON deadshift_private.sessions75(player);
ALTER TABLE deadshift_private.accounts75 ENABLE ROW LEVEL SECURITY;
ALTER TABLE deadshift_private.sessions75 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE deadshift_private.accounts75, deadshift_private.sessions75 FROM PUBLIC;

CREATE TABLE IF NOT EXISTS deadshift_private.letters85 (
 seq BIGSERIAL PRIMARY KEY,
 sender TEXT NOT NULL, recipient TEXT NOT NULL,
 body TEXT NOT NULL, sent BIGINT NOT NULL, seen INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS letters85_from ON deadshift_private.letters85(sender,recipient,seq);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS letters85_to ON deadshift_private.letters85(recipient,sender,seq);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS letters85_new ON deadshift_private.letters85(recipient,seen);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS deadshift_private.blocks85 (
 player TEXT NOT NULL, blocked TEXT NOT NULL, PRIMARY KEY(player,blocked)
);
ALTER TABLE deadshift_private.letters85 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE deadshift_private.letters85 FROM PUBLIC;
ALTER TABLE deadshift_private.blocks85 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE deadshift_private.blocks85 FROM PUBLIC;

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS deadshift_private.helper_payments87 (
 helper TEXT NOT NULL, receipt TEXT NOT NULL, recipient TEXT NOT NULL,
 stamp BIGINT NOT NULL, amount INTEGER NOT NULL CHECK(amount BETWEEN 1 AND 5000000),
 PRIMARY KEY(helper,receipt), CHECK(helper<>recipient)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS helper_payments_time87 ON deadshift_private.helper_payments87(helper,stamp);
ALTER TABLE deadshift_private.helper_payments87 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE deadshift_private.helper_payments87 FROM PUBLIC;

CREATE TABLE IF NOT EXISTS deadshift_private.player_gifts94(
 recipient TEXT NOT NULL,
 receipt TEXT NOT NULL,
 stars BIGINT NOT NULL DEFAULT 0 CHECK(stars>=0),
 hero INTEGER CONSTRAINT gifts_hero96 CHECK(hero BETWEEN 0 AND 30),
 PRIMARY KEY(recipient,receipt),
 UNIQUE(recipient,hero)
);
DO $zeus$
BEGIN
 IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='deadshift_private.player_gifts94'::regclass AND conname='player_gifts94_hero_check') THEN
   ALTER TABLE deadshift_private.player_gifts94 DROP CONSTRAINT player_gifts94_hero_check, ADD CONSTRAINT gifts_hero96 CHECK(hero BETWEEN 0 AND 30);
 END IF;
END $zeus$;
ALTER TABLE deadshift_private.player_gifts94 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE deadshift_private.player_gifts94 FROM PUBLIC;

CREATE TABLE IF NOT EXISTS deadshift_private.player_notices95(
 seq BIGSERIAL PRIMARY KEY,
 recipient TEXT NOT NULL,
 payload TEXT NOT NULL,
 seen INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS notices_by_player95 ON deadshift_private.player_notices95(recipient,seq DESC);
ALTER TABLE deadshift_private.player_notices95 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE deadshift_private.player_notices95 FROM PUBLIC;
