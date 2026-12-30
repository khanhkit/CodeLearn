-- Keep execution-job and completion exercise identity consistent with their attempt.
-- The attempt is the authoritative selected problem/version for learner evidence.
CREATE UNIQUE INDEX attempts_id_owner_exercise_version_unique
  ON clab_recreated.attempts(id,owner_id,exercise_id,exercise_version);

ALTER TABLE clab_recreated.execution_jobs
  DROP CONSTRAINT IF EXISTS execution_jobs_attempt_exercise_fkey;
ALTER TABLE clab_recreated.execution_jobs
  ADD CONSTRAINT execution_jobs_attempt_exercise_fkey
  FOREIGN KEY(attempt_id,owner_id,exercise_id,exercise_version)
  REFERENCES clab_recreated.attempts(id,owner_id,exercise_id,exercise_version);

ALTER TABLE clab_recreated.exercise_completions
  DROP CONSTRAINT IF EXISTS exercise_completions_attempt_exercise_fkey;
ALTER TABLE clab_recreated.exercise_completions
  ADD CONSTRAINT exercise_completions_attempt_exercise_fkey
  FOREIGN KEY(attempt_id,owner_id,exercise_id,exercise_version)
  REFERENCES clab_recreated.attempts(id,owner_id,exercise_id,exercise_version);

CREATE INDEX IF NOT EXISTS help_events_attempt_created
  ON clab_recreated.help_events(attempt_id,created_at DESC);