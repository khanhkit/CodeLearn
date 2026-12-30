# CodeLearn autopilot checkpoint 0053 — poll-worker hardening and CI migration-count fix

Date: 2026-12-11 ICT

## Repository and CI

- Repo: `khanhkit/CodeLearn`; branch `poc/initial-implementation`.
- Parent head: `eb71c77e09d99cc8b04ca3a9087294a389666c0d` (background polling implementation).
- PR #1 remains Draft/Open, unmerged.
- CI #188 on the parent head passed x64/ARM64 app verification, live E2E, Isolate, GCC, CodeQL and backup/restore, but the ARM64 Compose smoke job failed because two assertions still expected ten migrations after migration 011 was added. The app and PostgreSQL became healthy; the stale count assertion was the failing check.
- Updated both smoke assertions to require eleven migrations. `actionlint` passes. The correction was validated by [CI run #189](https://github.com/khanhkit/CodeLearn/actions/runs/48731171844), FULL SUCCESS.

## Poll worker hardening

- Added unique per-claim fencing tokens for both dispatch and result-poll leases; process IDs alone are not used as claim tokens, preventing an ABA stale-response race if the same API process reclaims an expired lease.
- Expiry sweep now runs every five seconds, marks old active jobs terminal and clears poll leases. It also moves associated pending/leased outbox records to AMBIGUOUS so they cannot be dispatched after the job expires.
- Authenticated GET handles expired tokenless jobs even when background execution is disabled; it no longer leaves old READY jobs indefinitely QUEUED.
- Added integration coverage proving stale tokenless READY jobs expire and their pending outbox cannot be dispatched later.

## Local verification

- `npm run build`: PASS.
- `npm run test:postgres`: **202/202 PASS** on PostgreSQL 18.6. Covers 11 migrations, dispatch outbox, background poll without client GET, transient 503 retry, two-instance single poll, lease fencing, stale READY expiry, no terminal regression and encrypted backup/restore.
- `npm test`: 34/34 PASS.
- `npm run content:validate`: PASS; two importable draft records, 24 testcases, weighted rubrics and source/archive hashes. Drafts remain unpublished.
- `npm run check:postgres-only`: PASS.
- Split-host TLS transport tests: 8/8 PASS.
- `actionlint`, shell syntax and `git diff --check`: PASS.

## Remaining blockers

- The current code changes have not yet passed a full CI run; CI #189 is needed after this commit.
- Terminal-job retention/deletion policy, cancellation, worker metrics/alerts and production load/shutdown/failover tests remain open.
- Independent Isolate setuid/seccomp/mount/cgroup/network security review is not complete; no dedicated production execution VM/WireGuard peers exist.
- PostgreSQL has no hard tablespace quota; storage monitoring and disk-full/restore drills remain open.
- Rights/attribution/reviewer approval, identity/MFA/recovery, privacy/safeguarding/age consent, off-host backup/key custody, incident response and private Access/origin controls remain open.
- KitMCP host has no Docker CLI and ext4 free space remains below 10%; no local Docker operations.
- Production `JUDGE0_EXECUTION_ENABLED=false`; no deployment, merge, registry push, tunnel, DNS or production credential.

## Readiness

**NOT READY for first deployment or real learner use.** PostgreSQL-only app/dispatch/poll code is locally verified; CI migration-count correction, independent security approval and a dedicated target worker remain hard gates.
