CREATE SCHEMA atlas_private;
REVOKE ALL ON SCHEMA atlas_private FROM PUBLIC, anon, authenticated;
CREATE TABLE atlas_private.accounts (
  subject_key text PRIMARY KEY CHECK (subject_key ~ '^[a-f0-9]{64}$'),
  id uuid NOT NULL UNIQUE,
  profile jsonb NOT NULL CHECK (jsonb_typeof(profile) = 'object')
);
CREATE TABLE atlas_private.projects (
  owner uuid PRIMARY KEY REFERENCES atlas_private.accounts(id) ON DELETE CASCADE,
  current jsonb NOT NULL CHECK (jsonb_typeof(current) = 'object'),
  previous jsonb
);
CREATE TABLE atlas_private.sessions (
  id text PRIMARY KEY CHECK (id ~ '^[a-f0-9]{64}$'),
  value jsonb NOT NULL CHECK (jsonb_typeof(value) = 'object'),
  expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_expiry ON atlas_private.sessions(expires_at);
ALTER TABLE atlas_private.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE atlas_private.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE atlas_private.sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA atlas_private FROM PUBLIC, anon, authenticated;
