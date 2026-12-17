CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY,name TEXT NOT NULL,wave INTEGER NOT NULL,kills INTEGER NOT NULL,wins INTEGER NOT NULL,earned INTEGER NOT NULL,ts INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY,owner TEXT NOT NULL,ts INTEGER NOT NULL,mode TEXT NOT NULL,frame TEXT NOT NULL,title TEXT NOT NULL,secret TEXT NOT NULL,stage INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS members (room TEXT NOT NULL,slot INTEGER NOT NULL,user TEXT NOT NULL,name TEXT NOT NULL,hero INTEGER NOT NULL,skin INTEGER NOT NULL,pet INTEGER NOT NULL,effect INTEGER NOT NULL,ts INTEGER NOT NULL,input TEXT NOT NULL,PRIMARY KEY(room,user),UNIQUE(room,slot));


--> statement-breakpoint
CREATE TABLE IF NOT EXISTS messages (seq INTEGER PRIMARY KEY AUTOINCREMENT,room TEXT NOT NULL,slot INTEGER NOT NULL,name TEXT NOT NULL,message TEXT NOT NULL,ts INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS chat_by_room ON messages(room,seq);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS live_rooms ON rooms(mode,ts);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS survivors (
 id TEXT PRIMARY KEY, handle TEXT NOT NULL UNIQUE, name TEXT NOT NULL, seal TEXT NOT NULL DEFAULT '',
 wave INTEGER NOT NULL DEFAULT 0, kills INTEGER NOT NULL DEFAULT 0,
 balance INTEGER NOT NULL DEFAULT 0, earned INTEGER NOT NULL DEFAULT 0, spent INTEGER NOT NULL DEFAULT 0,
 daily_day INTEGER NOT NULL DEFAULT -1, daily_count INTEGER NOT NULL DEFAULT 0,
 updated BIGINT NOT NULL, banned BIGINT NOT NULL DEFAULT 0, reason TEXT NOT NULL DEFAULT ''
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS survivors_wave ON survivors(wave DESC,handle);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS survivors_kills ON survivors(kills DESC,handle);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS survivors_balance ON survivors(balance DESC,handle);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS live6 (id TEXT PRIMARY KEY,name TEXT,ts INTEGER NOT NULL,playing INTEGER NOT NULL,watch INTEGER NOT NULL DEFAULT 0,scene TEXT DEFAULT '',place TEXT NOT NULL DEFAULT 'Lobby');
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS news6 (k TEXT PRIMARY KEY,stamp INTEGER NOT NULL,body TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS plaza7 (id TEXT PRIMARY KEY, name TEXT NOT NULL, zone TEXT NOT NULL, pose TEXT NOT NULL, ts INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS plaza_seen ON plaza7(zone,ts);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS invites7 (recipient TEXT NOT NULL, sender TEXT NOT NULL, inviter TEXT NOT NULL, room TEXT NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY(recipient,sender));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS invite_age ON invites7(ts);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS speech7 (id TEXT PRIMARY KEY, zone TEXT NOT NULL, body TEXT NOT NULL, ts INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS speech_age ON speech7(ts);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS chatter71 (seq INTEGER PRIMARY KEY AUTOINCREMENT, zone TEXT NOT NULL, name TEXT NOT NULL, body TEXT NOT NULL, ts INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS chatter_zone ON chatter71(zone,seq);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS chatter_age ON chatter71(ts);

CREATE TABLE IF NOT EXISTS accounts75(
 id TEXT PRIMARY KEY, salt TEXT NOT NULL, verifier TEXT NOT NULL,
 progress TEXT NOT NULL DEFAULT '{}', revision INTEGER NOT NULL DEFAULT 0,
 failures INTEGER NOT NULL DEFAULT 0, attempts_at BIGINT NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS sessions75(
 token TEXT PRIMARY KEY, player TEXT NOT NULL, created BIGINT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS sessions75_player ON sessions75(player);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS letters85 (
 seq INTEGER PRIMARY KEY AUTOINCREMENT,
 sender TEXT NOT NULL, recipient TEXT NOT NULL,
 body TEXT NOT NULL, sent BIGINT NOT NULL, seen INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS letters85_from ON letters85(sender,recipient,seq);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS letters85_to ON letters85(recipient,sender,seq);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS letters85_new ON letters85(recipient,seen);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS blocks85 (
 player TEXT NOT NULL, blocked TEXT NOT NULL, PRIMARY KEY(player,blocked)
);

CREATE TABLE IF NOT EXISTS helper_payments87 (
 helper TEXT NOT NULL, receipt TEXT NOT NULL, recipient TEXT NOT NULL,
 stamp BIGINT NOT NULL, amount INTEGER NOT NULL CHECK(amount BETWEEN 1 AND 5000000),
 PRIMARY KEY(helper,receipt), CHECK(helper<>recipient)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS helper_payments_time87 ON helper_payments87(helper,stamp);
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS credit_helper_payment87 AFTER INSERT ON helper_payments87
BEGIN
 UPDATE survivors SET balance=balance+NEW.amount WHERE id=NEW.recipient;
END;

CREATE TABLE IF NOT EXISTS player_gifts94(
 recipient TEXT NOT NULL,
 receipt TEXT NOT NULL,
 stars INTEGER NOT NULL DEFAULT 0 CHECK(stars>=0),
 hero INTEGER CHECK(hero BETWEEN 0 AND 30),
 PRIMARY KEY(recipient,receipt),
 UNIQUE(recipient,hero)
);

-- Private receipts. Acknowledging these never grants or spends currency.
CREATE TABLE IF NOT EXISTS player_notices95(
 seq INTEGER PRIMARY KEY AUTOINCREMENT,
 recipient TEXT NOT NULL,
 payload TEXT NOT NULL,
 seen INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS notices_by_player95 ON player_notices95(recipient,seq DESC);
