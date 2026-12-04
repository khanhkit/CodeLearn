-- Recreated local POC schema,not recovered original migration. Applied only by explicit migrate command.
CREATE SCHEMA IF NOT EXISTS clab_recreated;
CREATE TABLE IF NOT EXISTS clab_recreated.users(id uuid PRIMARY KEY,role text NOT NULL CHECK(role IN('owner_admin','learner')));
CREATE TABLE IF NOT EXISTS clab_recreated.sessions(token_hash text PRIMARY KEY,owner_id uuid NOT NULL REFERENCES clab_recreated.users(id),csrf_hash text NOT NULL,expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS clab_recreated.exercises(id text NOT NULL,version text NOT NULL,record_hash text NOT NULL,public_view jsonb NOT NULL,published boolean NOT NULL DEFAULT false,PRIMARY KEY(id,version));
CREATE TABLE IF NOT EXISTS clab_recreated.attempts(id uuid PRIMARY KEY,owner_id uuid NOT NULL REFERENCES clab_recreated.users(id),exercise_id text NOT NULL,exercise_version text NOT NULL,mode text NOT NULL CHECK(mode IN('independent','guided')),max_hint_level integer NOT NULL DEFAULT 0 CHECK(max_hint_level BETWEEN 0 AND 3),diagram_viewed boolean NOT NULL DEFAULT false,created_at timestamptz NOT NULL DEFAULT now(),FOREIGN KEY(exercise_id,exercise_version) REFERENCES clab_recreated.exercises(id,version));
CREATE TABLE IF NOT EXISTS clab_recreated.drafts(attempt_id uuid PRIMARY KEY REFERENCES clab_recreated.attempts(id),source text NOT NULL CHECK(octet_length(source)<=32768),revision integer NOT NULL CHECK(revision>0),updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS clab_recreated.help_events(id uuid PRIMARY KEY,attempt_id uuid NOT NULL REFERENCES clab_recreated.attempts(id),level integer NOT NULL CHECK(level BETWEEN 0 AND 3),created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS attempts_owner ON clab_recreated.attempts(owner_id,created_at DESC);
