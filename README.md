# Code Practice Platform

A public self-learning platform for beginner C programming (ages 12–20), designed around a single owner-admin and one-core initial deployment. The current working implementation is **POC 0.7.0**, targeting one PostgreSQL 18.7 cluster shared by separate app and Isolate-worker services. It is not a public or production service.

## Start here

- [Architecture Decision Record](./ARCHITECTURE.md) — PostgreSQL-only topology, security/trust boundaries, data model and release gates.
- [POC implementation and Docker workflow](./implementation/poc/README.md) — React/Fastify app, separate PostgreSQL service, authentication, catalogue and Isolate-worker design.
- [Versioned content bank](./implementation/poc/content/README.md) — user-provided source PDF/extraction, 101 archived previews, and complete importable draft statements/testcases/rubrics.
- [Private POC runbook](./implementation/poc/docs/deployment/private-poc-runbook.md) — safe local startup, Docker import, backup/restore and private-preview gates.
- [MVP requirements](./2026-12-04-public-self-learning-mvp-requirements.md) — product journeys and acceptance conditions.
- [API and state contracts](./2026-12-04-api-and-state-contracts.md) — request boundaries and state transitions.
- [Self-learning domain model](./2026-12-04-self-learning-domain-model.md) — canonical records and invariants.
- [Implementation backlog](./2026-12-04-mvp-implementation-backlog.md) and [roadmap](./2026-12-04-self-learning-roadmap-and-gates.md).
- [Private beta readiness gate](./2026-12-09-private-beta-readiness.md) — exact blockers before real learner use.
- [Public-service threat model](./2026-12-04-public-service-threat-model.md) and [single-core capacity plan](./2026-12-04-single-core-capacity-plan.md).
- [C toolchain decision](./2026-12-04-c-toolchain-decision.md).
- [Isolate 2.7 cgroup-v2 sandbox research](./docs/research/2026-12-10-isolate-v2-production-sandbox-research.md) — host-level app integration is CI-verified; independent production security review remains open.
- [Isolate setuid/host boundary review](./docs/research/2026-12-10-isolate-setuid-boundary-review.md) — preliminary source review; not an independent security audit.
- [Execution outbox and worker lease design](./docs/architecture/2026-12-10-execution-outbox-worker-design.md) — current PostgreSQL dispatch outbox/lease implementation and remaining background-polling gates.
- Historical baseline: Isolate 2.7 passed the previous app-container E2E on native x64 and ARM64 in run #179 (25/25 app/browser + 18/18 sandbox + 8/8 HTTP contract each). That run used the superseded SQLite adapter state and embedded-PG test topology, so it does not validate the current PostgreSQL-only changes. Current migrations 009–010, single-cluster API/worker topology, Compose split and lease-fenced dispatch are implemented in the working tree; native x64/ARM64 CI is pending.

## Latest autopilot state — 2026-12-10

- Public PR #1 (`poc/initial-implementation`): Draft/Open; `main` unchanged.
- Repository now includes the user-provided Version B PDF and raw extraction, the historical 101-task safe-field archive, and two complete importable draft tasks with all 24 testcase IO pairs and weighted rubrics. The 101-task archive omits private references/tests and is not importable; 899 source tasks remain semantic drafts.
- CI run #179 passed the full workflow on PR/code head `a6d8c5f`: native x64/ARM64 app/browser E2E 25/25 each, Isolate sandbox 18/18 and HTTP adapter contract 8/8 each, adapter state tests, official GCC 9.2.0 compatibility, x64/ARM64 app suites, CodeQL, encrypted backup/restore and native ARM64 image build/scan/smoke. Evidence: https://github.com/khanhkit/CodeLearn/actions/runs/48556225150. E2E artifacts x64 `16409329210`, ARM64 `16410277873`; Isolate x64 `16410817179`, ARM64 `16408884328`; GCC `16409548384`; ARM64 backup `16408629935`; SBOM `16409788120`.
- Durable adapter result recovery: run #177 proved completed token/results survive systemd process restart on native x64 and ARM64. Run #178 verified stale sandbox-directory reconciliation. Run #179 verified cgroup-only orphan discovery/cleanup; run #182 now validates the PostgreSQL-only runtime on both native architectures. The current implementation has removed the former SQLite result journal entirely: migration 009 adds PostgreSQL `runner_submissions`, and API plus host Isolate adapter share one PostgreSQL cluster using separate roles; migration 010 adds the transactional execution outbox and lease-fenced dispatch worker. This topology is implemented in the working tree and has passed 199/199 local PostgreSQL/Fastify integration checks, including two API instances claiming one outbox row without duplicate provider dispatch. Run #182 now validates the PostgreSQL-only Docker/worker topology on native x64 and ARM64 (25/25 E2E each); target-host and independent security gates remain open. The outbox/lease is implemented, but provider polling still occurs on GET and the independent Isolate privilege-boundary review remains a deployment gate.
- The app E2E now uses the host-level Isolate adapter, not the retired Room runner container. It binds only to the private ephemeral Docker bridge, requires a per-run CI token, runs as a dedicated non-root `codelearn-isolate` systemd service outside `/home/runner`, and invokes the root-owned setuid Isolate binary. The app container remains non-root, read-only, capability-free and without host mounts. Run #177 retains fail-closed behavior when the host adapter is stopped and systemd cgroup cleanup. This is not a production approval.
- **Not ready for real learner use:** no production execution worker is deployed; production Run/Submit remains disabled, and the two candidate tasks remain unpublished pending rights/content/independent review. Off-host backup/restore, privacy/safeguarding and Cloudflare Access gates remain open. Hidden testcase IO is in the public repository by the current data-as-code decision: the app API redacts it from learners, but GitHub readers can inspect it. No target-host Docker deployment has occurred. First private graded-pilot estimate: 7–12 working days if a dedicated Isolate host and independent review/content approval are available; 2–3 weeks if worker provisioning, durable queue/authentication or review is delayed.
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
- Backup/restore under a 3 GiB no-swap ARM64 cgroup: PostgreSQL integration 199/199 PASS; sampled peak 2,020,683,776 B, cgroup peak 2,023,407,616 B, and `oom=0`, `oom_kill=0`, `oom_group_kill=0`.
- Trivy found 46 HIGH package records across 11 CVEs, all reported without a fixed version; policy passed because no fixed HIGH/CRITICAL vulnerabilities were available to remediate. This is **not a zero-CVE image** and must be rescanned before release.

Artifacts: x64 E2E `16435090684`, ARM64 E2E `16435615913`, x64 app evidence `16434770905`, ARM64 app evidence `16433498545`, Isolate x64 `16432818901`, Isolate ARM64 `16432509423`, GCC 9.2 `16435080804`, ARM64 SBOM `16434991999`, ARM64 security report `16434172545`, backup cgroup `16435150828`.

**Scope boundary:** all Docker operations occurred on disposable GitHub-hosted runners. This validates the PostgreSQL-only application topology and CI Isolate integration; it is not an independent Isolate privilege-boundary audit, not a production worker deployment, and not a target-host restore/DR drill. PR #1 remains Draft/Open; no merge, target-host deployment, tunnel or DNS change. Production `JUDGE0_EXECUTION_ENABLED=false`.
