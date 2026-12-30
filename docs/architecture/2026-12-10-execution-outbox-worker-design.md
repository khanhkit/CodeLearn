# CodeLearn execution outbox and worker lease design

Date: 2026-12-10 (ICT)
Status: dispatch implemented in migration 010 and result polling implemented in migration 011. Native x64/ARM64 CI #189 passed the PostgreSQL-only app/dispatch/poll worker, 202/202 PostgreSQL checks per architecture and E2E; CI #187 passed the split-host Compose/TLS configuration guard. Terminal retention cleanup, cancellation, observability and production load/failover validation remain open.

## Why this is the next backend milestone

The current `createExecution()` route persists the immutable source snapshot, `QUEUED` job, stdin and `PENDING` outbox intent atomically, then returns HTTP 202 without calling the provider. The opt-in background dispatcher claims with `FOR UPDATE SKIP LOCKED`, commits `SUBMITTING` and a 30-second lease before external I/O, and atomically persists provider tokens plus `DELIVERED`. Expired/ambiguous submissions fail closed without automatic replay. Migration 011 adds background result polling with PostgreSQL `SKIP LOCKED` claims, a unique per-claim fencing token, 15-second leases, two-second pending cadence and bounded exponential retry backoff. Authenticated GET may opportunistically claim a due poll but is not required for progress; terminal retention cleanup remains open.

The adapter status table `clab_recreated.runner_submissions` is a PostgreSQL-backed provider-token/result ledger in the same cluster as application data. It is not a separate database and is not the learner execution queue. PostgreSQL remains the sole authority for execution jobs, source snapshots, dispatch intent, provider tokens, adapter results, grading results and completion transitions.

## Goals / non-goals

Goals:
- Atomically persist learner intent and dispatch intent.
- Allow multiple API/worker processes without duplicate job claims.
- Recover abandoned work after worker crash using bounded leases and heartbeats.
- Make external-provider ambiguity explicit; never silently re-submit a possibly accepted execution.
- Keep idempotency, immutable source snapshots, owner scoping, grading and accepted-only completion semantics.
- Bound retries, queue depth, execution age and retained provider state.

Non-goals:
- Claim exactly-once execution against a provider that has no idempotency contract.
- Treat a lease as proof that an external process stopped.
- Move learner source/testcases into a second database, cache or worker-local queue.
- Enable production execution before the separate sandbox/security/operations gates pass.

## Implemented dispatch data model (migration 010)

### `execution_outbox`

One durable `DISPATCH` intent per execution job, inserted in the same PostgreSQL transaction as `execution_jobs` and `source_snapshots`. The current migration creates this table with bounded attempt count, lease owner/expiry/heartbeat and stable error code.

Implemented columns:
- `id uuid primary key`
- `job_id uuid not null unique references execution_jobs(id)`
- `event_type text not null check (event_type = 'DISPATCH')`
- `state text not null check (state in ('PENDING','LEASED','DELIVERED','AMBIGUOUS','DEAD'))`
- `available_at timestamptz not null default now()`
- `attempt_count integer not null default 0 check (attempt_count >= 0)`
- `lease_owner text`, `lease_expires_at timestamptz`, `heartbeat_at timestamptz`
- `last_error_code text`, `created_at`, `updated_at`

Indexes: `(available_at, created_at)` for pending work and `(lease_expires_at)` for abandoned leases, partial on relevant states. Keep error fields to stable codes, never raw source, provider secrets or full exception strings.

### `execution_jobs` lease and dispatch fields

Implemented dispatch fields:
- `dispatch_state`: `NOT_QUEUED | READY | SUBMITTING | SUBMITTED | AMBIGUOUS | REJECTED`
- `dispatch_started_at`, `dispatched_at`
- Polling lease fields (`poll_lease_owner`, `poll_lease_expires_at`, `next_poll_at`, `last_polled_at`, `poll_attempt_count`) remain future migration work.
- `provider_tokens` and `runner_submissions` remain in the one PostgreSQL cluster; do not add a second data store.

Do not add an unbounded event log unless audit requirements justify it. The existing `updated_at` plus outbox/job state transitions can be sufficient for the first worker iteration; append-only audit events can be a later, separately scoped change.

## Transaction and worker protocol

1. **API acceptance transaction**: validate request and current attempt/problem as today. Begin transaction; reserve bounded queue capacity under a single database-level lock or an equivalent atomic capacity primitive; insert immutable source snapshot; insert `execution_jobs` in `QUEUED`/`READY`; insert exactly one `execution_outbox` `PENDING` row; commit. Return HTTP 202 and job ID. Do not call the provider in the HTTP handler.
2. **Dispatch claim**: worker claims a small batch using `FOR UPDATE SKIP LOCKED`, updates each outbox row to `LEASED`, assigns a random process-instance lease owner, increments attempt count and sets expiry/heartbeat. Commit before network I/O.
3. **Pre-submit fence**: in a short transaction, transition job `READY -> SUBMITTING` only if the worker still owns an unexpired lease. Persist `dispatch_started_at` before making the external request. This fence makes later lease expiry distinguish never-started work from a possibly accepted external side effect.
4. **Provider call**: send the immutable job payload with fixed policy. No shell/compiler options from the learner. Do not hold a PostgreSQL transaction open over network I/O.
5. **Confirmed submission**: validate every returned provider token; in one transaction persist tokens and `dispatch_state=SUBMITTED`, set job `RUNNING`, and mark outbox `DELIVERED`. A partial/invalid batch response is not treated as success.
6. **Definitive rejection**: only classify as `REJECTED` when provider semantics prove it did not accept the request (for example a documented validation response). Persist a stable failure result and mark the outbox terminal.
7. **Ambiguous submission**: timeout, connection reset after request bytes may have been sent, malformed/partial response, or worker death after `SUBMITTING` but before token persistence means `AMBIGUOUS`. Mark the job `SYSTEM_FAILED` with `RUNNER_SUBMISSION_UNCONFIRMED`; do not automatically resubmit. A provider-side idempotency key or reconciliation API could later permit safe recovery, but Judge0 CE must not be assumed to provide one.
8. **Polling claim**: separate poll workers claim due `RUNNING` jobs with expired/no lease using `FOR UPDATE SKIP LOCKED`; assign a lease and `next_poll_at`. Fetch results outside the transaction, validate token cardinality/order, then persist results and clear lease in a transaction guarded by lease owner + state CAS.
9. **Lease heartbeat**: extend lease only while the worker still owns it and the job remains active. Heartbeat interval must be materially shorter than lease TTL. On heartbeat failure the worker stops initiating new external operations and discards late results unless it can still win the lease/state CAS.
10. **Lease expiry recovery**: expired `LEASED` outbox rows that never reached `SUBMITTING` can return to `PENDING` with bounded backoff. Expired `SUBMITTING` rows with no persisted provider token become `AMBIGUOUS`, never `PENDING`. Expired polling leases are safe to reclaim because polling is read-only/idempotent.
11. **Completion**: keep current transactional compare-and-set from active state to terminal state. Insert/update `exercise_completions` in the same transaction only when a `submit` reaches `ACCEPTED`. Duplicate/late poll responses cannot overwrite a terminal job or downgrade completion.

## Delivery semantics

- PostgreSQL intent creation: atomic with job creation.
- Outbox claim: at-least-once claim attempts with lease ownership.
- External execution dispatch: at-most-once automatic submission when provider idempotency is unavailable; ambiguous outcomes fail closed rather than risk duplicate execution.
- Polling: at-least-once reads, idempotent state application via owner/lease/state CAS.
- Learner-visible completion: one accepted terminal transition, transactionally coupled to completion evidence.

This is deliberately not described as exactly-once processing.

## Operational limits and observability

- Preserve existing global/per-learner active-job caps; enforce them transactionally rather than relying on process-local semaphores.
- Configure bounded dispatch attempts, poll backoff, maximum job age, lease TTL, heartbeat interval, batch size and worker concurrency.
- Expose counts/ages for `PENDING`, `LEASED`, `SUBMITTING`, `AMBIGUOUS`, expired leases and oldest queued job; alert on sustained queue age and ambiguous outcomes.
- Log job UUID, transition, attempt and stable error code only. Do not log source, stdin, hidden testcase IO, provider tokens, credentials or LLM API keys.
- Graceful shutdown stops new claims, renews/finishes or releases only work that has not crossed the external-submit ambiguity fence, then exits within a bounded deadline.
- Keep adapter results in the bounded PostgreSQL `runner_submissions` table and monitor row age/volume. This result ledger is not a replacement for the transactional `execution_outbox` or its lease/heartbeat lifecycle.

## Tests and remaining implementation acceptance

1. Concurrent API requests create one job/outbox pair per idempotency key; conflicting request hash returns 409.
2. Two workers race for the same pending event; exactly one obtains the lease.
3. Worker crashes before `SUBMITTING`; expired lease is safely reclaimed.
4. Worker crashes after `SUBMITTING` and before provider response/token persistence; job becomes ambiguous and no second provider call occurs.
5. Provider returns tokens but DB persistence fails; recovery is ambiguous unless provider supports lookup/idempotency.
6. Provider definitive rejection and 429/backoff behavior follow documented provider semantics.
7. Lease expires during polling; second worker can reclaim, but stale first worker cannot overwrite newer state.
8. Duplicate, reordered, incomplete and malformed provider results fail closed.
9. Terminal jobs cannot be overwritten; accepted completion remains transactionally consistent.
10. Queue caps, max age, retry budget, worker shutdown and metrics behave under load and process restart.
11. Dispatch implementation tests 1–6, 8–9 and 11 are covered by the 205-check PostgreSQL/Fastify integration suite and native x64/ARM64 run #195. Migration 011 implements result-poll leases, `SKIP LOCKED` claims, two-second pending cadence, bounded exponential retry backoff, terminal state fencing and ten-minute job expiry. Tests verify no-client-poll completion, transient 503 recovery and no duplicate poll across two API instances. Terminal retention, observability and production load/shutdown tests remain outstanding.

## Dependencies and release blockers

This worker design does not close the Isolate setuid privilege-boundary findings, dedicated-host firewall/egress policy, production authentication, independent security review, off-host disaster recovery, content rights/review, or privacy/safeguarding requirements. No worker deployment or production `JUDGE0_EXECUTION_ENABLED` enablement is authorized by this design. Keep production execution disabled until the private-beta readiness gate is satisfied.
