# CodeLearn autopilot checkpoint 0052 — PostgreSQL background result polling

Date: 2026-12-11 ICT

## Repository and CI

- Repository: `khanhkit/CodeLearn`; branch `poc/initial-implementation`.
- Parent PR head: `592f6f42de5a2ce6f37afb3e46f6979bfa88178a` (split-host PostgreSQL TLS transport commit).
- PR #1 remains Draft/Open and unmerged.
- Latest completed CI at checkpoint: [run #187](https://github.com/khanhkit/CodeLearn/actions/runs/48727701568), FULL SUCCESS (10 jobs) on parent head. It validates PostgreSQL-only app + adapter, native x64/ARM64 E2E, Isolate, GCC 9.2, CodeQL, backup/restore, ARM64 image/SBOM/Trivy/Compose and the split-host Compose/TLS transport guard.
- Run #187 does **not** contain the background polling changes below; those are new local work and require the next CI run.

## Implemented in this checkpoint

- Added `db/011.sql`: `next_poll_at`, `poll_lease_owner`, `poll_lease_expires_at`, `poll_attempt_count` and a partial due-poll index.
- `store.ts` applies all eleven immutable migration files. Backup validation now expects eleven migration hashes; restore carries the new poll state columns automatically.
- Added API background provider-result polling when execution is explicitly enabled. API instances claim up to four due jobs with `FOR UPDATE SKIP LOCKED`; learner GET is only an opportunistic claim/status path and is no longer required for job completion.
- Every poll claim uses a unique per-claim fencing token (not merely a process ID) to prevent an expired lease being reclaimed by the same process and accepting a stale response (ABA race).
- Poll leases are 15 seconds; provider GET timeout is 8 seconds. Pending results schedule two-second retries; transient read-only 5xx/408/409/429 failures use bounded exponential backoff up to 30 seconds. Malformed/permanent provider responses fail closed. Active jobs older than ten minutes become `SYSTEM_FAILED`; expiry sweeps run every five seconds and mark pending/leased outbox entries ambiguous.
- Terminal result updates and accepted-completion writes are fenced by the current poll token. A delayed poll cannot revert a terminal state. API shutdown stops new claims and awaits in-flight poll/dispatch work.
- Added integration checks for (1) completion with no learner GET, (2) transient 503 recovery, (3) concurrent/two-instance polling with exactly one provider GET, and (4) no terminal-state regression.

## Local verification

- `npm run build`: PASS.
- `npm run test:postgres`: **201/201 PASS** on local PostgreSQL 18.6. Includes migration 011, background completion without client polling, transient 503 retry/backoff, two API instances sharing one poll lease, dispatch no-duplicate behavior and encrypted backup/restore.
- `npm test`: **34/34 PASS**.
- `npm run content:validate`: PASS; two repository-owned draft records, 24 testcases, weighted rubrics and corpus/archive hashes. Drafts remain unpublished.
- `npm run check:postgres-only`: PASS; PostgreSQL is the only runtime DB, embedded PostgreSQL is test-only.
- Split-host TLS transport policy: **8/8 PASS**.
- `actionlint`, shell syntax and `git diff --check`: PASS.
- Adapter-specific 27-test suite runs in the native Isolate smoke job with its disposable PostgreSQL; it is not run directly in this workspace because no `DATABASE_URL` is exported here.

## Remaining blockers

- Current background poller has no terminal-job retention/deletion policy, cancellation API, metrics/alerts or production load/failover drill.
- Independent Isolate setuid/seccomp/mount/cgroup/network security review is not complete; review request and evidence packet are in `docs/security/2026-12-11-isolate-independent-review-request.md`.
- No dedicated production execution VM or WireGuard peers are provisioned; split-host Compose and runbook are validated in CI only.
- PostgreSQL storage has row/age caps for runner submissions but no hard tablespace quota; monitoring/alerting and a real disk-full rehearsal remain open.
- Rights/attribution/reviewer approval for candidate tasks, identity/MFA/recovery, privacy/safeguarding/age consent, off-host backup/key custody and restore drill, incident response and private Access/origin controls remain open.
- KitMCP host has no Docker CLI and ext4 free space is below the 10% safety threshold. No local Docker operation, image build or deployment.
- Production `JUDGE0_EXECUTION_ENABLED=false`. No worker deployment, merge, registry push, tunnel, DNS or production credential.

## Readiness

**NOT READY for first deployment or real learner use.** Code-side CI pipeline and the PostgreSQL-only dispatch/poll lifecycle are materially more complete, but production Isolate privilege-boundary approval and a dedicated target host remain hard gates. Terminal retention, monitoring and operator recovery still need implementation and validation.
