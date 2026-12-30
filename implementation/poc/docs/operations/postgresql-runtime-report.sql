-- CodeLearn PostgreSQL runtime diagnostic. Read-only; no source, hidden tests,
-- provider tokens, learner identifiers or result payloads are selected.
-- Run with: psql -X -v ON_ERROR_STOP=1 "$DATABASE_URL" -f postgresql-runtime-report.sql
BEGIN READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';

\echo '=== Sample and database footprint ==='
SELECT now() AS sampled_at,
       current_database() AS database_name,
       current_user AS database_role,
       pg_size_pretty(pg_database_size(current_database())) AS database_size;

\echo '=== Execution job state and age ==='
SELECT state,
       dispatch_state,
       count(*) AS jobs,
       count(*) FILTER (WHERE created_at < now() - interval '8 minutes') AS older_than_8m,
       count(*) FILTER (WHERE created_at < now() - interval '10 minutes') AS older_than_10m,
       min(created_at) AS oldest_created_at
FROM clab_recreated.execution_jobs
GROUP BY state, dispatch_state
ORDER BY state, dispatch_state;

\echo '=== Background result-poll backlog (aggregate only) ==='
SELECT count(*) FILTER (
         WHERE state IN ('QUEUED','RUNNING')
           AND dispatch_state='SUBMITTED'
           AND provider_tokens <> '[]'::jsonb
       ) AS active_submitted_jobs,
       count(*) FILTER (
         WHERE state IN ('QUEUED','RUNNING')
           AND dispatch_state='SUBMITTED'
           AND provider_tokens <> '[]'::jsonb
           AND next_poll_at <= now()
           AND (poll_lease_expires_at IS NULL OR poll_lease_expires_at < now())
       ) AS due_unleased_polls,
       count(*) FILTER (
         WHERE state IN ('QUEUED','RUNNING')
           AND poll_lease_expires_at IS NOT NULL
           AND poll_lease_expires_at < now()
       ) AS expired_poll_leases,
       max(poll_attempt_count) FILTER (WHERE state IN ('QUEUED','RUNNING')) AS max_active_poll_attempts
FROM clab_recreated.execution_jobs;

\echo '=== Dispatch outbox state and lease age ==='
SELECT state,
       count(*) AS events,
       count(*) FILTER (WHERE available_at < now() - interval '30 seconds') AS older_than_30s,
       count(*) FILTER (WHERE lease_expires_at < now()) AS expired_leases,
       max(attempt_count) AS max_attempts,
       min(created_at) AS oldest_created_at
FROM clab_recreated.execution_outbox
GROUP BY state
ORDER BY state;

\echo '=== Runner result-ledger retention ==='
SELECT count(*) AS retained_submissions,
       count(*) FILTER (WHERE created_at < now() - interval '10 minutes') AS older_than_10m,
       min(created_at) AS oldest_created_at,
       max(updated_at) AS newest_updated_at,
       pg_size_pretty(pg_total_relation_size('clab_recreated.runner_submissions')) AS table_and_index_size
FROM clab_recreated.runner_submissions;

\echo '=== Largest application relations ==='
SELECT schemaname,
       relname,
       pg_size_pretty(pg_total_relation_size(relid)) AS total_size,
       n_live_tup AS estimated_live_rows,
       n_dead_tup AS estimated_dead_rows,
       last_autovacuum,
       last_autoanalyze
FROM pg_stat_user_tables
WHERE schemaname='clab_recreated'
ORDER BY pg_total_relation_size(relid) DESC
LIMIT 12;

\echo '=== Database statistics (current database only) ==='
SELECT stats_reset,
       xact_commit,
       xact_rollback,
       deadlocks,
       temp_files,
       pg_size_pretty(temp_bytes) AS temp_bytes
FROM pg_stat_database
WHERE datname=current_database();

COMMIT;
