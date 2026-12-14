SELECT pg_advisory_xact_lock(654901706);
CREATE SCHEMA IF NOT EXISTS deadshift_private;
REVOKE ALL ON SCHEMA deadshift_private FROM PUBLIC;
CREATE TABLE IF NOT EXISTS deadshift_private.survivors (
 id TEXT PRIMARY KEY, handle TEXT NOT NULL UNIQUE, name TEXT NOT NULL, seal TEXT NOT NULL DEFAULT '',
 wave INTEGER NOT NULL DEFAULT 0, kills INTEGER NOT NULL DEFAULT 0,
 balance INTEGER NOT NULL DEFAULT 0, earned INTEGER NOT NULL DEFAULT 0, spent INTEGER NOT NULL DEFAULT 0,
 updated BIGINT NOT NULL, banned BIGINT NOT NULL DEFAULT 0, reason TEXT NOT NULL DEFAULT ''
);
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
