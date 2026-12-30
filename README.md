# Code Practice Platform

A public self-learning platform for beginner C programming (ages 12–20), designed around a single owner-admin and one-core initial deployment. The current working implementation is **POC 0.7.0**, targeting one PostgreSQL 18.7 cluster shared by separate app and Isolate-worker services. It is not a public or production service.

## Start here

- [Architecture Decision Record](./ARCHITECTURE.md) — PostgreSQL-only topology, security/trust boundaries, data model and release gates.
- [POC implementation and Docker workflow](./implementation/poc/README.md) — React/Fastify app, separate PostgreSQL service, authentication, catalogue and Isolate-worker design.
- [Versioned content bank](./implementation/poc/content/README.md) — user-provided source PDF/extraction, 101 archived previews, and complete importable draft statements/testcases/rubrics.
- [Private POC runbook](./implementation/poc/docs/deployment/private-poc-runbook.md) — safe local startup, Docker import, backup/restore and private-preview gates.
- [PostgreSQL runtime diagnostics](./implementation/poc/docs/operations/postgresql-runtime-report.sql) — read-only aggregate report for job/poll queues, outbox leases, DB footprint and runner-ledger retention.
- [MVP requirements](./2026-12-04-public-self-learning-mvp-requirements.md) — product journeys and acceptance conditions.
- [API and state contracts](./2026-12-04-api-and-state-contracts.md) — request boundaries and state transitions.
- [Self-learning domain model](./2026-12-04-self-learning-domain-model.md) — canonical records and invariants.
- [Implementation backlog](./2026-12-04-mvp-implementation-backlog.md) and [roadmap](./2026-12-04-self-learning-roadmap-and-gates.md).
- [Private beta readiness gate](./2026-12-09-private-beta-readiness.md) — exact blockers before real learner use.
- [Public-service threat model](./2026-12-04-public-service-threat-model.md) and [single-core capacity plan](./2026-12-04-single-core-capacity-plan.md).
- [C toolchain decision](./2026-12-04-c-toolchain-decision.md).
- [Isolate 2.7 cgroup-v2 sandbox research](./docs/research/2026-12-10-isolate-v2-production-sandbox-research.md) — host-level app integration is CI-verified; independent production security review remains open.
- [Isolate setuid/host boundary review](./docs/research/2026-12-10-isolate-setuid-boundary-review.md) — preliminary source review; not an independent security audit.
- [Independent Isolate security review request](./docs/security/2026-12-11-isolate-independent-review-request.md) — reviewer scope, known P1/P2 findings, evidence bundle and production acceptance criteria.
- [Split-host deployment runbook](./implementation/poc/docs/deployment/split-host-runner.md) — one PostgreSQL cluster with a separate WireGuard/TLS Isolate execution host.
- [Execution outbox and worker lease design](./docs/architecture/2026-12-10-execution-outbox-worker-design.md) — current PostgreSQL dispatch outbox/lease implementation and remaining background-polling gates.
- Historical baseline: run #179 validated the previous SQLite adapter state only. It is superseded by the PostgreSQL-only CI #199 evidence below; do not use #179 as evidence for the current database topology.

## Latest autopilot state — 2026-12-11

- Public PR #1 (`poc/initial-implementation`): Draft/Open; `main` unchanged.
- Repository now includes the user-provided Version B PDF and raw extraction, the historical 101-task safe-field archive, and two complete importable draft tasks with all 24 testcase IO pairs and weighted rubrics. The 101-task archive omits private references/tests and is not importable; 899 source tasks remain semantic drafts.
- CI run #199 passed the full workflow on code commit `ed3f211`; the PR head has since advanced through documentation-only readiness reconciliations, with no runtime code changes after that green run: native x64/ARM64 app + PostgreSQL + browser, 208/208 API/database integration checks on each architecture, live E2E 25/25 each, Isolate 2.7 sandbox 18/18 + HTTP contract 8/8, GCC 9.2.0, CodeQL, encrypted backup/restore and native ARM64 image build/scan/Compose smoke. The ARM64 Compose lane passed live PostgreSQL TLS with wrong-hostname/untrusted-CA rejection, loopback-only binding, 10-case TLS/GSS preflight and the 25-field runner-role matrix including TEMP/public-schema restrictions. The x64 browser lane also passed after the CI script disabled the unused Microsoft APT feed that had returned HTTP 403 in #198. Evidence: https://github.com/khanhkit/CodeLearn/actions/runs/48819638876. E2E artifacts x64 `16538169094`, ARM64 `16541410159`; app evidence x64 `16540820666`, ARM64 `16539188825`; Isolate x64 `16541530359`, ARM64 `16540153430`; GCC `16541450595`; ARM64 backup `16542325196`; SBOM `16539808468`; security `16542875129`.
- Durable adapter result recovery: run #177 proved completed tokens/results survive systemd restart; #178 and #179 validated stale sandbox/cgroup orphan cleanup. Runs #182–#199 validate the PostgreSQL-only runtime on native x64/ARM64. SQLite runtime state has been removed: migration 009 adds PostgreSQL `runner_submissions`, migration 010 the transactional outbox/dispatch leases, migration 011 background result polling. CI #199 passed 208/208 PostgreSQL/Fastify checks on each architecture, 25/25 browser E2E, 18/18 Isolate and 8/8 HTTP contract. The suite also tests direct runner TEMP/public-schema denial and verifies role passwords are read through psql `\getenv`, not argv. `npm run check:postgres-only` enforces PostgreSQL as the sole runtime database; embedded PostgreSQL is test-only. Remote runner PostgreSQL connections require `PGSSLMODE=verify-full`, readable `PGSSLROOTCERT` and `PGGSSENCMODE=disable`. Independent Isolate privilege-boundary review remains a deployment gate.
- The app E2E uses the host-level Isolate adapter. CI #199 verifies it on disposable x64/ARM64 VMs: the adapter runs as non-root `codelearn-isolate` outside the app container and invokes the root-owned setuid Isolate binary. This is not target-host approval. A dedicated production execution VM, independent setuid/seccomp/mount/cgroup/network review and host firewall remain required.
- **Not ready for real learner use:** production Run/Submit remains disabled; no target-host Docker deployment, worker, tunnel or DNS has been performed. The two tasks remain unpublished pending rights/content/independent review. Off-host backup/key custody, privacy/safeguarding/identity and Cloudflare Access/origin controls remain open. Hidden testcase IO/reference solutions are in the public repo by the accepted data-as-code tradeoff and are visible to GitHub readers. Planning estimate after CI #199: 5–8 working days if dedicated worker host and independent review/content approval are available; 2–3 weeks if provisioning, security, privacy or DR approvals take additional iterations.
- The former Distroless experiment has been retired; Node 24 Trixie app + separate PostgreSQL 18.7 service is the current runtime target.

## Current POC boundary

The implementation includes React 19/Vite, Fastify 5, PostgreSQL 18.7, email/password registration and login, owner-admin bootstrap from environment variables, HttpOnly session cookies, CSRF/origin checks, owner-scoped attempts, revisioned drafts, and an admin catalogue import/review/publish gate. The learner API exposes only published public fields; hidden tests/reference material are redacted from learner responses, but are visible to readers of this public GitHub repository by the current data-as-code decision.

Run and Submit APIs use a Judge0-compatible HTTP boundary with asynchronous job IDs, idempotency, bounded C17 execution policy, immutable source snapshots, and private test aggregation. The live CI provider is a host-level Isolate 2.7 adapter; no official Judge0 CE instance is connected. Dispatch is disabled by default: setting JUDGE0_URL alone does not enable it; JUDGE0_EXECUTION_ENABLED=true is also required after independent isolation validation. Without an explicitly enabled provider, endpoints fail closed. The application container never compiles or executes learner code.

AI tutor responses have a reusable Markdown renderer (headings, lists, tables, blockquotes, links, inline/fenced code and copy); no AI provider is connected. No Memmaid dependency is used.

The catalogue remains empty until attribution, rights, statement, C17 reference, checker, tests and reviewer evidence are validated. Do not publish source-derived exercises while the source corpus/rights gate remains open.

The current two-service local Compose target binds the app and PostgreSQL host ports to loopback, keeps the app non-root/read-only/capability-free, and uses one shared PostgreSQL cluster for app and worker. Earlier GitHub Actions run [47867315508](https://github.com/khanhkit/KitControl/actions/runs/47867315508) on isolated branch `ci/codelearn-autopilot-20261207-2300` (commit `431d477cc940dc02fcab3ed36e1b9cffcfc139e5`) passed the current 0.6.0 snapshot: production build, 25/25 unit tests, 174/174 PostgreSQL/Fastify checks, launcher restart/session persistence, 15/15 workspace backup/restore security checks, 39/39 browser E2E checks, and `npm audit --audit-level=high` with zero vulnerabilities. The same run built the `linux/arm64` image with QEMU, validated Compose loopback defaults, and passed container API/PostgreSQL smoke tests including session persistence after container restart and the non-root/read-only/capability posture. This is QEMU evidence, not native ARM64 deployment-host verification. The browser harness delegates Chromium executable resolution to Playwright; backup CLI tests now cover private-file permissions, symlinked key/input/output/parent paths, oversized input rejection and failed-restore cleanup. CI used disposable databases/volumes and synthetic fixtures; it did not use learner data, enable Judge0, push an image, or expose a public endpoint. The editor tests dispatch native `input` events for controlled source replacement; this is not cross-browser or real-device typing certification. The KitMCP Docker service remains disconnected and no persistent host container has been deployed.

The POC is not production-ready: email verification, password recovery, MFA, safeguarding/guardian consent, privacy/legal workflows, a live isolated judge security test, admin recovery/audit, production learner-data backup/restore and production operations remain open. The isolated source backup/restore security tests pass; this is not production database disaster-recovery evidence.


## CI #182 — PostgreSQL-only topology full verification

[GitHub Actions run #182](https://github.com/khanhkit/CodeLearn/actions/runs/48607291798) completed **FULL SUCCESS** on PR head `166108a5ffbae0e8b79e4baec522dd5d0f3a56a4`.

- Native x64 + ARM64 app/PostgreSQL/launcher/browser verification: PASS on both architectures.
- Live CodeLearn Docker + host Isolate E2E: **25/25 PASS on x64 and 25/25 PASS on ARM64**, including durable HTTP 202 acceptance and asynchronous fail-closed runner outage handling (`SYSTEM_FAILED / RUNNER_SUBMISSION_UNCONFIRMED`).
- Isolate 2.7 cgroup-v2 prototype and Judge0 HTTP adapter contract: PASS on x64 and ARM64.
- Official Judge0 GCC 9.2.0 compatibility: PASS for both draft C17 references and all 24 authored testcase IO pairs.
- CodeQL: PASS.
- Native ARM64 app image build, SBOM, Trivy report, two-service Compose smoke and PostgreSQL persistence after app restart: PASS. The app container is `node`, read-only root, 1 CPU and 256 PID cap. PostgreSQL 18.7 and app are separate services; the app uses `clab_app` and the host adapter uses `codelearn_runner` against the same database cluster.
- Backup/restore under a 3 GiB no-swap ARM64 cgroup in run #199: sampled workload peak 1,975,017,472 B, cgroup peak 1,979,396,096 B, and `oom=0`, `oom_kill=0`, `oom_group_kill=0`.
- Trivy found 46 HIGH package records across 11 CVEs, all reported without a fixed version; policy passed because no fixed HIGH/CRITICAL vulnerabilities were available to remediate. This is **not a zero-CVE image** and must be rescanned before release.

Artifacts: x64 E2E `16435090684`, ARM64 E2E `16435615913`, x64 app evidence `16434770905`, ARM64 app evidence `16433498545`, Isolate x64 `16432818901`, Isolate ARM64 `16432509423`, GCC 9.2 `16435080804`, ARM64 SBOM `16434991999`, ARM64 security report `16434172545`, backup cgroup `16435150828`.

**Scope boundary:** all Docker operations occurred on disposable GitHub-hosted runners. This validates the PostgreSQL-only application topology and CI Isolate integration; it is not an independent Isolate privilege-boundary audit, not a production worker deployment, and not a target-host restore/DR drill. PR #1 remains Draft/Open; no merge, target-host deployment, tunnel or DNS change. Production `JUDGE0_EXECUTION_ENABLED=false`.
