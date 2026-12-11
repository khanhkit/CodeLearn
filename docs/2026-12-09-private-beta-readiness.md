# CodeLearn — Private Beta Readiness Gate

- Updated: 2026-12-11 ICT (CI #195)
- Current working target: POC 0.7.0 (PostgreSQL-only; native CI #195 full pass)
- Public repository: khanhkit/CodeLearn, PR #1, Draft/Open
- Scope: one-owner private evaluation with synthetic learner accounts; not public launch.

## Executive status

**NOT READY for first deployment or real learner use.** GitHub Actions run #197 completed full SUCCESS on the PostgreSQL-only topology: native x64/ARM64 app + PostgreSQL + browser, **207/207 PostgreSQL/Fastify checks on each architecture**, live E2E 25/25 each, Isolate 2.7 sandbox 18/18 and HTTP contract 8/8 on both architectures, official GCC 9.2.0, CodeQL, encrypted backup/restore and native ARM64 image build/SBOM/Trivy/Compose smoke. The ARM64 Compose lane performed a live PostgreSQL TLS handshake, rejected a wrong hostname and untrusted CA, verified loopback-only host binding and checked the 25-field `codelearn_runner` privilege matrix: no superuser/CREATEDB/CREATEROLE/replication/BYPASSRLS, schema USAGE without CREATE, CRUD only on `runner_submissions`, no TRUNCATE/REFERENCES/TRIGGER, and no SELECT on learner/session/attempt/draft/exercise/snapshot/job/outbox tables. Remote libpq connections require `PGSSLMODE=verify-full`, readable `PGSSLROOTCERT` and `PGGSSENCMODE=disable`; the 10-case transport preflight and live TLS test pass CI. PostgreSQL 18.7 remains the only runtime database: app `clab_app`, host adapter `codelearn_runner`, all jobs, snapshots, outbox and adapter results in one cluster; no SQLite/Redis/embedded runtime DB. Migrations 009–011 provide runner result persistence, transactional dispatch and lease-fenced background polling. The read-only PostgreSQL runtime report executes all seven aggregate sections and excludes learner/source/hidden-test/token/result fields. CI #198 confirms 208/208 PostgreSQL checks on x64 and ARM64, TEMP/public-schema revocations, the 25-field runner-role matrix, direct permission-denial checks and the psql credential-argv guard. Its ARM64 Compose/TLS smoke also confirms the psql `\getenv` bootstrap. The overall workflow is marked failed only because the x64 browser E2E setup hit HTTP 403 from the optional Microsoft APT feed before test execution; the feed is not required for the Ubuntu toolchain and CI #199 disables it on ephemeral runners. Unit 34/34, build PASS, content validation PASS (two drafts/24 tests), adapter tests 27/27, backup security 15/15, and `npm audit` zero high-severity package advisories. Background polling completes jobs without client GET, retries transient 503 and prevents duplicate polling across two instances. Runs #197 and #198 are CI evidence only: no target-host deployment, independent Isolate security approval or production worker. Production execution remains disabled. Rights/reviewer, identity/privacy/safeguarding, off-host backup/key custody, target-host firewall/transport and operations/monitoring remain open.

## Gate matrix

| Gate | State | Evidence / remaining work |
|---|---|---|
| Frontend/API production build | PASS (#197) | Native x64/ARM64 app/PostgreSQL/browser verification and ARM64 Docker image build passed; local `npm run build` also passes. |
| Authentication/session baseline | CI PASS (#197) / PRODUCT GAPS OPEN | Native x64/ARM64 external-PostgreSQL launcher and live Docker/browser flows pass, including persistence across app restart. No email verification, MFA or recovery. |
| Learner workspace/progress | PASS (#197) | PostgreSQL-only browser E2E 25/25 on x64 and ARM64 verifies login, catalogue, Run/Submit, progress and persistence after app restart. |
| Data-as-Code / grading | PASS FOR TWO DRAFTS | Two complete records, 24 testcase IO pairs, reference solutions, hints, rubric v1.0.0 and 100-point weights; importer is idempotent and backup includes JSONB. Both remain unpublished. |
| Source corpus | ARCHIVED / NOT RELEASE-READY | Version B PDF + raw extraction + 929 item index committed. 101 prior safe previews archived. 899 source items remain semantic drafts. Original private assets for the 101-task archive are absent. |
| Content approval | BLOCKED | Source cover/rights/attribution visual review, item-level language review, independent statement/reference/test review and reviewer approval remain open. The draft JSON stores private.tests and reference solutions as plaintext in this public repository by the current data-as-code decision. API redaction hides them from learners, not GitHub readers. This is an accepted tradeoff for now; do not claim repository-level confidentiality. |
| C execution sandbox | PG DISPATCH + NATIVE CI PASS / PRODUCTION BLOCKED | Run #197 passed 25/25 live E2E on x64 and ARM64, Isolate 2.7 sandbox 18/18 and HTTP contract 8/8 on both architectures, plus 207/207 PostgreSQL/Fastify checks on x64 and ARM64. The 10-case TLS/GSS preflight, live TLS CA/hostname tests and 25-field runner-role privilege matrix and direct TEMP/public-schema CREATE denial passed in CI #197. A local guard against psql credential argv exposure raises the suite to 208/208; CI #198 is pending. Migration 011 background polling, no-client-poll completion, transient 503 recovery and two-instance poll leases are included in that CI run. Background provider polling is implemented and tested; independent setuid/cgroup/mount review, dedicated production host, authenticated transport and operations remain open. Production `JUDGE0_EXECUTION_ENABLED=false`; no host worker deployed. |
| CI live E2E | PASS (RUN #197) / TARGET HOST NOT VERIFIED | Native x64 + ARM64 Docker/browser E2E 25/25 each; artifacts `16540247880` and `16538424759`. Two-service PostgreSQL-only Compose + host Isolate integration passed. This is ephemeral CI, not target-host deployment. |
| Draft C17 GCC verification | PASS (#197) | Official Judge0 GCC 9.2.0 image compiled both references and all 24 authored testcase IO pairs; both candidates 12/12 PASS. Artifact `16538779386`. Independent rights/reviewer approval remains pending. |
| Isolate 2.7 native cgroup-v2 prototype | CI PASS (RUN #197) / PRODUCTION BLOCKED | Native x64/ARM64 Isolate sandbox 18/18 + HTTP adapter 8/8 tests passed; artifacts `16538043151` and `16540417094`. The app/adapter share PostgreSQL. Independent setuid/seccomp/mount/host firewall review and target-host validation remain open; reviewer scope/evidence request is prepared in `docs/security/2026-12-11-isolate-independent-review-request.md`. |
| Judge0 GCC 9.2.0 compatibility | PASS (#197) | Official `judge0/compilers@sha256:c671c01c15fc125adb7d1634986a7e862767687bede532de85c3751fe7668c31`, linux/amd64; both candidates 12/12 PASS with GCC 9.2.0. Artifact `16538779386`. Compiler compatibility only, not sandbox security. |
| Docker runtime | CI PASS (RUN #197) / TARGET HOST NOT VERIFIED | Native ARM64 Node 24 Trixie image build, SBOM, Trivy, two-service Compose health/restart and PostgreSQL schema persistence pass. App is non-root/read-only/1 CPU/256 PIDs. KitMCP host has no Docker CLI; no target-host build/start or persistent-volume test was done. |
| Database backup/restore | TEST PASS / OPERATIONS OPEN | Encrypted backup/restore and security tests pass on synthetic DBs. Off-host backup, key custody, retention and restore drill on target storage remain open. |
| Private remote access | NOT CONFIGURED | No Cloudflare tunnel/DNS/Access policy deployed. Keep loopback-only until a mandatory Access allowlist is independently tested and origin bypass is impossible. |
| Child/privacy/legal safeguards | BLOCKED FOR REAL LEARNERS | Target age includes minors. No jurisdiction-approved consent, privacy notice, deletion/export, MFA/admin audit or public ranking controls. Use synthetic accounts only. |
| LLM tutor | DEFERRED | No provider or key connected. Actual API key must remain in deployment secrets. |
| Distroless runtime | RETIRED | The previous Distroless/embedded-PostgreSQL experiment has been removed from the supported Dockerfile and CI path. Current app runtime is Node 24 Trixie and uses a separate PostgreSQL service. |
| Image CVEs | ACCEPTANCE CAVEAT | Run #197 Trivy reported 46 HIGH package records across 11 CVEs, all without fixed versions. The policy passes because no fixed HIGH/CRITICAL findings were available; this is not a zero-CVE image and must be rescanned before release. |

## CI-only end-to-end track (no target-host deployment)

GitHub Actions run #197 completed **full workflow SUCCESS** on the PostgreSQL-only topology, with native x64 and ARM64 207/207 PostgreSQL/Fastify tests, 25/25 E2E, Isolate adapter, GCC 9.2.0, CodeQL, backup/restore and ARM64 Compose smoke. Its ARM64 Compose step also validated a live PostgreSQL TLS handshake, wrong-hostname/untrusted-CA rejection, loopback binding and a 25-field runner-role matrix, with GSS encryption disabled for SSL verification. This validates CI integration on disposable runners, not a production host.

Latest full-green run #197 artifacts: x64 E2E `16540247880`, ARM64 E2E `16538424759`; app evidence x64 `16539001944`, ARM64 `16539971272`; Isolate x64 `16538043151`, ARM64 `16540417094`; GCC 9.2.0 `16538779386`; ARM64 SBOM `16539556547`, security `16539164400`, backup cgroup `16538198358`. compiler image digest `sha256:c671c01c15fc125adb7d1634986a7e862767687bede532de85c3751fe7668c31`. The evidence reports omit testcase IO. Each architecture passed 25 checks:
- real C17 compile/execute, weighted grading, accepted progress, Wrong Answer and Compile Error;
- host-file/network isolation, CPU/wall timeout, cgroup OOM, output-size and PID caps;
- hidden-test privacy, source snapshot ownership, cross-account denial;
- real Chromium login/catalogue/Run/Submit/progress/reload/resume;
- PostgreSQL persistence across actual app-container restart;
- runner outage returns durable HTTP 202 acceptance and asynchronously persists SYSTEM_FAILED / RUNNER_SUBMISSION_UNCONFIRMED without a fabricated provider verdict.

The app runtime image ran in ephemeral GitHub Actions with a temporary named PostgreSQL data volume, separate PostgreSQL and app services, non-root/read-only app container, loopback-only host port, host-level Isolate adapter bound to the private Docker bridge, Chromium against the live app, and a real app-container restart. The adapter service ran as a non-root account in the `isolate` group; only the root-owned setuid Isolate binary was privileged. The E2E stopped the service and verified durable asynchronous acceptance followed by fail-closed dispatch. All containers, network, volume and service were cleaned up after the job.

Run #197 proves the current PostgreSQL-backed worker path and two-service Compose/TLS integration on disposable x64/ARM64 runners. It still does not certify a production worker, the host privilege boundary under independent review, a dedicated target host, production authentication/transport, or deployment operations. No local Docker build/pull, target-host Docker deployment, persistent-volume mutation, tunnel or DNS change has been made.

## First private deployment estimate

Revised planning estimate after CI #197 for a real private one-learner pilot: **5–8 working days** if a dedicated Isolate 2.7 host-level worker is already available and independent privilege-boundary/content reviews complete promptly; **2–3 weeks** if a worker VM must be provisioned or review, network isolation, backup/DR and privacy approvals take extra iterations. A synthetic-only technical demo can be deployed sooner, but it is not a ready-to-use graded pilot. This is not a commitment or readiness claim.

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

1. Native x64/ARM64 PostgreSQL-only app + adapter CI and split-host Compose/TLS/runner-role validation are complete through #197. Next: provision a dedicated worker host and conduct a controlled target-host rehearsal only after independent security review; no production worker is authorized yet.
2. Complete execution operations: migration 011 implements lease-fenced background result polling, bounded retry backoff and ten-minute job expiry; 207 PostgreSQL/Fastify checks cover no-client-poll completion, transient 503 retry, two-instance poll leases, runtime diagnostics and runner-role privileges. Terminal-job retention cleanup, cancellation, metrics/alerts, production load and shutdown/failover tests remain open.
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
