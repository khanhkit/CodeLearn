-- Immutable source snapshot per run/submit for reproducible evaluation evidence.
CREATE TABLE IF NOT EXISTS clab_recreated.source_snapshots (
  id uuid PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES clab_recreated.users(id),
  attempt_id uuid NOT NULL REFERENCES clab_recreated.attempts(id),
  source text NOT NULL CHECK(octet_length(source)<=32768),
  content_sha256 text NOT NULL CHECK(content_sha256 ~ '^[a-f0-9]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS source_snapshots_owner_created
  ON clab_recreated.source_snapshots(owner_id,created_at DESC);
ALTER TABLE clab_recreated.execution_jobs
  ADD COLUMN IF NOT EXISTS source_snapshot_id uuid REFERENCES clab_recreated.source_snapshots(id);
