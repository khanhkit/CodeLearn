-- Durable PostgreSQL-only dispatch queue with a lease and an ambiguity fence.
ALTER TABLE clab_recreated.execution_jobs
  ADD COLUMN IF NOT EXISTS stdin text NOT NULL DEFAULT '' CHECK (octet_length(stdin)<=32768),
  ADD COLUMN IF NOT EXISTS dispatch_state text NOT NULL DEFAULT 'NOT_QUEUED',
  ADD COLUMN IF NOT EXISTS dispatch_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS dispatched_at timestamptz;

ALTER TABLE clab_recreated.execution_jobs
  DROP CONSTRAINT IF EXISTS execution_jobs_dispatch_state_check;
ALTER TABLE clab_recreated.execution_jobs
  ADD CONSTRAINT execution_jobs_dispatch_state_check
  CHECK (dispatch_state IN ('NOT_QUEUED','READY','SUBMITTING','SUBMITTED','AMBIGUOUS','REJECTED'));

-- Previously active rows with no stored provider token crossed the old request-path
-- submission boundary without a durable dispatch record. Do not replay these rows.
UPDATE clab_recreated.execution_jobs
SET state='SYSTEM_FAILED',
    dispatch_state='AMBIGUOUS',
    result_public='{"error":"RUNNER_SUBMISSION_UNCONFIRMED"}'::jsonb,
    updated_at=now()
WHERE state IN ('QUEUED','RUNNING') AND provider_tokens='[]'::jsonb;

UPDATE clab_recreated.execution_jobs
SET dispatch_state='SUBMITTED',
    dispatched_at=COALESCE(dispatched_at,updated_at)
WHERE provider_tokens<>'[]'::jsonb AND dispatch_state='NOT_QUEUED';

CREATE TABLE IF NOT EXISTS clab_recreated.execution_outbox (
  id uuid PRIMARY KEY,
  job_id uuid NOT NULL UNIQUE REFERENCES clab_recreated.execution_jobs(id) ON DELETE CASCADE,
  event_type text NOT NULL DEFAULT 'DISPATCH' CHECK (event_type='DISPATCH'),
  state text NOT NULL DEFAULT 'PENDING'
    CHECK (state IN ('PENDING','LEASED','DELIVERED','AMBIGUOUS','DEAD')),
  available_at timestamptz NOT NULL DEFAULT now(),
  attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count BETWEEN 0 AND 10),
  lease_owner text,
  lease_expires_at timestamptz,
  heartbeat_at timestamptz,
  last_error_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((state='LEASED') = (lease_owner IS NOT NULL AND lease_expires_at IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS execution_outbox_pending
  ON clab_recreated.execution_outbox(available_at,created_at)
  WHERE state='PENDING';
CREATE INDEX IF NOT EXISTS execution_outbox_expired_lease
  ON clab_recreated.execution_outbox(lease_expires_at)
  WHERE state='LEASED';
CREATE INDEX IF NOT EXISTS execution_jobs_dispatch_state
  ON clab_recreated.execution_jobs(dispatch_state,created_at)
  WHERE state IN ('QUEUED','RUNNING');

-- The app owns outbox rows. The Isolate adapter does not need access to this queue.
