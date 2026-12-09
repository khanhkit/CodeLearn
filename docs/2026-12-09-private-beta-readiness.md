# CodeLearn — Private Beta Readiness Gate

- Updated: 2026-12-09 ICT
- Current release: POC 0.6.0
- Public repository: `khanhkit/CodeLearn`, PR #1, Draft/Open
- Scope: one-owner private evaluation with synthetic learner accounts; not public launch.

## Executive status

**NOT READY for end-to-end coding practice.** The product shell and data model are implemented and have passed the previous x64/native ARM64 CI, but the application has not been deployed on the intended host and there is no production Judge0 CE provider. Run/Submit remain disabled in the product configuration. A new CI-only live HTTP execution harness is being validated in GitHub Actions run #115; it does not deploy to the user's Docker host and does not claim to be Judge0 CE. The public catalogue remains empty because the two complete draft candidates have pending evidence and must not be published by self-assertion. The KitControl ext4 volume currently has 14,369,665,024 B free of 206,900,281,344 B (6.95%), below the user-defined 10% SafeDiskCleanup threshold; do not run a local Docker build/pull or create volumes while this remains true. The KitMCP Docker MCP endpoint also returns `Not connected`.

## Gate matrix

| Gate | State | Evidence / remaining work |
|---|---|---|
| Frontend/API production build | PASS | React/Vite + Fastify build passes in local validation and CI. |
| Authentication/session baseline | PASS WITH LIMITS | scrypt passwords, HttpOnly cookies, CSRF/origin checks, owner bootstrap, registration/login and session persistence tests. No email verification, MFA or recovery. |
| Learner workspace/progress | PASS IN CI | Attempt ownership, revisioned drafts, source snapshots, hints, recent attempts and accepted-only progress have integration/browser coverage. |
| Data-as-Code / grading | PASS FOR TWO DRAFTS | Two complete records, 24 testcase IO pairs, reference solutions, hints, rubric v1.0.0 and 100-point weights; importer is idempotent and backup includes JSONB. Both remain unpublished. |
| Source corpus | ARCHIVED / NOT RELEASE-READY | Version B PDF + raw extraction + 929 item index committed. 101 prior safe previews archived. 899 source items remain semantic drafts. Original private assets for the 101-task archive are absent. |
| Content approval | BLOCKED | Source cover/rights/attribution visual review, item-level language review, independent statement/reference/test review and reviewer approval remain open. |
| C execution sandbox | BLOCKED FOR PRODUCTION | No live dedicated Judge0 CE deployment; app container never executes learner code. `JUDGE0_EXECUTION_ENABLED=false`; Run/Submit fail closed. The new CI-only Room adapter exercises real C execution in a cgroup-v2 sandbox through the Judge0 HTTP contract, but is not Judge0 CE and is not a production service. Do not use a shared/public judge. |
| CI live E2E | API MODE PASS 19/19 (#119); CONTAINER/BROWSER MODE PENDING | The first live HTTP run passed 19/19 checks with temporary PostgreSQL, real Fastify HTTP and Room cgroup-v2 execution. The next iteration runs the actual supported app Docker image with a named data volume, real Chromium Run/Submit flow and container restart persistence. |
| Docker runtime | CI PASS / TARGET HOST NOT VERIFIED | Native ARM64 regular Node 24 Trixie image build, health/restart, security posture and cgroup test pass in CI. KitMCP coding environment has no Docker CLI, so no local host build/start or persistent-volume test was done. |
| Database backup/restore | TEST PASS / OPERATIONS OPEN | Encrypted backup/restore and security tests pass on synthetic DBs. Off-host backup, key custody, retention and restore drill on target storage remain open. |
| Private remote access | NOT CONFIGURED | No Cloudflare tunnel/DNS/Access policy deployed. Keep loopback-only until a mandatory Access allowlist is independently tested and origin bypass is impossible. |
| Child/privacy/legal safeguards | BLOCKED FOR REAL LEARNERS | Target age includes minors. No jurisdiction-approved consent, privacy notice, deletion/export, MFA/admin audit or public ranking controls. Use synthetic accounts only. |
| LLM tutor | DEFERRED | No provider or key connected. Empty placeholders only; actual API key must remain in deployment secrets. |
| Distroless runtime | REJECTED CANDIDATE | Embedded PostgreSQL binary is absent from its runtime package path. The experiment is explicitly non-blocking; supported default is Node 24 Trixie. |
| Image CVEs | ACCEPTANCE CAVEAT | Previous ARM64 Trivy scan reported 46 HIGH package findings / 11 CVEs, all without fixed versions at scan time. This is not a zero-CVE result; rescan before each release. |

## CI-only end-to-end track (no target-host deployment)

The initial GitHub Actions live HTTP run #119 passed **19/19 API E2E checks** on an ephemeral Ubuntu 24.04 runner. It exercised the real Fastify HTTP server, temporary PostgreSQL, synthetic admin publication, learner registration/login, draft persistence, C17 compile/run, accepted/wrong/compile-error/timeout classification, weighted scoring, hidden-test privacy, filesystem/network isolation, cross-account denial and app-process restart persistence.

The next iteration upgrades this to the actual supported CodeLearn Docker `runtime` image inside GitHub Actions: a temporary named `/data` volume, non-root/read-only app container, loopback-only host port, separate Room runner container on a disposable network, Chromium against the live app, and a real container restart followed by session/draft/progress verification. This is ephemeral CI infrastructure only; it does not deploy to the user's Docker host or create any persistent target-host resource.

The runner is built from Room commit `f33d00704c48774e88d1da9a9112f3b36938d846` and implements the Judge0 HTTP subset CodeLearn uses. It executes real C in a cgroup-v2 sandbox, but it is **not Judge0 CE**. The production Judge0 CE worker, independent security review and backend-only ingress remain separate readiness gates.

No local Docker build/pull, target-host Docker deployment, persistent-volume mutation, tunnel or DNS change has been made.

## Definition of Ready — private one-learner beta

All items below must pass before the product is called ready for private end-to-end use:

- [ ] Supported Node 24 Trixie image deployed on the intended dedicated Docker host, not inferred from GitHub CI.
- [ ] Persistent volume created by the operator; container remains non-root, read-only root, no capabilities, no-new-privileges, bounded CPU/RAM/PIDs and loopback-only host bind.
- [ ] Owner login, learner registration/login, CSRF rejection, role separation, draft import and cross-account isolation smoke-tested on the deployed instance.
- [ ] At least one genuinely approved exercise version is published with source/provenance, rights, statement, C17 reference, complete tests, checker/rubric and independent reviewer evidence.
- [ ] A dedicated Judge0 CE instance/worker boundary is deployed separately from app and DB; backend-only ingress, no network egress, exact CPU/wall/memory/PID/output caps, cross-job isolation and cleanup tests all pass.
- [ ] Run and Submit pass known-good, wrong-answer, compile-error, timeout, memory/output/PID-limit and provider-outage tests. No hidden testcase IO or provider token reaches the browser.
- [ ] Backup created outside the app volume, encryption key stored separately, restore into a new database verified, and rollback tested.
- [ ] Private remote preview, if needed, has mandatory Cloudflare Access allowlist and cannot bypass Access at the origin. Otherwise use localhost only.
- [ ] Synthetic-only learner data, privacy notice, retention and account deletion procedures agreed for this private pilot. No minors or real school data until the legal/safeguarding gate is approved.

## Definition of Ready — public launch

Public launch additionally requires jurisdiction-specific legal review, age/guardian consent where applicable, email verification and account recovery, admin MFA/audit, distributed rate limiting and trusted proxy configuration, production DR/retention/deletion, published content rights/review, public abuse controls and a validated operations/incident process. A private pilot pass does not imply public readiness.

## Next execution order

1. Finish the new container/browser E2E run; fix failures until the supported app image, volume, browser journey and restart test all pass.
2. Add memory/output/process-limit and runner-outage tests; keep every fixture synthetic and verify fail-closed behavior.
3. Validate the production Judge0 CE implementation separately; the CI Room adapter is not a substitute for that provider or its security review.
4. Complete content review for one pilot problem; keep the rest of the archive as drafts until their private reference/test assets are recovered or recreated and independently reviewed.
5. Only after CI and content/security gates pass, plan a target-host Docker deployment with persistent volume, backup/restore and loopback-only access. Do not deploy before that gate.

## Non-goals / safety rules

- Never enable arbitrary C execution inside the app container or use Docker socket/privileged mode to simulate a sandbox.
- Never fabricate testcase assets, rights clearance, reviewer identity or source provenance.
- Never expose a tunnel without mandatory Access policy.
- Never put learner data, passwords, Judge0 tokens or LLM keys in Git.
- Never treat a green build, SBOM or synthetic backup test as production security/DR certification.