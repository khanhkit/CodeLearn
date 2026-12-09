# Code Practice Platform

A public self-learning platform for beginner C programming (ages 12–20), designed around a single owner-admin and one-core initial deployment. The current package is **POC 0.6.0**, not a public or production service.

## Start here

- [Architecture Decision Record](./ARCHITECTURE.md) — POC topology, security/trust boundaries, data model and release gates.
- [POC implementation and Docker workflow](./implementation/poc/README.md) — React/Fastify/PostgreSQL app, authentication, catalogue and Judge0 adapter setup.
- [Versioned content bank](./implementation/poc/content/README.md) — user-provided source PDF/extraction, 101 archived previews, and complete importable draft statements/testcases/rubrics.
- [Private POC runbook](./implementation/poc/docs/deployment/private-poc-runbook.md) — safe local startup, Docker import, backup/restore and private-preview gates.
- [MVP requirements](./2026-12-04-public-self-learning-mvp-requirements.md) — product journeys and acceptance conditions.
- [API and state contracts](./2026-12-04-api-and-state-contracts.md) — request boundaries and state transitions.
- [Self-learning domain model](./2026-12-04-self-learning-domain-model.md) — canonical records and invariants.
- [Implementation backlog](./2026-12-04-mvp-implementation-backlog.md) and [roadmap](./2026-12-04-self-learning-roadmap-and-gates.md).
- [Private beta readiness gate](./2026-12-09-private-beta-readiness.md) — exact blockers before real learner use.
- [Public-service threat model](./2026-12-04-public-service-threat-model.md) and [single-core capacity plan](./2026-12-04-single-core-capacity-plan.md).
- [C toolchain decision](./2026-12-04-c-toolchain-decision.md).

## Latest autopilot state — 2026-12-09

- Public PR #1 (`poc/initial-implementation`): Draft/Open; `main` unchanged.
- Repository now includes the user-provided Version B PDF and raw extraction, the historical 101-task safe-field archive, and two complete importable draft tasks with all 24 testcase IO pairs and weighted rubrics. The 101-task archive omits private references/tests and is not importable; 899 source tasks remain semantic drafts.
- CI run #121 passed the container + browser E2E job with 20/20 checks against the actual CodeLearn runtime Docker image on GitHub Actions: synthetic admin publication, learner login, draft, C17 Run/Submit, weighted scoring, error/timeout paths, sandbox file/network isolation, browser progress/resume, and persistence after Docker container restart. The runner is a CI-only Room cgroup-v2 adapter, not Judge0 CE. Run #119 also passed 19/19 live HTTP API checks. the entire run #121 workflow completed SUCCESS, including x64/native ARM64, CodeQL, backup/restore and ARM64 Docker image scan/smoke. Trivy still reports 46 HIGH package records / 11 CVEs without fixes; not a zero-CVE image.
- **Not ready for real learner use:** the CI Room adapter is not production Judge0 CE; no dedicated production Judge0 CE is deployed, production Run/Submit remains disabled, and the two candidate tasks are unpublished pending rights/content/reviewer evidence. Off-host backup/restore, privacy/safeguarding and Cloudflare Access gates also remain open. No target-host Docker deployment has occurred. See [private-beta readiness gate](./2026-12-09-private-beta-readiness.md).
- Distroless is unsupported and now manual opt-in only; regular Node 24 Trixie remains the supported runtime.

## Current POC boundary

The implementation includes React 19/Vite, Fastify 5, PostgreSQL 18.6, email/password registration and login, owner-admin bootstrap from environment variables, HttpOnly session cookies, CSRF/origin checks, owner-scoped attempts, revisioned drafts, and an admin catalogue import/review/publish gate. Public catalogue reads expose only published public fields; hidden tests and reference material remain private.

Run and Submit APIs are integrated with a server-configured Judge0 CE adapter. They use asynchronous job IDs, idempotency, bounded C17 execution policy, immutable source snapshots, and private test aggregation. Dispatch is disabled by default: setting `JUDGE0_URL` alone does not enable it; `JUDGE0_EXECUTION_ENABLED=true` is also required after independent isolation validation. **No Judge0 instance is currently deployed or connected**, so these endpoints fail closed with `JUDGE0_NOT_CONFIGURED` or `EXECUTION_DISABLED`. The application container never compiles or executes learner code.

AI tutor responses have a reusable Markdown renderer (headings, lists, tables, blockquotes, links, inline/fenced code and copy); no AI provider is connected. No Memmaid dependency is used.

The catalogue remains empty until attribution, rights, statement, C17 reference, checker, tests and reviewer evidence are validated. Do not publish source-derived exercises while the source corpus/rights gate remains open.

The one-container local POC binds to loopback, runs non-root with a read-only root filesystem, drops capabilities and is CPU-limited. GitHub Actions run [47867315508](https://github.com/khanhkit/KitControl/actions/runs/47867315508) on isolated branch `ci/codelearn-autopilot-20261207-2300` (commit `431d477cc940dc02fcab3ed36e1b9cffcfc139e5`) passed the current 0.6.0 snapshot: production build, 25/25 unit tests, 174/174 PostgreSQL/Fastify checks, launcher restart/session persistence, 15/15 workspace backup/restore security checks, 39/39 browser E2E checks, and `npm audit --audit-level=high` with zero vulnerabilities. The same run built the `linux/arm64` image with QEMU, validated Compose loopback defaults, and passed container API/PostgreSQL smoke tests including session persistence after container restart and the non-root/read-only/capability posture. This is QEMU evidence, not native ARM64 deployment-host verification. The browser harness delegates Chromium executable resolution to Playwright; backup CLI tests now cover private-file permissions, symlinked key/input/output/parent paths, oversized input rejection and failed-restore cleanup. CI used disposable databases/volumes and synthetic fixtures; it did not use learner data, enable Judge0, push an image, or expose a public endpoint. The editor tests dispatch native `input` events for controlled source replacement; this is not cross-browser or real-device typing certification. The KitMCP Docker service remains disconnected and no persistent host container has been deployed.

The POC is not production-ready: email verification, password recovery, MFA, safeguarding/guardian consent, privacy/legal workflows, a live isolated judge security test, admin recovery/audit, production learner-data backup/restore and production operations remain open. The isolated source backup/restore security tests pass; this is not production database disaster-recovery evidence.