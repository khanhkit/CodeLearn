# CodeLearn autopilot checkpoint 0049 — native PostgreSQL-only CI full pass

Date: 2026-12-11 ICT

## Repository

- Repo: `khanhkit/CodeLearn`.
- Branch: `poc/initial-implementation`.
- Head: `166108a5ffbae0e8b79e4baec522dd5d0f3a56a4` (`Wait for Docker health before Compose smoke assertions`).
- PR #1 remains Draft/Open, unmerged.

## Architecture

- PostgreSQL 18.7 is the only runtime database authority.
- Compose runs separate `postgres` and `app` services; app `clab_app` and host adapter `codelearn_runner` connect to the same cluster.
- Migration 009 stores runner token/status/result JSONB in PostgreSQL; migration 010 provides durable execution outbox and lease-fenced dispatch.
- No SQLite/Redis/embedded database/worker-local database in runtime. `embedded-postgres` is test-only fixture infrastructure. New `npm run check:postgres-only` asserts exactly one PostgreSQL + app Compose topology, no SQLite/Redis runtime drivers, and no embedded database in production dependencies; native CI and Docker build run this guard.
- App image excludes PostgreSQL server and DB volume. App runs non-root, read-only root, 1 CPU, 256 PIDs, no capabilities/no-new-privileges, loopback-only published HTTP.

## Full GitHub Actions evidence

[Run #182](https://github.com/khanhkit/CodeLearn/actions/runs/48607291798) completed **SUCCESS** on this exact head; all 10 jobs green:

- x64 and ARM64 live Docker/browser/Isolate E2E: 25/25 each.
- Native x64 and ARM64 app/PostgreSQL/launcher/browser verification: PASS.
- Isolate 2.7 cgroup-v2 + Judge0 HTTP adapter: PASS on both architectures.
- Official Judge0 GCC 9.2.0 compiler compatibility: PASS for both references and all 24 testcase IO pairs.
- CodeQL: PASS.
- Native ARM64 image build, SBOM, Trivy report, Compose smoke, PostgreSQL health/schema/app restart: PASS.
- Backup/restore cgroup 3 GiB no-swap: 199/199 PostgreSQL/Fastify checks, sampled peak 2,020,683,776 B, cgroup peak 2,023,407,616 B, no OOM/OOM-kill events.
- ARM64 Trivy: 46 HIGH package records / 11 CVEs, all without fixed versions; no fixed HIGH/CRITICAL findings. Not a zero-CVE image.

Artifacts: x64 E2E `16435090684`, ARM64 E2E `16435615913`, app evidence x64 `16434770905`, ARM64 `16433498545`, Isolate x64 `16432818901`, ARM64 `16432509423`, GCC 9.2 `16435080804`, SBOM `16434991999`, security `16434172545`, backup `16435150828`.

## Locally verified

- Unit tests 34/34.
- Build PASS.
- PostgreSQL/Fastify integration 199/199.
- PostgreSQL adapter unit 27/27.
- Backup/restore security 15/15.
- Content validation: 2 importable draft candidates, 24 testcase pairs, source corpus/archive hashes and weighted rubrics pass; drafts remain unpublished.
- `npm audit --audit-level=high`: zero high-severity advisories.
- `npm run check:postgres-only`: PASS. `actionlint`, Python compile, shell syntax, `git diff --check`: PASS.

## Remaining blockers / not authorized

- Provider result polling remains in authenticated GET handler; no background poll lease/worker, backoff scheduler, cancellation or terminal retention cleanup.
- Independent Isolate 2.7 setuid/cgroup/mount/seccomp/network-boundary security review has not occurred. CI prototype is not production security approval.
- No dedicated production execution host/worker has been provisioned or firewall-tested; production `JUDGE0_EXECUTION_ENABLED=false`.
- Content rights/attribution and independent statement/reference/test reviewer evidence remain pending; both tasks are drafts and unpublished. Public repository contains testcase IO/reference solutions by the accepted data-as-code tradeoff.
- Identity/MFA/recovery, privacy/safeguarding/age consent, off-host backup/key custody and target-host restore drill, monitoring/incident response, private Access/origin controls remain open.
- KitMCP host still has no Docker CLI and ext4 space is below the 10% gate; no local Docker operation or target-host deployment.
- No PR merge, image registry push, Docker deployment, tunnel, DNS or production credentials.

## Readiness

**CI READY; NOT READY for first deployment or real learner use.** Native x64/ARM64 CI is green. Deployment remains blocked by production sandbox/security/host approval, content/reviewer, identity/privacy/safeguarding and operations/DR gates.
