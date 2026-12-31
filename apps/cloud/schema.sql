CREATE TABLE IF NOT EXISTS accounts (
  id           TEXT PRIMARY KEY,
  email        TEXT NOT NULL UNIQUE,
  salt         TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  recovery_hash TEXT NOT NULL,
  role         TEXT NOT NULL DEFAULT 'member',
  storage_limit INTEGER NOT NULL DEFAULT 9742459904,
  storage_used  INTEGER NOT NULL DEFAULT 0,
  sequence      INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS devices (
  id          TEXT PRIMARY KEY,
  account     TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  kind        TEXT NOT NULL,
  token_hash  TEXT NOT NULL UNIQUE,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch()),
  last_seen   INTEGER,
  revoked_at  INTEGER
);

CREATE TABLE IF NOT EXISTS invites (
  id          TEXT PRIMARY KEY,
  code_hash   TEXT NOT NULL UNIQUE,
  made_by     TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires_at  INTEGER NOT NULL,
  used_by     TEXT,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS link_codes (
  id          TEXT PRIMARY KEY,
  code_hash   TEXT NOT NULL UNIQUE,
  made_by     TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  device_name TEXT NOT NULL,
  expires_at  INTEGER NOT NULL,
  used_by     TEXT,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS records (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  account     TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL,
  uid         TEXT NOT NULL,
  fields      TEXT NOT NULL,
  clock       TEXT NOT NULL DEFAULT '{}',
  deleted_at  INTEGER,
  sequence    INTEGER NOT NULL DEFAULT 0,
  UNIQUE (account, kind, uid)
);

CREATE TABLE IF NOT EXISTS plays (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  account     TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  uid         TEXT NOT NULL,
  song_uid    TEXT NOT NULL,
  when_at     INTEGER NOT NULL DEFAULT (unixepoch()),
  seconds     INTEGER NOT NULL DEFAULT 0,
  device      TEXT,
  sequence    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS files (
  account     TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  sha256      TEXT NOT NULL,
  size        INTEGER NOT NULL,
  type        TEXT NOT NULL,
  state       TEXT NOT NULL DEFAULT 'stored',
  date_binned INTEGER,
  PRIMARY KEY (account, sha256)
);

CREATE TABLE IF NOT EXISTS signin_attempts (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  account   TEXT REFERENCES accounts(id) ON DELETE CASCADE,
  email     TEXT,
  when_at   INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_records_account_kind ON records(account, kind);
CREATE INDEX IF NOT EXISTS idx_records_account_sequence ON records(account, sequence);
CREATE INDEX IF NOT EXISTS idx_plays_account ON plays(account);
CREATE INDEX IF NOT EXISTS idx_plays_account_sequence ON plays(account, sequence);
CREATE INDEX IF NOT EXISTS idx_devices_account ON devices(account);
CREATE INDEX IF NOT EXISTS idx_invites_code ON invites(code_hash);
CREATE INDEX IF NOT EXISTS idx_link_codes_code ON link_codes(code_hash);
