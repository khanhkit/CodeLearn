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
- [Isolate 2.7 cgroup-v2 sandbox research](./docs/research/2026-12-10-isolate-v2-production-sandbox-research.md) — next production-runner prototype; not deployed.
- An experimental, non-blocking Isolate 2.7 CI job now builds on native x64 and ARM64 runners. Run #148 verified source build, setuid install, systemd keeper and cgroup-v2 controllers; its environment-tuning checker warned about shared-runner settings. Run #149 confirmed the per-slice `MemorySwapMax=0` boundary on both architectures without host-wide swapoff. The first functional harness attempt exposed an action-order bug; the script now uses action-first CLI syntax and run #150 will validate actual sandbox limits. Isolate is not a production provider.

## Latest autopilot state — 2026-12-10

- Public PR #1 (`poc/initial-implementation`): Draft/Open; `main` unchanged.
- Repository now includes the user-provided Version B PDF and raw extraction, the historical 101-task safe-field archive, and two complete importable draft tasks with all 24 testcase IO pairs and weighted rubrics. The 101-task archive omits private references/tests and is not importable; 899 source tasks remain semantic drafts.
- CI run #149 passed the full workflow on workflow/code head `5aee854a`: 25/25 live Docker/browser E2E on both native x64 and ARM64, strict GCC C17 verification, the official Judge0 GCC 9.2.0 compiler compatibility lane (both draft tasks 12/12), x64/ARM64 app suites, CodeQL, encrypted backup/restore, native ARM64 Docker build, SBOM, vulnerability scan and smoke. It validates the pinned official compiler image `judge0/compilers@sha256:c671c01c15fc125adb7d1634986a7e862767687bede532de85c3751fe7668c31`. Evidence: https://github.com/khanhkit/CodeLearn/actions/runs/48460885296. E2E artifacts: x64 `16361720464`, ARM64 `16360554284`; official GCC 9.2.0 artifact `16361715471`; ARM64 backup evidence `16359649653`. Compiler compatibility does not certify Judge0 CE’s old Buster-based privileged sandbox for production. Subsequent PR commits after the tested workflow head are documentation-only; no application code changed. Trivy still reports 46 HIGH package records / 11 CVEs without fixes; not a zero-CVE image.
- **Not ready for real learner use:** no dedicated production Judge0 CE worker is deployed, production Run/Submit remains disabled, and the two candidate tasks remain unpublished pending rights/content/independent review. Off-host backup/restore, privacy/safeguarding and Cloudflare Access gates remain open. Hidden testcase IO is in the public repository by the current data-as-code decision: the app API redacts it from learners, but GitHub readers can inspect it. No target-host Docker deployment has occurred. First private graded-pilot estimate: 7–12 working days if a compatible x86_64/cgroup-v1 worker is available; 2–3 weeks if one must be provisioned or review is delayed.
- Distroless is unsupported and now manual opt-in only; regular Node 24 Trixie remains the supported runtime.

## Current POC boundary

The implementation includes React 19/Vite, Fastify 5, PostgreSQL 18.6, email/password registration and login, owner-admin bootstrap from environment variables, HttpOnly session cookies, CSRF/origin checks, owner-scoped attempts, revisioned drafts, and an admin catalogue import/review/publish gate. The learner API exposes only published public fields; hidden tests/reference material are redacted from learner responses, but are visible to readers of this public GitHub repository by the current data-as-code decision.

Run and Submit APIs use a Judge0-compatible HTTP boundary with asynchronous job IDs, idempotency, bounded C17 execution policy, immutable source snapshots, and private test aggregation. The only live provider used in CI is a Room-based adapter; no official Judge0 CE instance is connected. Dispatch is disabled by default: setting JUDGE0_URL alone does not enable it; JUDGE0_EXECUTION_ENABLED=true is also required after independent isolation validation. Without an explicitly enabled provider, endpoints fail closed. The application container never compiles or executes learner code.

AI tutor responses have a reusable Markdown renderer (headings, lists, tables, blockquotes, links, inline/fenced code and copy); no AI provider is connected. No Memmaid dependency is used.

The catalogue remains empty until attribution, rights, statement, C17 reference, checker, tests and reviewer evidence are validated. Do not publish source-derived exercises while the source corpus/rights gate remains open.

The one-container local POC binds to loopback, runs non-root with a read-only root filesystem, drops capabilities and is CPU-limited. GitHub Actions run [47867315508](https://github.com/khanhkit/KitControl/actions/runs/47867315508) on isolated branch `ci/codelearn-autopilot-20261207-2300` (commit `431d477cc940dc02fcab3ed36e1b9cffcfc139e5`) passed the current 0.6.0 snapshot: production build, 25/25 unit tests, 174/174 PostgreSQL/Fastify checks, launcher restart/session persistence, 15/15 workspace backup/restore security checks, 39/39 browser E2E checks, and `npm audit --audit-level=high` with zero vulnerabilities. The same run built the `linux/arm64` image with QEMU, validated Compose loopback defaults, and passed container API/PostgreSQL smoke tests including session persistence after container restart and the non-root/read-only/capability posture. This is QEMU evidence, not native ARM64 deployment-host verification. The browser harness delegates Chromium executable resolution to Playwright; backup CLI tests now cover private-file permissions, symlinked key/input/output/parent paths, oversized input rejection and failed-restore cleanup. CI used disposable databases/volumes and synthetic fixtures; it did not use learner data, enable Judge0, push an image, or expose a public endpoint. The editor tests dispatch native `input` events for controlled source replacement; this is not cross-browser or real-device typing certification. The KitMCP Docker service remains disconnected and no persistent host container has been deployed.

The POC is not production-ready: email verification, password recovery, MFA, safeguarding/guardian consent, privacy/legal workflows, a live isolated judge security test, admin recovery/audit, production learner-data backup/restore and production operations remain open. The isolated source backup/restore security tests pass; this is not production database disaster-recovery evidence.
