-- Durable background provider-result polling with a database lease and retry schedule.
ALTER TABLE clab_recreated.execution_jobs
  ADD COLUMN IF NOT EXISTS next_poll_at timestamptz DEFAULT now(),
  ADD COLUMN IF NOT EXISTS poll_lease_owner text,
  ADD COLUMN IF NOT EXISTS poll_lease_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS poll_attempt_count integer NOT NULL DEFAULT 0;

ALTER TABLE clab_recreated.execution_jobs
  ALTER COLUMN next_poll_at SET DEFAULT now();

ALTER TABLE clab_recreated.execution_jobs
  DROP CONSTRAINT IF EXISTS execution_jobs_poll_lease_check;
ALTER TABLE clab_recreated.execution_jobs
  ADD CONSTRAINT execution_jobs_poll_lease_check
  CHECK ((poll_lease_owner IS NULL) = (poll_lease_expires_at IS NULL));

ALTER TABLE clab_recreated.execution_jobs
  DROP CONSTRAINT IF EXISTS execution_jobs_poll_attempt_count_check;
ALTER TABLE clab_recreated.execution_jobs
  ADD CONSTRAINT execution_jobs_poll_attempt_count_check
  CHECK (poll_attempt_count BETWEEN 0 AND 1000000);

UPDATE clab_recreated.execution_jobs
SET next_poll_at=COALESCE(dispatched_at,updated_at,now())
WHERE provider_tokens<>'[]'::jsonb
  AND state IN ('QUEUED','RUNNING')
  AND next_poll_at IS NULL;

CREATE INDEX IF NOT EXISTS execution_jobs_due_poll
  ON clab_recreated.execution_jobs(next_poll_at,created_at)
  WHERE state IN ('QUEUED','RUNNING')
    AND dispatch_state='SUBMITTED'
    AND provider_tokens<>'[]'::jsonb;
