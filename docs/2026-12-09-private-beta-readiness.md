# CodeLearn — Private Beta Readiness Gate

- Updated: 2026-12-10 ICT
- Current release: POC 0.6.0
- Public repository: khanhkit/CodeLearn, PR #1, Draft/Open
- Scope: one-owner private evaluation with synthetic learner accounts; not public launch.

## Executive status

**NOT READY for end-to-end coding practice / first deployment.** GitHub Actions run #178 completed the full workflow successfully on PR/code head `cc068ad`. The host-level Isolate 2.7 adapter is integrated into the real CodeLearn app-container E2E: **25/25 live app/browser checks on both native x64 and native ARM64**, with **18/18 Isolate sandbox hardening checks + 8/8 Judge0 HTTP contract checks on each architecture**. Run #178 also verified eighteen adapter lifecycle/persistence/reconciliation tests and startup cleanup of stale sandbox directories on both architectures. Run #177 had already verified a real systemd process-restart recovery smoke on both architectures. The app container reaches the adapter only through a private ephemeral Docker bridge with per-run token auth; the adapter runs as dedicated non-root `codelearn-isolate` outside `/home/runner`, with no sudo or Docker group, and only the root-owned setuid Isolate binary is privileged. The app container remains non-root, read-only, capability-free and without host mounts. Run #178 also passed strict GCC C17 verification, official Judge0 GCC 9.2.0 compatibility (both draft candidates 12/12, pinned image digest), x64/ARM64 application tests, CodeQL, encrypted backup/restore, native ARM64 image build, SBOM, vulnerability scan and smoke. E2E artifacts: x64 `16410331582`, ARM64 `16409386988`; Isolate artifacts x64 `16410985195`, ARM64 `16408699760`; official GCC 9.2.0 artifact `16409976760`; ARM64 backup artifact `16408928170`; ARM64 SBOM `16410800297`. The Room runner has been retired from the active workflow. This remains CI-only evidence: no production execution worker exists, production Run/Submit remains disabled, and no deployment to the user's Docker host has occurred. Independent privilege-boundary review, production queue/lease orchestration, production authentication/transport, host operations, source rights/attribution and independent content/reference/test review remain open. The adapter SQLite journal and fail-closed interrupted-job recovery are verified by run #177. Startup reconciliation of stale box directories is verified by run #178; cgroup-only orphan discovery/cleanup from lock records is locally tested (25/25) and pending run #179. The two complete task candidates remain unpublished. The last verified KitControl ext4 snapshot (2026-12-02) was below the user-defined 10% SafeDiskCleanup threshold; no fresh disk audit has been performed in this run. Do not run a local Docker build/pull or create volumes until a fresh safe audit clears the threshold.

## Gate matrix

| Gate | State | Evidence / remaining work |
|---|---|---|
| Frontend/API production build | PASS | React/Vite + Fastify build passes in CI. |
| Authentication/session baseline | PASS WITH LIMITS | scrypt passwords, HttpOnly cookies, CSRF/origin checks, owner bootstrap, registration/login and session persistence tests. No email verification, MFA or recovery. |
| Learner workspace/progress | PASS IN CI | Attempt ownership, revisioned drafts, source snapshots, hints, recent attempts and accepted-only progress have integration/browser coverage. |
| Data-as-Code / grading | PASS FOR TWO DRAFTS | Two complete records, 24 testcase IO pairs, reference solutions, hints, rubric v1.0.0 and 100-point weights; importer is idempotent and backup includes JSONB. Both remain unpublished. |
| Source corpus | ARCHIVED / NOT RELEASE-READY | Version B PDF + raw extraction + 929 item index committed. 101 prior safe previews archived. 899 source items remain semantic drafts. Original private assets for the 101-task archive are absent. |
| Content approval | BLOCKED | Source cover/rights/attribution visual review, item-level language review, independent statement/reference/test review and reviewer approval remain open. The draft JSON stores private.tests and reference solutions as plaintext in this public repository by the current data-as-code decision. API redaction hides them from learners, not GitHub readers. This is an accepted tradeoff for now; do not claim repository-level confidentiality. |
| C execution sandbox | CI INTEGRATION PASS / PRODUCTION BLOCKED | Run #178 proves the host-level Isolate 2.7 adapter path on native x64 + ARM64: app/browser 25/25, sandbox 18/18, HTTP contract 8/8 and eighteen lifecycle/persistence/reconciliation tests per architecture. Adapter is non-root, token-protected and private-bridge-only in CI. It is not Judge0 CE and is not production-approved; independent setuid/cgroup/mount/security review, production queue/lease orchestration, production transport/auth and target-host operational validation remain open. Production `JUDGE0_EXECUTION_ENABLED=false`; no worker deployed. |
| CI live E2E | x64 + ARM64 PASS 25/25 (#178) | Host-level Isolate app integration. Artifacts `16410331582` (x64) and `16409386988` (ARM64). Full workflow #178 SUCCESS. |
| Draft C17 GCC verification | PASS x64 + ARM64 (#178) | GCC 15.2.0 x86_64 and GCC 13.3.0 aarch64 compiled both references with strict C17 flags; all 12 tests per candidate passed on both architectures. Evidence artifacts omit testcase IO. Independent review remains pending. |
| Isolate 2.7 native cgroup-v2 prototype | CI INTEGRATION PASS / PRODUCTION REVIEW OPEN | Run #178: **18/18 sandbox + 8/8 HTTP contract + 25/25 app/browser E2E** on both x64 and ARM64; eighteen adapter tests and stale-directory reconciliation pass. Artifacts Isolate `16410985195` / `16408699760`; E2E `16410331582` / `16409386988`. Run #177 verified the systemd process-restart smoke. The next local follow-up discovers cgroup-only orphans via Isolate lock records and tests real orphan cleanup; pending run #179. Independent setuid/seccomp/mount review and production queue/lease design remain open. |
| Judge0 GCC 9.2.0 compatibility | PASS (#178) | Official `judge0/compilers@sha256:c671c01c15fc125adb7d1634986a7e862767687bede532de85c3751fe7668c31`, linux/amd64; both candidates 12/12 PASS with GCC 9.2.0. Artifact `16409976760`. Compiler compatibility only, not sandbox security. |
| Docker runtime | CI PASS / TARGET HOST NOT VERIFIED | Native ARM64 regular Node 24 Trixie image build, health/restart, security posture and cgroup test pass in CI. KitMCP coding environment has no Docker CLI, so no local host build/start or persistent-volume test was done. |
| Database backup/restore | TEST PASS / OPERATIONS OPEN | Encrypted backup/restore and security tests pass on synthetic DBs. Off-host backup, key custody, retention and restore drill on target storage remain open. |
| Private remote access | NOT CONFIGURED | No Cloudflare tunnel/DNS/Access policy deployed. Keep loopback-only until a mandatory Access allowlist is independently tested and origin bypass is impossible. |
| Child/privacy/legal safeguards | BLOCKED FOR REAL LEARNERS | Target age includes minors. No jurisdiction-approved consent, privacy notice, deletion/export, MFA/admin audit or public ranking controls. Use synthetic accounts only. |
| LLM tutor | DEFERRED | No provider or key connected. Actual API key must remain in deployment secrets. |
| Distroless runtime | REJECTED CANDIDATE | Embedded PostgreSQL binary is absent from its runtime package path. The experiment is explicitly non-blocking; supported default is Node 24 Trixie. |
| Image CVEs | ACCEPTANCE CAVEAT | Previous ARM64 Trivy scan reported 46 HIGH package findings / 11 CVEs, all without fixed versions at scan time. This is not a zero-CVE image; rescan before each release. |

## CI-only end-to-end track (no target-host deployment)

GitHub Actions run #119 previously passed 19/19 API E2E checks. Run #177 passed the full workflow and dedicated **container + browser E2E jobs with 25/25 checks on both x64 and ARM64**, using the dedicated host-level Isolate 2.7 adapter. It also passed strict GCC verification on both architectures and the exact official GCC 9.2.0 compiler compatibility lane for both draft candidates.

Artifacts: run #178 x64 E2E artifact ID `16410331582` and ARM64 E2E artifact ID `16409386988`. Isolate artifacts x64 `16410985195`, ARM64 `16408699760`. Official Judge0 GCC 9.2.0 evidence artifact ID `16409976760`; compiler image digest `sha256:c671c01c15fc125adb7d1634986a7e862767687bede532de85c3751fe7668c31`. The evidence reports omit testcase IO. The evidence JSON records 25 checks:
- real C17 compile/execute, weighted grading, accepted progress, Wrong Answer and Compile Error;
- host-file/network isolation, CPU/wall timeout, cgroup OOM, output-size and PID caps;
- hidden-test privacy, source snapshot ownership, cross-account denial;
- real Chromium login/catalogue/Run/Submit/progress/reload/resume;
- PostgreSQL persistence across actual app-container restart;
- runner outage returns HTTP 503 RUNNER_SUBMISSION_UNCONFIRMED and persists SYSTEM_FAILED without a fabricated provider verdict.

The app runtime image ran in ephemeral GitHub Actions with a temporary named data volume, non-root/read-only app container, loopback-only host port, host-level Isolate adapter bound to the private Docker bridge, Chromium against the live app, and a real container restart. The adapter service ran as a non-root account in the `isolate` group; only the root-owned setuid Isolate binary was privileged. The E2E stopped the service and verified fail-closed dispatch. All containers, network, volume and service were cleaned up after the job.

This proves the CodeLearn application flow and the CI Isolate adapter path only. It does not certify a production worker, the host privilege boundary under independent review, durable queue/recovery, production authentication/transport, or deployment operations. No local Docker build/pull, target-host Docker deployment, persistent-volume mutation, tunnel or DNS change has been made.

## First private deployment estimate

Planning estimate for a real private one-learner pilot: **7–12 working days** if a dedicated Isolate 2.7 host-level worker can be provisioned and the privilege-boundary/content reviews complete promptly; **2–3 weeks** if a dedicated worker VM, production queue/authentication, or independent review takes extra iterations. A synthetic-only technical demo can be deployed sooner, but it is not a ready-to-use graded pilot. This is not a commitment or readiness claim.

## Definition of Ready — private one-learner beta

All items below must pass before the product is called ready for private end-to-end use:

- [ ] Supported Node 24 Trixie image deployed on the intended dedicated Docker host, not inferred from GitHub CI.
- [ ] Persistent volume created by the operator; container remains non-root, read-only root, no capabilities, no-new-privileges, bounded CPU/RAM/PIDs and loopback-only host bind.
- [ ] Owner login, learner registration/login, CSRF rejection, role separation, draft import and cross-account isolation smoke-tested on the deployed instance.
- [ ] At least one genuinely approved exercise version is published with source/provenance, rights, statement, C17 reference, complete tests, checker/rubric and independent reviewer evidence.
- [ ] Owner acknowledges the accepted tradeoff: hidden testcase IO is visible to public GitHub readers, although the learner API redacts it. If true secrecy from repository readers becomes a requirement, move tests to private storage or encrypt them with a deployment-only key.
- [ ] A dedicated Isolate 2.7 host-level worker (or separately validated Judge0 CE worker) is deployed separately from app and DB; backend-only ingress with authenticated transport, no network egress, exact CPU/wall/memory/PID/output caps, cross-job isolation, durable queue/recovery and cleanup tests all pass.
- [ ] Run and Submit pass known-good, wrong-answer, compile-error, timeout, memory/output/PID-limit and provider-outage tests. No hidden testcase IO or provider token reaches the browser.
- [ ] Backup created outside the app volume, encryption key stored separately, restore into a new database verified, and rollback tested.
- [ ] Private remote preview, if needed, has mandatory Cloudflare Access allowlist and cannot bypass Access at the origin. Otherwise use localhost only.
- [ ] Synthetic-only learner data, privacy notice, retention and account deletion procedures agreed for this private pilot. No minors or real school data until the legal/safeguarding gate is approved.

## Definition of Ready — public launch

Public launch additionally requires jurisdiction-specific legal review, age/guardian consent where applicable, email verification and account recovery, admin MFA/audit, distributed rate limiting and trusted proxy configuration, production DR/retention/deletion, published content rights/review, public abuse controls and a validated operations/incident process. A private pilot pass does not imply public readiness.

## Next execution order

1. Prototype IOI Isolate 2.7 directly on native x64 and ARM64 GitHub-hosted VMs with cgroup v2; do not run it in Docker. Research and test plan: docs/research/2026-12-10-isolate-v2-production-sandbox-research.md. If Isolate fails, retain a separate x86_64/cgroup-v1 Judge0 CE worker as the fallback described in docs/research/2026-12-10-judge0-ce-production-feasibility.md.
2. Add a CI integration lane for the pinned official Judge0 CE release only if the runner can provide the required kernel/cgroup features; otherwise use a disposable dedicated cgroup-v1 test VM as a GitHub Actions self-hosted runner. Keep the Room lane as a fast cgroup-v2 regression suite, not as production proof.
3. Complete rights and independent review for one pilot exercise; keep all unreviewed content unpublished. Confirm the accepted public-repository test-data tradeoff; move/encrypt only if the secrecy requirement changes.
4. Complete off-host backup/key custody/retention, privacy/safeguarding decision and Access/origin controls.
5. Only after all gates pass, schedule the first target-host deployment. Initial pilot should be private and loopback-only; no public exposure by default.

## Non-goals / safety rules

- Never enable arbitrary C execution inside the app container or use Docker socket/privileged mode to simulate a sandbox.
- Never fabricate testcase assets, rights clearance, reviewer identity or source provenance.
- Never expose a tunnel without mandatory Access policy.
- Never put learner data, passwords, Judge0 tokens or LLM keys in Git.
- Never treat a green build, SBOM or synthetic backup test as production security/DR certification.
