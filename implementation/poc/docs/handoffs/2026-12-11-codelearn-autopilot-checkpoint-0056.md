# CodeLearn autopilot checkpoint 0056 — PostgreSQL diagnostics and CI #193 green

Date: 2026-12-11 ICT

## Repository and CI state

- Repo: `khanhkit/CodeLearn`; branch `poc/initial-implementation`.
- Latest pushed implementation base: `6797234e0fb6dd5b9e413c17b8dc7b8f6e6d3804` (GSS-encryption bypass prevention for remote TLS).
- PR #1 remains Draft/Open and unmerged.
- [CI run #193](https://github.com/khanhkit/CodeLearn/actions/runs/48779000389): **FULL SUCCESS, 10/10 jobs**.
  - Native x64 and ARM64 PostgreSQL/Fastify integration: 202/202 each.
  - Native x64 and ARM64 app/browser E2E: 25/25 each.
  - Isolate 2.7 sandbox 18/18 and HTTP adapter contract 8/8 on each architecture.
  - Official Judge0 GCC 9.2.0, CodeQL, encrypted backup/restore, ARM64 image build/SBOM/Trivy/Compose smoke all pass.
  - Transport preflight 10/10 including mandatory `PGGSSENCMODE=disable` for remote libpq; live PostgreSQL TLS handshake succeeded, wrong hostname and untrusted CA rejected, loopback bind and runner role privilege checks passed.
- CI #193 artifacts: E2E x64 `16519174507`, ARM64 `16519354492`; app x64 `16518229981`, ARM64 `16519534290`; Isolate x64 `16519443992`, ARM64 `16519049478`; GCC `16518684283`; ARM64 backup cgroup `16520074771`; SBOM `16518939894`; security `16518694779`.
- ARM64 3 GiB/no-swap backup/restore: sampled peak `1,998,958,592` B; cgroup peak `2,004,234,240` B; limit `3,221,225,472` B; swap max 0; oom/oom_kill/oom_group_kill all zero.

## Read-only PostgreSQL runtime report

- Added `docs/operations/postgresql-runtime-report.sql`. It runs a read-only transaction with 5-second statement and 1-second lock timeouts.
- It reports database footprint, execution-job state/age, overdue background polls, expired poll leases, dispatch-outbox state/age, runner result-ledger retention, largest relations and PostgreSQL temp/transaction statistics.
- It never selects learner identifiers, source snapshots, hidden tests, provider tokens or result payloads. It is intended for an operator snapshot, not production monitoring, alerting, deletion or quota enforcement.
- Added a private-PoC runbook invocation and root/POC README links.
- Added integration assertions that execute all seven aggregate SELECTs against the disposable PostgreSQL fixture and check that sensitive columns are not selected.

## Local verification after diagnostics addition

- `npm run test:postgres`: **204/204 PASS** (the previous native CI suite is 202/202; the two new report-specific checks are local-only pending CI #194).
- `npm test`: 34/34 PASS.
- `npm run build`: PASS.
- `npm run content:validate`: PASS; two importable drafts, 24 testcases, weighted rubrics and source/archive hashes; drafts remain unpublished.
- `npm run check:postgres-only`: PASS.
- `test-isolate-runner-tls.sh`: 10/10 PASS.
- `actionlint`, shell syntax and `git diff --check`: PASS.

## Readiness blockers

- Independent Isolate setuid/seccomp/mount/cgroup/network security review is not complete.
- No dedicated production execution VM or WireGuard peers; no target-host firewall, certificate rollout, DB role, TLS/transport or DR drill.
- Terminal-job retention/deletion policy, cancellation, metrics/alerts and production load/shutdown/failover tests remain open.
- PostgreSQL has no hard tablespace quota. The read-only SQL report is not monitoring/alerting; thresholds and disk-full rehearsal remain open.
- Rights/attribution/reviewer approval, identity/MFA/recovery, privacy/safeguarding/age consent, off-host backup/key custody, incident response and private Access/origin controls remain open.
- KitMCP host has no Docker CLI and ext4 free space remains below the 10% safety threshold; no local Docker operation or deployment.
- Production `JUDGE0_EXECUTION_ENABLED=false`; no worker deployment, merge, registry push, tunnel, DNS or production credential.

## Readiness

**NOT READY for first deployment or real learner use.** CI #193 is green with native x64/ARM64 app/E2E, PostgreSQL, Isolate, live TLS verification and backup; local diagnostic SQL tests raise the integration count to 204/204 and are pending CI #194. Production remains blocked by independent isolation review, target-host/network/DR and legal/privacy/operations gates.
