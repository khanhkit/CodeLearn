# API Boundaries and State Contracts

- Date: 2026-12-04 ICT
- Status: DESIGN CONTRACT ONLY; no API/server code implemented
- Product: public self-paced C practice, one owner-admin
- Architectural bias: modular monolith; one application instance; isolated execution provider behind an adapter

## 1. API design principles

1. Server is authoritative for identity, quota, problem version, compiler profile, hidden tests, ranking and permissions.
2. Browser sends a source snapshot and selected public problem/version, never a compiler command, arbitrary flags or execution policy.
3. Every attempt and job is bound to an immutable `ProblemVersion`, `TestSuiteVersion`, `ToolchainProfile` and `ExecutionPolicyVersion`.
4. Compile/run is asynchronous even if one job usually finishes quickly. Never hold the main request open while arbitrary C code executes.
5. Every mutating request uses an idempotency key to prevent duplicate jobs, attempts or score awards on retries.
6. Results are append-only evidence. Regrading, policy changes and score corrections create new records/events instead of overwriting history.
7. Do not expose a learner-facing endpoint for reference solutions, hidden tests, raw judge environment, other learners' data or admin-only notes.

## 2. Resource boundaries

- Public catalogue reads may be cached; private learner and admin views require authorization on every request.
- Guest sessions are short-lived and server-created; client-side state does not grant quota.
- At most one execution job is active globally in the initial 1-core profile; queue length and expiry are bounded.
- At most one active job per learner by default; lower guest priority/quotas are configurable by server policy.
- API request concurrency must not let compiler work starve sign-in, progress reads or job polling.
- Admin export and learner-record access require audit events and a purpose/reason field.

## 3. Suggested resource model

### `ProblemVersion`

`id`, `problem_id`, `version`, `source_item_id`, `source_sha256`, `source_page_start`, `source_page_end`, `language`, `standard`, `toolchain_profile_id`, `statement`, `input_contract`, `output_contract`, `constraints`, `public_examples`, `hidden_test_suite_version_id`, `reference_solution_version_id`, `skill_tags`, `prerequisites`, `difficulty_rationale`, `status`, `reviewer_id`, `published_at`.

Rules: immutable after publication; create a new version for any statement/test/toolchain change. Source provenance is mandatory. `language` is per version, never inferred from chapter alone.

### `Attempt`

`id`, `learner_id` or `guest_session_id`, `problem_version_id`, `created_at`, `last_activity_at`, `status`, `source_snapshot_id`, `visibility`, `retention_policy_id`.

An attempt is a learner's work context for one problem version. Multiple runs/submissions may belong to an attempt. Guest attempts are ephemeral and must not be counted as persisted learner history.

### `SourceSnapshot`

`id`, `attempt_id`, `content_hash`, `source_files`, `created_at`, `editor_version`, `language_profile_id`.

Store a content-addressed immutable snapshot for each submitted/run version. Bound file count, source bytes and filename/path syntax. Never trust browser filenames as filesystem paths.

### `ExecutionJob`

`id`, `attempt_id`, `source_snapshot_id`, `job_kind`, `idempotency_key`, `provider`, `provider_job_ref`, `toolchain_profile_id`, `test_suite_version_id`, `execution_policy_version_id`, `state`, `queued_at`, `started_at`, `finished_at`, `result_id`, `failure_reason`.

### `ExecutionResult`

`id`, `job_id`, `compile_status`, `judge_outcome`, `bounded_compile_stderr`, `bounded_stdout`, `bounded_stderr`, `exit_code`, `signal`, `tests_passed`, `tests_total`, `cpu_time`, `wall_time`, `peak_memory`, `output_truncated`, `provider_version`, `created_at`.

Do not store raw hidden test inputs/expected outputs in a learner-readable result. A wrong-answer result reports safe case labels or aggregated counts only.

### `HintRecord`

`id`, `learner_id`, `attempt_id`, `problem_version_id`, `hint_level`, `input_context_hash`, `prompt_version`, `model_provider_version`, `response_text`, `diagram_payload_ref`, `validation_state`, `created_at`, `quota_charge`.

Hints are append-only per request/version. AI hint records are advisory; they never modify an execution result or award correctness.

### `MasteryEvidence`

`id`, `learner_id`, `skill_id`, `problem_version_id`, `attempt_id`, `evidence_kind`, `outcome`, `weight_rule_version`, `occurred_at`, `confidence`.

Derived mastery is a projection over evidence, not a manually overwritten score. Store confidence and insufficient-evidence state.

### `ScoreEvent`

`id`, `learner_id`, `season_id`, `event_type`, `points_delta`, `problem_version_id`, `attempt_id`, `rule_version`, `dedupe_key`, `created_at`, `correction_reason`, `actor_admin_id`.

Use immutable events and a derived season total. Hints, clicks, idle time, retries and raw submission count do not award points. Corrections create compensating events with an admin reason.

### `AuditEvent`

`id`, `actor_id`, `actor_role`, `action`, `target_type`, `target_id`, `purpose_or_reason`, `created_at`, `request_id`, `metadata_minimized`.

Log sensitive admin actions, content publish, ranking correction, learner record access/export, account suspend/delete and security events. Do not put passwords, tokens, raw source or sensitive child data in audit metadata.

## 4. State machines

### 4.1 Problem content

`DRAFT → REVIEW_REQUIRED → READY → PUBLISHED → DEPRECATED`

- `DRAFT`: editable working record; never learner-visible.
- `REVIEW_REQUIRED`: awaiting content/spec/language/rights review.
- `READY`: all required checks pass and a reviewer approves.
- `PUBLISHED`: immutable public version; corrections create a new version.
- `DEPRECATED`: hidden from new discovery but retained for historical attempt reproducibility.

A source corpus row at `NUMBERED_ITEM_LOCATED` is below `DRAFT`: it is only a source marker, not a complete `ProblemVersion`.

### 4.2 Attempt

`OPEN → ACTIVE → COMPLETED` or `OPEN/ACTIVE → ABANDONED/EXPIRED`

An attempt can have several source snapshots and jobs. Completion is a learner/workflow state, not a claim that the problem was accepted. A solved/accepted indicator is derived from the latest valid submission result for the same problem version.

### 4.3 Execution job

`QUEUED → RUNNING → FINISHED` with terminal alternatives `TIMED_OUT`, `CANCELLED`, `REJECTED`, `SYSTEM_FAILED`, `EXPIRED`.

- `QUEUED`: accepted by the platform and waiting for the single available slot.
- `RUNNING`: exact toolchain and policy are pinned; workspace isolated.
- `FINISHED`: process completed; judge outcome is stored separately.
- `TIMED_OUT`: CPU/wall limit reached; full process tree killed and workspace cleaned.
- `CANCELLED`: explicit cancellation; process tree killed and workspace cleaned.
- `REJECTED`: quota, queue or policy limit prevented admission.
- `SYSTEM_FAILED`: runner/provider could not return a trustworthy result; no points/mastery acceptance awarded.
- `EXPIRED`: queue wait exceeded policy; no process started.

A finished process may still be `WRONG_ANSWER`, `COMPILE_ERROR`, `RUNTIME_ERROR` or `ACCEPTED`. Never conflate “process ran” with “solution accepted”.

### 4.4 Hint generation

`REQUESTED → VALIDATING → READY` or `REJECTED/FAILED/EXPIRED`.

Validate quota and user permissions before provider call. Validate response and diagram payload after generation. `READY` does not mean the advice is correct; mark provenance as AI-generated, let the user flag it and keep the deterministic judge separate.

### 4.5 Ranking

Score events are immutable. A season projection is computed from eligible events under a named `rule_version`. Rule changes apply to future seasons or through an explicit rebuild/adjustment plan; never silently recalculate historical totals with a new rule. Corrections are compensating events with reason and audit record.

## 5. Suggested API surface

These routes are illustrative, not an approved framework contract:

### Public/guest

- `GET /api/v1/topics`
- `GET /api/v1/paths`
- `GET /api/v1/problems`
- `GET /api/v1/problems/{slug}`
- `POST /api/v1/guest-sessions`
- `POST /api/v1/guest-sessions/{id}/runs` (only if guest execution is enabled; server quota enforced)

### Learner

- `POST /api/v1/attempts`
- `GET /api/v1/attempts/{id}`
- `POST /api/v1/attempts/{id}/runs`
- `POST /api/v1/attempts/{id}/submissions`
- `GET /api/v1/execution-jobs/{id}`
- `POST /api/v1/attempts/{id}/hints`
- `GET /api/v1/me/attempts`
- `GET /api/v1/me/progress`
- `GET /api/v1/leaderboard`
- `PATCH /api/v1/me/preferences` (privacy and rank visibility)
- `POST /api/v1/me/export-requests`
- `POST /api/v1/me/deletion-requests`

### Owner-admin

- `GET /api/v1/admin/learners`
- `GET /api/v1/admin/learners/{id}`
- `GET /api/v1/admin/learners/{id}/attempts`
- `POST /api/v1/admin/learners/{id}/suspend` / `reactivate`
- `POST /api/v1/admin/problems/import`
- `POST /api/v1/admin/problems/{id}/versions`
- `POST /api/v1/admin/problems/{id}/publish`
- `POST /api/v1/admin/score-events/{id}/corrections`
- `GET /api/v1/admin/audit-events`

Admin routes require an admin session/MFA and audit capture. Never add admin endpoints to the public learner navigation or allow role escalation via self-service profile updates.

## 6. Error contract

Return stable machine-readable codes and safe user-facing descriptions:

- `AUTH_REQUIRED`, `FORBIDDEN`, `ACCOUNT_RESTRICTED`;
- `GUEST_QUOTA_EXCEEDED`, `USER_QUOTA_EXCEEDED`, `QUEUE_FULL`, `QUEUE_EXPIRED`;
- `SOURCE_TOO_LARGE`, `TOO_MANY_FILES`, `INVALID_FILENAME`, `UNSUPPORTED_LANGUAGE_PROFILE`;
- `COMPILE_ERROR`, `RUNTIME_ERROR`, `TIME_LIMIT_EXCEEDED`, `MEMORY_LIMIT_EXCEEDED`, `OUTPUT_LIMIT_EXCEEDED`;
- `RUNNER_UNAVAILABLE`, `SYSTEM_FAILURE`, `CANCELLED`;
- `PROBLEM_VERSION_RETIRED`, `IDEMPOTENCY_CONFLICT`.

Do not expose stack traces, filesystem paths, environment variables, compiler secrets, hidden test cases or other-user identifiers.

## 7. Idempotency and event integrity

- A client-generated request key is scoped to actor + operation and expires after a defined retention window.
- A repeated request with same key and same payload returns the original resource/result; same key with different payload is a conflict.
- Score events deduplicate on a server-generated achievement key bound to problem version, learner and scoring rule.
- Webhooks/provider callbacks are authenticated, replay-safe and idempotently reconciled; never award points directly from an unverified callback.
- Store state transition actor, timestamp, policy version and reason for terminal failure/cancellation.

## 8. Acceptance tests to derive later

1. Guest cannot read learner records, submit hidden tests or request AI hints under the proposed default.
2. Learner A cannot read/modify learner B's attempt, source snapshot, progress, hint or export.
3. Learner cannot request arbitrary compiler options, network access, files or resource limits.
4. Replaying a run/submission request creates one job and one result, not multiple.
5. Queue saturation returns `QUEUE_FULL` or `QUEUE_EXPIRED` without starting an untracked process.
6. Timeout/cancel kills descendants, closes pipes and removes per-job files.
7. Hidden tests and reference solution files are absent from learner-readable responses and static assets.
8. Admin learner-record views/exports and score corrections generate audit events.
9. A ranking correction is append-only and reproducible from the event ledger.
10. AI hint/diagram failures leave compile/test result state unchanged.

---
This contract is deliberately provider/framework-neutral. No database schema, API server, container, queue, compiler or execution engine has been implemented or selected by this document.
