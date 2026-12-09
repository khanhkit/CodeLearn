-- Expand reviewed progressive hints from three levels to the five-stage beginner ladder.
ALTER TABLE clab_recreated.attempts
  DROP CONSTRAINT IF EXISTS attempts_max_hint_level_check;
ALTER TABLE clab_recreated.attempts
  ADD CONSTRAINT attempts_max_hint_level_check CHECK (max_hint_level BETWEEN 0 AND 5);

ALTER TABLE clab_recreated.help_events
  DROP CONSTRAINT IF EXISTS help_events_level_check;
ALTER TABLE clab_recreated.help_events
  ADD CONSTRAINT help_events_level_check CHECK (level BETWEEN 0 AND 5);

CREATE INDEX IF NOT EXISTS execution_jobs_attempt_created
  ON clab_recreated.execution_jobs(attempt_id, created_at DESC, id DESC);