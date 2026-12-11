# CodeLearn autopilot checkpoint 0057 — CI #194 green; runner role privilege matrix

Date: 2026-12-11 ICT

## Repository and CI state

- Repo: `khanhkit/CodeLearn`; branch `poc/initial-implementation`.
- Base commit: `55a6bee3c6f09688c30fa2fb2123c4b0c061238e`.
- PR #1 remains Draft/Open and unmerged.
- [CI run #194](https://github.com/khanhkit/CodeLearn/actions/runs/48780605714): **FULL SUCCESS, 10/10 jobs**.
  - PostgreSQL/Fastify: 204/204 on x64 and 204/204 on ARM64, including the seven-section read-only runtime report and privacy/data-minimization assertions.
  - Native x64 and ARM64 app/browser E2E: 25/25 each.
  - Isolate 2.7 sandbox: 18/18 and HTTP contract: 8/8 on each architecture.
  - GCC 9.2.0, CodeQL, native ARM64 image/SBOM/Trivy/Compose smoke and encrypted backup/restore all PASS.
- Run #194 artifacts: E2E x64 `16520451440`, ARM64 `16520218866`; app x64 `16520191576`, ARM64 `16521702028`; Isolate x64 `16521301045`, ARM64 `16520323399`; GCC `16521127446`; backup cgroup `16520886331`; SBOM `16520726672`; security `16521442495`.
- ARM64 3 GiB/no-swap backup/restore: sampled peak `1,981,247,488` B; cgroup peak `1,981,415,424` B; limit `3,221,225,472` B; swap 0; `oom=0`, `oom_kill=0`, `oom_group_kill=0`.

## Additional runner-role least-privilege regression test

- The live Compose TLS script now queries a 22-field PostgreSQL role matrix for `codelearn_runner`: non-superuser, no CREATEDB/CREATEROLE/replication/BYPASSRLS; schema USAGE but no CREATE; SELECT/INSERT/UPDATE/DELETE only on `runner_submissions`; no TRUNCATE/REFERENCES/TRIGGER there; and no SELECT on users, sessions, attempts, drafts, exercises, source snapshots, execution jobs or outbox.
- The PostgreSQL/Fastify integration suite contains a matching role-matrix assertion against its disposable PostgreSQL roles. This test passed locally and raises the local suite to **205/205**.
- The expanded live TLS matrix and role-matrix test were validated by [CI #195](https://github.com/khanhkit/CodeLearn/actions/runs/48782037656). CI #194 remains the completed evidence for the preceding 204/204 suite and the earlier live TLS checks.

## Local verification

- `npm run test:postgres`: **205/205 PASS** on PostgreSQL 18.6.
- `npm test`: 34/34 PASS.
- `npm run build`: PASS.
- `npm run content:validate`: PASS; two importable drafts, 24 testcases, weighted rubrics and source/archive hashes. Drafts remain unpublished.
- `npm run check:postgres-only`: PASS.
- `test-isolate-runner-tls.sh`: 10/10 PASS.
- `actionlint`, shell syntax and `git diff --check`: PASS.

## Readiness blockers

- Independent Isolate setuid/seccomp/mount/cgroup/network security review is not complete.
- No dedicated production execution VM or WireGuard peers; no target-host firewall, certificate rollout, database role/transport or DR drill.
- Terminal-job retention/deletion policy, cancellation, metrics/alerts and production load/shutdown/failover tests remain open.
- PostgreSQL has no hard tablespace quota. The read-only report is not monitoring/alerting; thresholds and disk-full rehearsal remain open.
- Rights/attribution/reviewer approval, identity/MFA/recovery, privacy/safeguarding/age consent, off-host backup/key custody, incident response and private Access/origin controls remain open.
- KitMCP host has no Docker CLI and ext4 free space remains below the 10% safety threshold; no local Docker operation or deployment.
- Production `JUDGE0_EXECUTION_ENABLED=false`; no worker deployment, merge, registry push, tunnel, DNS or production credential.

## Readiness

**NOT READY for first deployment or real learner use.** CI #194 validates the PostgreSQL runtime report on both architectures and full app/Isolate/browser/backup workflows. The extended 22-field runner-role least-privilege test awaits CI #195. Independent Isolate approval and a dedicated production worker remain hard gates.
