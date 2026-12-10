# CodeLearn — Private Beta Readiness Gate

- Updated: 2026-12-10 ICT
- Current working target: POC 0.7.0 (PostgreSQL-only; native CI pending)
- Public repository: khanhkit/CodeLearn, PR #1, Draft/Open
- Scope: one-owner private evaluation with synthetic learner accounts; not public launch.

## Executive status

**NOT READY for first deployment.** Previous GitHub Actions run #179 (2026-12-10) passed on the earlier SQLite-adapter / embedded-PostgreSQL topology; it is historical evidence and does not validate the new architecture. The current working tree makes PostgreSQL 18.7 the only production data store: the app uses `clab_app`, the host Isolate adapter uses `codelearn_runner`, and adapter token/status/results live in `clab_recreated.runner_submissions` (migration 009) in the same cluster. Compose declares separate PostgreSQL and app services; the app image contains no DB process or DB files. Migration 010 adds the PostgreSQL execution outbox and lease-fenced background dispatcher; expiry is fail-closed with no automatic replay. Local evidence now: domain/unit 34/34, build PASS, content validation PASS, PostgreSQL/Fastify integration **199/199**, adapter-specific PostgreSQL tests **27/27**, app entrypoint restart/session smoke PASS, `npm audit` 0 high-severity findings, backup security 15/15. The content candidate verifier is locally blocked because GCC is absent; the browser suite is locally blocked because Playwright requires a host `libatomic.so.1`. Native x64/ARM64 CI for the new Compose/worker topology has not run. Provider polling still occurs from the authenticated GET handler, not a background poll worker. Do not infer deploy readiness from old run #179. Production execution remains disabled. Independent Isolate setuid/cgroup/seccomp review, host firewall/transport, rights/reviewer gates, identity/privacy/safeguarding, off-host backup/key custody and operational monitoring remain open.

## Gate matrix

| Gate | State | Evidence / remaining work |
|---|---|---|
| Frontend/API production build | LOCAL PASS / NEW CI PENDING | Current working tree: `npm run build` passes; native x64/ARM64 workflow must verify the PostgreSQL-only app image. |
| Authentication/session baseline | LOCAL PASS WITH LIMITS | Current external-PostgreSQL app entrypoint smoke verifies owner login and session continuity after API restart. New Docker/Compose E2E is pending. No email verification, MFA or recovery. |
| Learner workspace/progress | PREVIOUS CI PASS / NEW CI PENDING | Prior #179 browser evidence is historical; the new PostgreSQL-only app/browser workflow has not run. |
| Data-as-Code / grading | PASS FOR TWO DRAFTS | Two complete records, 24 testcase IO pairs, reference solutions, hints, rubric v1.0.0 and 100-point weights; importer is idempotent and backup includes JSONB. Both remain unpublished. |
| Source corpus | ARCHIVED / NOT RELEASE-READY | Version B PDF + raw extraction + 929 item index committed. 101 prior safe previews archived. 899 source items remain semantic drafts. Original private assets for the 101-task archive are absent. |
| Content approval | BLOCKED | Source cover/rights/attribution visual review, item-level language review, independent statement/reference/test review and reviewer approval remain open. The draft JSON stores private.tests and reference solutions as plaintext in this public repository by the current data-as-code decision. API redaction hides them from learners, not GitHub readers. This is an accepted tradeoff for now; do not claim repository-level confidentiality. |
| C execution sandbox | LOCAL PG DISPATCH PASS / NATIVE CI PENDING / PRODUCTION BLOCKED | Current working tree: 27/27 PostgreSQL-backed adapter tests; 199/199 PostgreSQL/Fastify integration checks including dispatch outbox, two API instances/one provider submit and lease-expiry no-replay. Run #179 remains historical Isolate security evidence only. Native x64/ARM64 Docker + host-worker CI, background provider polling, independent setuid/cgroup/mount review and production transport/ops remain open. Production `JUDGE0_EXECUTION_ENABLED=false`; no host worker deployed. |
| CI live E2E | PREVIOUS TOPOLOGY PASS / NEW TOPOLOGY PENDING | Run #179 artifacts `16409329210` (x64) and `16410277873` (ARM64) prove the old topology only. PostgreSQL-only Compose + host-worker E2E still needs a fresh run. |
| Draft C17 GCC verification | PASS x64 + ARM64 (#178) | GCC 15.2.0 x86_64 and GCC 13.3.0 aarch64 compiled both references with strict C17 flags; all 12 tests per candidate passed on both architectures. Evidence artifacts omit testcase IO. Independent review remains pending. |
| Isolate 2.7 native cgroup-v2 prototype | HISTORICAL SANDBOX PASS / NEW PG INTEGRATION PENDING | Run #179 artifacts `16410817179` (x64), `16408884328` (ARM64) remain useful sandbox evidence, but adapter restart state was SQLite-backed. The replacement PostgreSQL worker integration must pass a new native x64/ARM64 run; independent setuid/seccomp/mount review remains open. |
| Judge0 GCC 9.2.0 compatibility | PASS (#178) | Official `judge0/compilers@sha256:c671c01c15fc125adb7d1634986a7e862767687bede532de85c3751fe7668c31`, linux/amd64; both candidates 12/12 PASS with GCC 9.2.0. Artifact `16409976760`. Compiler compatibility only, not sandbox security. |
| Docker runtime | CI PASS / TARGET HOST NOT VERIFIED | Native ARM64 regular Node 24 Trixie image build, health/restart, security posture and cgroup test pass in CI. KitMCP coding environment has no Docker CLI, so no local host build/start or persistent-volume test was done. |
| Database backup/restore | TEST PASS / OPERATIONS OPEN | Encrypted backup/restore and security tests pass on synthetic DBs. Off-host backup, key custody, retention and restore drill on target storage remain open. |
| Private remote access | NOT CONFIGURED | No Cloudflare tunnel/DNS/Access policy deployed. Keep loopback-only until a mandatory Access allowlist is independently tested and origin bypass is impossible. |
| Child/privacy/legal safeguards | BLOCKED FOR REAL LEARNERS | Target age includes minors. No jurisdiction-approved consent, privacy notice, deletion/export, MFA/admin audit or public ranking controls. Use synthetic accounts only. |
| LLM tutor | DEFERRED | No provider or key connected. Actual API key must remain in deployment secrets. |
| Distroless runtime | RETIRED | The previous Distroless/embedded-PostgreSQL experiment has been removed from the supported Dockerfile and CI path. Current app runtime is Node 24 Trixie and uses a separate PostgreSQL service. |
| Image CVEs | ACCEPTANCE CAVEAT | Previous ARM64 Trivy scan reported 46 HIGH package findings / 11 CVEs, all without fixed versions at scan time. This is not a zero-CVE image; rescan before each release. |

## CI-only end-to-end track (no target-host deployment)

GitHub Actions run #179 passed the previous SQLite-journal/embedded-PG integration topology and remains historical sandbox evidence only. It does **not** validate the new PostgreSQL-only worker or the new two-service Compose runtime. The current topology requires a fresh full run on native x64 and ARM64 before this gate can be marked green.

Artifacts: run #179 x64 E2E artifact ID `16409329210` and ARM64 E2E artifact ID `16410277873`. Isolate artifacts x64 `16410817179`, ARM64 `16408884328`. Official Judge0 GCC 9.2.0 evidence artifact ID `16409548384`; compiler image digest `sha256:c671c01c15fc125adb7d1634986a7e862767687bede532de85c3751fe7668c31`. The evidence reports omit testcase IO. The evidence JSON records 25 checks:
- real C17 compile/execute, weighted grading, accepted progress, Wrong Answer and Compile Error;
- host-file/network isolation, CPU/wall timeout, cgroup OOM, output-size and PID caps;
- hidden-test privacy, source snapshot ownership, cross-account denial;
- real Chromium login/catalogue/Run/Submit/progress/reload/resume;
- PostgreSQL persistence across actual app-container restart;
- runner outage returns HTTP 503 RUNNER_SUBMISSION_UNCONFIRMED and persists SYSTEM_FAILED without a fabricated provider verdict.

The app runtime image ran in ephemeral GitHub Actions with a temporary named data volume, non-root/read-only app container, loopback-only host port, host-level Isolate adapter bound to the private Docker bridge, Chromium against the live app, and a real container restart. The adapter service ran as a non-root account in the `isolate` group; only the root-owned setuid Isolate binary was privileged. The E2E stopped the service and verified fail-closed dispatch. All containers, network, volume and service were cleaned up after the job.

This previous run proves the earlier CodeLearn application flow and CI Isolate adapter path only; it does not prove the updated PostgreSQL-backed worker path or two-service Compose deployment. It does not certify a production worker, the host privilege boundary under independent review, durable queue/recovery, production authentication/transport, or deployment operations. No local Docker build/pull, target-host Docker deployment, persistent-volume mutation, tunnel or DNS change has been made.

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

1. Finish native x64/ARM64 CI for the PostgreSQL-only app + adapter topology, including shared-cluster authentication, `runner_submissions` durability after restart, host runner integration, backup/restore and app/browser E2E.
2. Complete the asynchronous execution lifecycle: move provider result polling off `GET /api/execution-jobs/:id` into a PostgreSQL lease-backed background worker, add durable retry scheduling for read-only polls, terminal-job retention cleanup, observability and shutdown/failover tests. Dispatch outbox, 30-second submission lease and ambiguous no-replay recovery now exist in migration 010; native CI evidence is still pending.
3. Obtain independent Isolate 2.7 setuid/cgroup/mount/seccomp/host-boundary review; see `docs/research/2026-12-10-isolate-setuid-boundary-review.md`. Do not deploy Isolate inside the app container.
4. Complete rights and independent review for a 10–12 problem private pilot; keep all unreviewed content unpublished. Confirm the public-repository test-data tradeoff; do not claim hidden tests in public Git are confidential.
5. Complete off-host backup/key custody/restore drill, privacy/safeguarding and age/consent decision, production identity/MFA/recovery, HTTPS/Access edge controls and rate-limit/abuse controls.
6. Only after all gates pass, schedule the first target-host deployment. Keep initial pilot private and loopback-only; do not open a public tunnel/DNS route by default.

## Non-goals / safety rules

- Never enable arbitrary C execution inside the app container or use Docker socket/privileged mode to simulate a sandbox.
- Never fabricate testcase assets, rights clearance, reviewer identity or source provenance.
- Never expose a tunnel without mandatory Access policy.
- Never put learner data, passwords, Judge0 tokens or LLM keys in Git.
- Never treat a green build, SBOM or synthetic backup test as production security/DR certification.
