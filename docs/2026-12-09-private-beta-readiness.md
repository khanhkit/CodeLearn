# CodeLearn — Private Beta Readiness Gate

- Updated: 2026-12-10 ICT
- Current release: POC 0.6.0
- Public repository: khanhkit/CodeLearn, PR #1, Draft/Open
- Scope: one-owner private evaluation with synthetic learner accounts; not public launch.

## Executive status

**NOT READY for end-to-end coding practice / first deployment.** GitHub Actions run #150 completed the full workflow successfully on workflow/code head `bf4bba94`. It passed **25/25 live container + browser E2E checks on both native x64 and native ARM64**, strict GCC C17 verification, the official Judge0 GCC 9.2.0 compiler compatibility lane (both draft candidates 12/12, pinned image digest), x64/ARM64 application tests, CodeQL, encrypted backup/restore, native ARM64 image build, SBOM, vulnerability scan and smoke. E2E artifacts: x64 `16361651156`, ARM64 `16361880587`; official GCC 9.2.0 artifact `16359769717`; ARM64 backup artifact `16361770931`. The non-blocking Isolate 2.7 experiment passed compile/run, egress isolation, filesystem boundary, PID cap, CPU timeout and cgroup OOM on both architectures; file-size enforcement triggered `SIGXFSZ`, but the evidence collector could not stat the root-owned output file. The collector is fixed and run #151 must verify the exact size. This remains CI-only: no production execution worker exists; production Run/Submit remains disabled; and no deployment to the user's Docker host has occurred. The two complete task candidates remain unpublished pending rights/attribution and independent content/reference/test review. The KitControl ext4 volume remains below the user-defined 10% SafeDiskCleanup threshold; do not run a local Docker build/pull or create volumes until a fresh safe audit clears the threshold. KitMCP Docker MCP was last observed Not connected.

## Gate matrix

| Gate | State | Evidence / remaining work |
|---|---|---|
| Frontend/API production build | PASS | React/Vite + Fastify build passes in CI. |
| Authentication/session baseline | PASS WITH LIMITS | scrypt passwords, HttpOnly cookies, CSRF/origin checks, owner bootstrap, registration/login and session persistence tests. No email verification, MFA or recovery. |
| Learner workspace/progress | PASS IN CI | Attempt ownership, revisioned drafts, source snapshots, hints, recent attempts and accepted-only progress have integration/browser coverage. |
| Data-as-Code / grading | PASS FOR TWO DRAFTS | Two complete records, 24 testcase IO pairs, reference solutions, hints, rubric v1.0.0 and 100-point weights; importer is idempotent and backup includes JSONB. Both remain unpublished. |
| Source corpus | ARCHIVED / NOT RELEASE-READY | Version B PDF + raw extraction + 929 item index committed. 101 prior safe previews archived. 899 source items remain semantic drafts. Original private assets for the 101-task archive are absent. |
| Content approval | BLOCKED | Source cover/rights/attribution visual review, item-level language review, independent statement/reference/test review and reviewer approval remain open. The draft JSON stores private.tests and reference solutions as plaintext in this public repository by the current data-as-code decision. API redaction hides them from learners, not GitHub readers. This is an accepted tradeoff for now; do not claim repository-level confidentiality. |
| C execution sandbox | BLOCKED FOR PRODUCTION | No live dedicated Judge0 CE deployment; app container never executes learner code. JUDGE0_EXECUTION_ENABLED=false; Run/Submit fail closed. The CI-only Room adapter exercises real C execution in a cgroup-v2 sandbox through the Judge0 HTTP contract, but is not Judge0 CE and is not a production service. Official CE v1.13.1 is published as linux/amd64 only and its upstream deployment procedure specifies cgroup v1, so an ARM64 cgroup-v2 target requires a separate compatible worker or a different sandbox. Room supports ARM64/cgroup v2 but is a very new v0.1.0 project and explicitly lists VM-outside-container and non-7.0 kernels as untested; keep it CI-only pending independent review and target-equivalent testing. Do not use a shared/public judge. |
| CI live E2E | x64 + ARM64 PASS 25/25 (#150) | Artifacts `16361651156` (x64) and `16361880587` (ARM64). Full workflow #150 SUCCESS. |
| Draft C17 GCC verification | PASS x64 + ARM64 (#150) | GCC 15.2.0 x86_64 and GCC 13.3.0 aarch64 compiled both references with strict C17 flags; all 12 tests per candidate passed on both architectures. Evidence artifacts omit testcase IO. Independent review remains pending. |
| Isolate 2.7 native cgroup-v2 prototype | EXPERIMENTAL / functional checks pending | Runs #148–149 built and installed on native x64 and ARM64; systemd keeper, cgroup controllers and per-slice `MemorySwapMax=0` passed without host-wide swapoff. Run #151 full functional suite PASS on x64 and ARM64: C17, egress, filesystem, PID, CPU timeout, cgroup OOM, exact 65,536-byte file-size cap and cleanup. Artifacts `16361598796` / `16361239946`. Still non-blocking; default `/dev`, concurrency, quotas and independent setuid/seccomp/mount security review remain open. |
| Judge0 GCC 9.2.0 compatibility | PASS (#150) | Official `judge0/compilers@sha256:c671c01c15fc125adb7d1634986a7e862767687bede532de85c3751fe7668c31`, linux/amd64; both candidates 12/12 PASS with GCC 9.2.0. Artifact `16359769717`. Compiler compatibility only, not sandbox security. |
| Docker runtime | CI PASS / TARGET HOST NOT VERIFIED | Native ARM64 regular Node 24 Trixie image build, health/restart, security posture and cgroup test pass in CI. KitMCP coding environment has no Docker CLI, so no local host build/start or persistent-volume test was done. |
| Database backup/restore | TEST PASS / OPERATIONS OPEN | Encrypted backup/restore and security tests pass on synthetic DBs. Off-host backup, key custody, retention and restore drill on target storage remain open. |
| Private remote access | NOT CONFIGURED | No Cloudflare tunnel/DNS/Access policy deployed. Keep loopback-only until a mandatory Access allowlist is independently tested and origin bypass is impossible. |
| Child/privacy/legal safeguards | BLOCKED FOR REAL LEARNERS | Target age includes minors. No jurisdiction-approved consent, privacy notice, deletion/export, MFA/admin audit or public ranking controls. Use synthetic accounts only. |
| LLM tutor | DEFERRED | No provider or key connected. Actual API key must remain in deployment secrets. |
| Distroless runtime | REJECTED CANDIDATE | Embedded PostgreSQL binary is absent from its runtime package path. The experiment is explicitly non-blocking; supported default is Node 24 Trixie. |
| Image CVEs | ACCEPTANCE CAVEAT | Previous ARM64 Trivy scan reported 46 HIGH package findings / 11 CVEs, all without fixed versions at scan time. This is not a zero-CVE image; rescan before each release. |

## CI-only end-to-end track (no target-host deployment)

GitHub Actions run #119 previously passed 19/19 API E2E checks. Run #150 passed the full workflow and dedicated **container + browser E2E jobs with 25/25 checks on both x64 and ARM64** against the supported CodeLearn Docker runtime image. It also passed strict GCC verification on both architectures and the exact official GCC 9.2.0 compiler compatibility lane for both draft candidates.

Artifacts: run #150 x64 E2E artifact ID `16361651156` and ARM64 E2E artifact ID `16361880587`. Official Judge0 GCC 9.2.0 evidence artifact ID `16359769717`; compiler image digest `sha256:c671c01c15fc125adb7d1634986a7e862767687bede532de85c3751fe7668c31`. The evidence reports omit testcase IO. The evidence JSON records 25 checks:
- real C17 compile/execute, weighted grading, accepted progress, Wrong Answer and Compile Error;
- host-file/network isolation, CPU/wall timeout, cgroup OOM, output-size and PID caps;
- hidden-test privacy, source snapshot ownership, cross-account denial;
- real Chromium login/catalogue/Run/Submit/progress/reload/resume;
- PostgreSQL persistence across actual app-container restart;
- runner outage returns HTTP 503 RUNNER_SUBMISSION_UNCONFIRMED and persists SYSTEM_FAILED without a fabricated provider verdict.

The app runtime image ran in ephemeral GitHub Actions with a temporary named data volume, non-root/read-only app container, loopback-only host port, separate Room cgroup-v2 runner container on a disposable network, Chromium against the live app, and a real container restart. All containers, network and volume were removed after the job.

This proves the CodeLearn application flow and the CI Room adapter only. Room is not Judge0 CE. It does not certify a production Judge0 worker or its security configuration. No local Docker build/pull, target-host Docker deployment, persistent-volume mutation, tunnel or DNS change has been made.

## First private deployment estimate

Planning estimate for a real private one-learner pilot: **7–12 working days** if a compatible x86_64/cgroup-v1 worker is available and one task receives timely independent rights/content review; **2–3 weeks** if a dedicated worker VM must be provisioned or review/network-isolation work takes extra iterations. A synthetic-only technical demo can be deployed sooner, but it is not a ready-to-use graded pilot. This is not a commitment or readiness claim.

## Definition of Ready — private one-learner beta

All items below must pass before the product is called ready for private end-to-end use:

- [ ] Supported Node 24 Trixie image deployed on the intended dedicated Docker host, not inferred from GitHub CI.
- [ ] Persistent volume created by the operator; container remains non-root, read-only root, no capabilities, no-new-privileges, bounded CPU/RAM/PIDs and loopback-only host bind.
- [ ] Owner login, learner registration/login, CSRF rejection, role separation, draft import and cross-account isolation smoke-tested on the deployed instance.
- [ ] At least one genuinely approved exercise version is published with source/provenance, rights, statement, C17 reference, complete tests, checker/rubric and independent reviewer evidence.
- [ ] Owner acknowledges the accepted tradeoff: hidden testcase IO is visible to public GitHub readers, although the learner API redacts it. If true secrecy from repository readers becomes a requirement, move tests to private storage or encrypt them with a deployment-only key.
- [ ] A dedicated Judge0 CE instance/worker boundary is deployed separately from app and DB; backend-only ingress, no network egress, exact CPU/wall/memory/PID/output caps, cross-job isolation and cleanup tests all pass.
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
