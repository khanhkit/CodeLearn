# CodeLearn autopilot checkpoint 0059 — PostgreSQL role hardening

Date: 2026-12-11 ICT

## Current repository state

- Repo `khanhkit/CodeLearn`, branch `poc/initial-implementation`.
- Base HEAD `dc4a956d4f1503bf284bbe16d9d6e2755e39d8a8`; PR #1 Draft/Open, unmerged.
- CI #195 remains latest completed full-green evidence (10/10 jobs, 205/205 PostgreSQL checks per architecture): https://github.com/khanhkit/CodeLearn/actions/runs/48782037656
- Current role-hardening changes are uncommitted and not yet in CI.

## Changes

- `implementation/poc/db/bootstrap-roles.sh` now revokes database TEMP from `PUBLIC` and CREATE on schema `public` from `PUBLIC` before creating the application schema.
- PostgreSQL integration setup applies the same hardening and expands the runner role matrix from 22 to 25 fields: additionally verifies no database TEMP, no CREATE on `public`, and no membership in `clab_app`.
- Added live `SET ROLE codelearn_runner` negative tests: `CREATE TEMP TABLE` and `CREATE TABLE public...` both fail with permission denied.
- `implementation/poc/tools/ci/test-split-host-postgres-tls.sh` checks the expanded 25-field matrix against the real role in Compose TLS smoke.

## Local verification

- `npm run test:postgres`: **207/207 PASS** on PostgreSQL 18.6 ARM64.
- Previous CI #195 evidence is still 205/205 and 22-field live role matrix; it does not include these changes.
- Build/unit/content/guard checks were run before this specific change set; rerun before commit/push.

## Deployment implications

- The runner can no longer create temporary tables through PostgreSQL's default PUBLIC TEMP grant and cannot create objects in `public` through the default PUBLIC CREATE grant.
- The app/runner continue to use the same PostgreSQL cluster with separate roles; no SQLite/Redis/embedded runtime DB.
- This hardening is additive and does not change application query behavior; the 207-check integration suite passes.
- It is still CI-only and not production security approval.

## Remaining blockers

Independent Isolate review, dedicated target host, host firewall/WireGuard and production TLS rollout, terminal-job retention policy, cancellation, metrics/alerts, production load/shutdown/failover, off-host backup/key custody, content rights/reviewer approval, privacy/safeguarding/identity controls and Access/origin protection remain open. Production execution remains disabled. Do not deploy or expose a tunnel.
