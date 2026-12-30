# CodeLearn autopilot checkpoint 0050 — PostgreSQL-only guard + independent Isolate review packet

Date: 2026-12-11 ICT

## Repository

- Repo: `khanhkit/CodeLearn`.
- Branch: `poc/initial-implementation`.
- Current PR head: `7bce4f15544e684195ce89287e7ba49445ea8391` (documentation/review-packet update).
- Code head validated by CI #184: `90cbbf848ffe8d81fda8675f522972717500500f` (includes the PostgreSQL-only guard).
- PR #1 remains Draft/Open and unmerged.
- This checkpoint records the current worktree; documentation updates and the security-review packet may still be uncommitted at capture time.

## PostgreSQL-only architecture guard

- Added `npm run check:postgres-only` (`tools/ci/assert-postgresql-only.mjs`).
- It asserts exactly two Compose services (`postgres`, `app`), node-postgres runtime dependency, no SQLite/Redis/embedded DB runtime dependency or implementation in app/migrations/adapter code, app DB URL is PostgreSQL, and Dockerfile does not embed a PostgreSQL server.
- `embedded-postgres` remains a devDependency only for disposable PostgreSQL integration fixtures.
- Guard runs in native x64 and ARM64 verification jobs and in the Docker image build.
- Local result: PASS.
- GitHub Actions run #184 on the guard code commit: [FULL SUCCESS](https://github.com/khanhkit/CodeLearn/actions/runs/48609929317). Native app/DB/browser, x64/ARM64 E2E 25/25, Isolate sandbox and HTTP contract, GCC 9.2, CodeQL, backup/restore, ARM64 Compose and Trivy all passed.

## Current run #184 artifacts

- x64 E2E `16436031110`, ARM64 E2E `16434693042`.
- x64 app evidence `16436835072`, ARM64 app evidence `16434044882`.
- Isolate x64 `16435267408`, ARM64 `16435279230`.
- GCC 9.2 `16435818630`.
- ARM64 backup cgroup `16435033033`, SBOM `16436216121`, security report `16434293731`.

## Security review preparation

- Updated preliminary source-level review: `docs/research/2026-12-10-isolate-setuid-boundary-review.md`. It remains explicitly non-independent and non-approving.
- Added `docs/security/2026-12-11-isolate-independent-review-request.md` with exact scope, source/evidence list, P1/P2 findings, requested reviewer methods/deliverables and production acceptance criteria.
- P1 direct setuid CLI reachability and seccomp denylist remain open. P2 box-ID initialization, systemd hardening, production service identity/firewall and PostgreSQL storage monitoring remain open.
- PostgreSQL result storage bounds: 256 KiB output, 1 MiB result JSON, 1,000 retained jobs, 600-second terminal retention. No hard PostgreSQL tablespace quota; monitor and test disk-full behavior.

## Current verification

- Run #184: full 10-job workflow SUCCESS.
- Local unit tests 34/34; build PASS; PostgreSQL/Fastify 199/199; adapter tests 27/27; backup security 15/15; content validation PASS (2 importable drafts / 24 testcases / weighted rubrics / corpus hashes); `npm audit --audit-level=high` zero high-severity advisories.
- PostgreSQL 18.7 remains the sole runtime database. App `clab_app` and host adapter `codelearn_runner` use separate roles in the same cluster. Migration 009 stores adapter results; migration 010 stores dispatch outbox/lease state.

## Remaining blockers

- Background provider-result polling leases/backoff, terminal retention cleanup, cancellation, metrics/alerts and worker shutdown/failover tests remain incomplete. Polling currently occurs on authenticated GET.
- Independent Isolate privilege-boundary/security audit has not occurred; no dedicated production execution VM/host is provisioned or approved.
- Production `JUDGE0_EXECUTION_ENABLED=false`; no worker deployed.
- Content rights/attribution and independent reviewer approval remain pending; two candidate tasks stay unpublished.
- Identity/MFA/recovery, privacy/safeguarding/age consent, off-host backup/key custody and target-host restore drill, monitoring/incident response, private Access/origin controls remain open.
- KitMCP host has no Docker CLI and ext4 space remains below the 10% gate; no local Docker operation or target-host deployment.
- No merge, image registry push, Docker deployment, tunnel, DNS or production credentials.

## Readiness

**CI READY; NOT READY for first deployment or real learner use.** The next external dependency is an independent Isolate security reviewer plus a dedicated target worker host; code-side work can continue on polling lifecycle, operations and deployment automation.
