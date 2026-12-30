-- Authentication, catalogue review and remote execution jobs.
ALTER TABLE clab_recreated.users
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS password_hash text,
  ADD COLUMN IF NOT EXISTS display_name text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active'
    CHECK(status IN ('active','suspended'));
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique
  ON clab_recreated.users(lower(email)) WHERE email IS NOT NULL;
ALTER TABLE clab_recreated.exercises
  ADD COLUMN IF NOT EXISTS private_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS publication_evidence jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE TABLE IF NOT EXISTS clab_recreated.execution_jobs (
  id uuid PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES clab_recreated.users(id),
  attempt_id uuid NOT NULL REFERENCES clab_recreated.attempts(id),
  exercise_id text NOT NULL,
  exercise_version text NOT NULL,
  kind text NOT NULL CHECK(kind IN ('run','submit')),
  state text NOT NULL CHECK(state IN ('QUEUED','RUNNING','FINISHED','COMPILE_ERROR','RUNTIME_ERROR','TIME_LIMIT_EXCEEDED','WRONG_ANSWER','ACCEPTED','SYSTEM_FAILED','REJECTED')),
  idempotency_key text NOT NULL,
  request_hash text NOT NULL,
  provider_tokens jsonb NOT NULL DEFAULT '[]'::jsonb,
  result_public jsonb NOT NULL DEFAULT '{}'::jsonb,
  policy_version text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(owner_id,kind,idempotency_key)
);
CREATE INDEX IF NOT EXISTS execution_jobs_owner_created
  ON clab_recreated.execution_jobs(owner_id,created_at DESC);
CREATE INDEX IF NOT EXISTS execution_jobs_active
  ON clab_recreated.execution_jobs(state,created_at)
  WHERE state IN ('QUEUED','RUNNING');

CREATE UNIQUE INDEX IF NOT EXISTS execution_jobs_one_active_per_owner
  ON clab_recreated.execution_jobs(owner_id)
  WHERE state IN ('QUEUED','RUNNING');