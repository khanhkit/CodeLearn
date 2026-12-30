-- Enforce the owner/attempt relationship for jobs and immutable source snapshots.
CREATE UNIQUE INDEX attempts_id_owner_unique
  ON clab_recreated.attempts(id,owner_id);
CREATE UNIQUE INDEX source_snapshots_id_owner_attempt_unique
  ON clab_recreated.source_snapshots(id,owner_id,attempt_id);

ALTER TABLE clab_recreated.source_snapshots
  DROP CONSTRAINT IF EXISTS source_snapshots_attempt_id_fkey;
ALTER TABLE clab_recreated.source_snapshots
  ADD CONSTRAINT source_snapshots_attempt_owner_fkey
  FOREIGN KEY(attempt_id,owner_id)
  REFERENCES clab_recreated.attempts(id,owner_id);

ALTER TABLE clab_recreated.execution_jobs
  DROP CONSTRAINT IF EXISTS execution_jobs_attempt_id_fkey;
ALTER TABLE clab_recreated.execution_jobs
  ADD CONSTRAINT execution_jobs_attempt_owner_fkey
  FOREIGN KEY(attempt_id,owner_id)
  REFERENCES clab_recreated.attempts(id,owner_id);
ALTER TABLE clab_recreated.execution_jobs
  DROP CONSTRAINT IF EXISTS execution_jobs_source_snapshot_id_fkey;
ALTER TABLE clab_recreated.execution_jobs
  ADD CONSTRAINT execution_jobs_snapshot_owner_attempt_fkey
  FOREIGN KEY(source_snapshot_id,owner_id,attempt_id)
  REFERENCES clab_recreated.source_snapshots(id,owner_id,attempt_id);