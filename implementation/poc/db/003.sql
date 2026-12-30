-- Accepted submissions are the only source of learner completion/progress.
CREATE TABLE IF NOT EXISTS clab_recreated.exercise_completions (
  owner_id uuid NOT NULL REFERENCES clab_recreated.users(id),
  exercise_id text NOT NULL,
  exercise_version text NOT NULL,
  attempt_id uuid NOT NULL REFERENCES clab_recreated.attempts(id),
  classification text NOT NULL CHECK(classification IN ('independent','guided')),
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(owner_id,exercise_id,exercise_version)
);
CREATE INDEX IF NOT EXISTS exercise_completions_owner_completed
  ON clab_recreated.exercise_completions(owner_id,completed_at DESC);