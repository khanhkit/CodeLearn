-- The Isolate execution adapter stores token status/results in the same PostgreSQL authority as learner jobs.
CREATE TABLE IF NOT EXISTS clab_recreated.runner_submissions (
  token text PRIMARY KEY CHECK (token ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
  status jsonb NOT NULL CHECK (jsonb_typeof(status) = 'object' AND jsonb_typeof(status->'status_id') = 'number'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS runner_submissions_retention
  ON clab_recreated.runner_submissions(created_at);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'codelearn_runner') THEN
    EXECUTE 'GRANT USAGE ON SCHEMA clab_recreated TO codelearn_runner';
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON clab_recreated.runner_submissions TO codelearn_runner';
  END IF;
END;
$$;
