# CodeLearn — Private Beta Readiness Gate

- Updated: 2026-12-31 ICT (CI #245 + ingress/egress firewall remediation)
- Current working target: POC 0.7.0 (PostgreSQL-only; native CI #199 full pass)
- Public repository: khanhkit/CodeLearn, PR #1, Draft/Open
- Scope: one-owner private evaluation with synthetic learner accounts; not public launch.

## Executive status

**NOT READY for first deployment or real learner use.** GitHub Actions run #199 completed full SUCCESS on the PostgreSQL-only topology: native x64/ARM64 app + PostgreSQL + browser, **208/208 PostgreSQL/Fastify checks on each architecture**, live E2E 25/25 each, Isolate 2.7 sandbox 18/18 and HTTP contract 8/8 on both architectures, official GCC 9.2.0, CodeQL, encrypted backup/restore and native ARM64 image build/SBOM/Trivy/Compose smoke. The ARM64 Compose lane performed a live PostgreSQL TLS handshake, rejected a wrong hostname and untrusted CA, verified loopback-only host binding and checked the 25-field `codelearn_runner` privilege matrix: no superuser/CREATEDB/CREATEROLE/replication/BYPASSRLS, schema USAGE without CREATE, CRUD only on `runner_submissions`, no TRUNCATE/REFERENCES/TRIGGER, and no SELECT on learner/session/attempt/draft/exercise/snapshot/job/outbox tables. Remote libpq connections require `PGSSLMODE=verify-full`, readable `PGSSLROOTCERT` and `PGGSSENCMODE=disable`; the 10-case transport preflight and live TLS test pass CI. PostgreSQL 18.7 remains the only runtime database: app `clab_app`, host adapter `codelearn_runner`, all jobs, snapshots, outbox and adapter results in one cluster; no SQLite/Redis/embedded runtime DB. Migrations 009–011 provide runner result persistence, transactional dispatch and lease-fenced background polling. The read-only PostgreSQL runtime report executes all seven aggregate sections and excludes learner/source/hidden-test/token/result fields. CI #199 confirms 208/208 PostgreSQL checks on x64 and ARM64, TEMP/public-schema revocations, the 25-field runner-role matrix, direct permission-denial checks and the psql `\getenv` bootstrap. The x64 browser E2E setup also passes after the workflow disables the unused Microsoft APT feed that returned HTTP 403 in #198. Unit 34/34, build PASS, content validation PASS (two drafts/24 tests), adapter tests 27/27, backup security 15/15, and `npm audit` zero high-severity package advisories. Background polling completes jobs without client GET, retries transient 503 and prevents duplicate polling across two instances. Run #199 is CI evidence only: no target-host deployment, independent Isolate security approval or production worker. Production execution remains disabled. Rights/reviewer, identity/privacy/safeguarding, off-host backup/key custody, target-host firewall/transport and operations/monitoring remain open.

## Gate matrix

| Gate | State | Evidence / remaining work |
|---|---|---|
| Frontend/API production build | PASS (#199) | Native x64/ARM64 app/PostgreSQL/browser verification and ARM64 Docker image build passed; local `npm run build` also passes. |
| Authentication/session baseline | CI PASS (#199) / PRODUCT GAPS OPEN | Native x64/ARM64 external-PostgreSQL launcher and live Docker/browser flows pass, including persistence across app restart. No email verification, MFA or recovery. |
| Learner workspace/progress | PASS (#199) | PostgreSQL-only browser E2E 25/25 on x64 and ARM64 verifies login, catalogue, Run/Submit, progress and persistence after app restart. |
| Data-as-Code / grading | PASS FOR TWO DRAFTS | Two complete records, 24 testcase IO pairs, reference solutions, hints, rubric v1.0.0 and 100-point weights; importer is idempotent and backup includes JSONB. Both remain unpublished. |
| Source corpus | ARCHIVED / NOT RELEASE-READY | Version B PDF + raw extraction + 929 item index committed. 101 prior safe previews archived. 899 source items remain semantic drafts. Original private assets for the 101-task archive are absent. |
| Content approval | BLOCKED | Source cover/rights/attribution visual review, item-level language review, independent statement/reference/test review and reviewer approval remain open. The draft JSON stores private.tests and reference solutions as plaintext in this public repository by the current data-as-code decision. API redaction hides them from learners, not GitHub readers. This is an accepted tradeoff for now; do not claim repository-level confidentiality. |
| C execution sandbox | PG DISPATCH + NATIVE CI PASS / PRODUCTION BLOCKED | Run #199 passed 25/25 live E2E on x64 and ARM64, Isolate 2.7 sandbox 18/18 and HTTP contract 8/8 on both architectures, plus 208/208 PostgreSQL/Fastify checks on x64 and ARM64. The 10-case TLS/GSS preflight, live TLS CA/hostname tests, 25-field runner-role privilege matrix, direct TEMP/public-schema CREATE denial and psql `\getenv` bootstrap passed in CI #199. Migration 011 background polling, no-client-poll completion, transient 503 recovery and two-instance poll leases are included in that CI run. Background provider polling is implemented and tested; independent setuid/cgroup/mount review, dedicated production host, authenticated transport and operations remain open. Production `JUDGE0_EXECUTION_ENABLED=false`; no host worker deployed. |
| CI live E2E | PASS (RUN #199) / TARGET HOST NOT VERIFIED | Native x64 + ARM64 Docker/browser E2E 25/25 each; artifacts `16540247880` and `16538424759`. Two-service PostgreSQL-only Compose + host Isolate integration passed. This is ephemeral CI, not target-host deployment. |
| Draft C17 GCC verification | PASS (#199) | Official Judge0 GCC 9.2.0 image compiled both references and all 24 authored testcase IO pairs; both candidates 12/12 PASS. Artifact `16538779386`. Independent rights/reviewer approval remains pending. |
| Isolate 2.7 native cgroup-v2 prototype | CI PASS (RUN #199) / PRODUCTION BLOCKED | Native x64/ARM64 Isolate sandbox 18/18 + HTTP adapter 8/8 tests passed; artifacts `16538043151` and `16540417094`. The app/adapter share PostgreSQL. Independent setuid/seccomp/mount/host firewall review and target-host validation remain open; reviewer scope/evidence request is prepared in `docs/security/2026-12-11-isolate-independent-review-request.md`. |
| Judge0 GCC 9.2.0 compatibility | PASS (#199) | Official `judge0/compilers@sha256:c671c01c15fc125adb7d1634986a7e862767687bede532de85c3751fe7668c31`, linux/amd64; both candidates 12/12 PASS with GCC 9.2.0. Artifact `16538779386`. Compiler compatibility only, not sandbox security. |
| Docker runtime | CI PASS (RUN #199) / TARGET HOST NOT VERIFIED | Native ARM64 Node 24 Trixie image build, SBOM, Trivy, two-service Compose health/restart and PostgreSQL schema persistence pass. App is non-root/read-only/1 CPU/256 PIDs. KitMCP host has no Docker CLI; no target-host build/start or persistent-volume test was done. |
| Database backup/restore | TEST PASS / OPERATIONS OPEN | Encrypted backup/restore and security tests pass on synthetic DBs. Off-host backup, key custody, retention and restore drill on target storage remain open. |
| Private remote access | NOT CONFIGURED | No Cloudflare tunnel/DNS/Access policy deployed. Keep loopback-only until a mandatory Access allowlist is independently tested and origin bypass is impossible. |
| Child/privacy/legal safeguards | BLOCKED FOR REAL LEARNERS | Target age includes minors. No jurisdiction-approved consent, privacy notice, deletion/export, MFA/admin audit or public ranking controls. Use synthetic accounts only. |
| LLM tutor | DEFERRED | No provider or key connected. Actual API key must remain in deployment secrets. |
| Distroless runtime | RETIRED | The previous Distroless/embedded-PostgreSQL experiment has been removed from the supported Dockerfile and CI path. Current app runtime is Node 24 Trixie and uses a separate PostgreSQL service. |
| Image CVEs | ACCEPTANCE CAVEAT | Run #199 Trivy reported 46 HIGH package records across 11 CVEs, all without fixed versions. The policy passes because no fixed HIGH/CRITICAL findings were available; this is not a zero-CVE image and must be rescanned before release. |

## CI-only end-to-end track (no target-host deployment)

GitHub Actions run #199 completed **full workflow SUCCESS** on the PostgreSQL-only topology, with native x64 and ARM64 208/208 PostgreSQL/Fastify tests, 25/25 E2E, Isolate adapter, GCC 9.2.0, CodeQL, backup/restore and ARM64 Compose smoke. Its ARM64 Compose step also validated a live PostgreSQL TLS handshake, wrong-hostname/untrusted-CA rejection, loopback binding and a 25-field runner-role matrix, with GSS encryption disabled for SSL verification. This validates CI integration on disposable runners, not a production host.

Latest full-green run #199 artifacts: x64 E2E `16538169094`, ARM64 E2E `16541410159`; app evidence x64 `16540820666`, ARM64 `16539188825`; Isolate x64 `16541530359`, ARM64 `16540153430`; GCC 9.2.0 `16541450595`; ARM64 SBOM `16539808468`, security `16542875129`, backup cgroup `16542325196`. compiler image digest `sha256:c671c01c15fc125adb7d1634986a7e862767687bede532de85c3751fe7668c31`. The evidence reports omit testcase IO. Each architecture passed 25 checks:
- real C17 compile/execute, weighted grading, accepted progress, Wrong Answer and Compile Error;
- host-file/network isolation, CPU/wall timeout, cgroup OOM, output-size and PID caps;
- hidden-test privacy, source snapshot ownership, cross-account denial;
- real Chromium login/catalogue/Run/Submit/progress/reload/resume;
- PostgreSQL persistence across actual app-container restart;
- runner outage returns durable HTTP 202 acceptance and asynchronously persists SYSTEM_FAILED / RUNNER_SUBMISSION_UNCONFIRMED without a fabricated provider verdict.

The app runtime image ran in ephemeral GitHub Actions with a temporary named PostgreSQL data volume, separate PostgreSQL and app services, non-root/read-only app container, loopback-only host port, host-level Isolate adapter bound to the private Docker bridge, Chromium against the live app, and a real app-container restart. The adapter service ran as a non-root account in the `isolate` group; only the root-owned setuid Isolate binary was privileged. The E2E stopped the service and verified durable asynchronous acceptance followed by fail-closed dispatch. All containers, network, volume and service were cleaned up after the job.

Run #199 proves the current PostgreSQL-backed worker path and two-service Compose/TLS integration on disposable x64/ARM64 runners. It still does not certify a production worker, the host privilege boundary under independent review, a dedicated target host, production authentication/transport, or deployment operations. No local Docker build/pull, target-host Docker deployment, persistent-volume mutation, tunnel or DNS change has been made.

## First private deployment estimate

Revised planning estimate after CI #199 for a real private one-learner pilot: **5–8 working days** if a dedicated Isolate 2.7 host-level worker is already available and independent privilege-boundary/content reviews complete promptly; **2–3 weeks** if a worker VM must be provisioned or review, network isolation, backup/DR and privacy approvals take extra iterations. A synthetic-only technical demo can be deployed sooner, but it is not a ready-to-use graded pilot. This is not a commitment or readiness claim.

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

1. Native x64/ARM64 PostgreSQL-only app + adapter CI and split-host Compose/TLS/runner-role validation are complete through #199. Next: provision a dedicated worker host and conduct a controlled target-host rehearsal only after independent security review; no production worker is authorized yet.
2. Complete execution operations: migration 011 implements lease-fenced background result polling, bounded retry backoff and ten-minute job expiry; 208 PostgreSQL/Fastify checks cover no-client-poll completion, transient 503 retry, two-instance poll leases, runtime diagnostics and runner-role privileges. Terminal-job retention cleanup, cancellation, metrics/alerts, production load and shutdown/failover tests remain open.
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


## 2026-12-31 — Docker recovery, runtime smoke and independent security review

### Current GitHub / CI state

- The exact reviewed source commit was `e1b59042d7e4c8ce340f3570d3e832f3f2c79138`.
- GitHub Actions [run #203](https://github.com/khanhkit/CodeLearn/actions/runs/49865933771) completed SUCCESS with all 10 jobs reporting success, including native x64/ARM64 app verification, browser E2E, Isolate prototype, CodeQL, backup and image checks.
- Both Isolate prototype matrix jobs passed in this run. However, the workflow still declares `continue-on-error: true` for that job, so future Isolate failures can be masked by overall workflow success. It is not yet a mandatory release gate.
- The independent source-review report is [docs/security/2026-12-31-kitcritic-independent-review.md](security/2026-12-31-kitcritic-independent-review.md).

### Docker MCP and local runtime smoke

Docker MCP became reachable again through MCPHub Smart Routing. A fresh checkout of the remote branch was created at `/home/coder/MCP/CodeLearn`, outside KitControl. This is a clean clone of the remote branch; it does **not** contain or recover the older uncommitted local WIP from the excluded KitControl checkout.

A local image was built from `implementation/poc/Dockerfile`:

- Tag: `codelearn:poc-0.7.0-20261231`
- Image ID: `sha256:5c3975170c5527d225c56af7eac629b7f34415b131d17b1585e6619a40bf7431`
- Image size: 432,986,352 bytes.
- The Dockerfile build executes PostgreSQL-only validation, unit tests, production build and dev-dependency pruning.

A synthetic runtime smoke was performed on an internal Docker bridge with no published ports:

- PostgreSQL 18.7 started with the repository's `db/bootstrap-roles.sh` and temporary credentials.
- The app connected using the non-root `clab_app` role and reached Docker healthcheck **healthy**.
- `JUDGE0_EXECUTION_ENABLED=false`; no execution worker was configured.
- A separate initial smoke using a temporary superuser database also reached healthy; it was not used as production evidence.
- The app restart/healthcheck smoke passed on the temporary test database.
- Test containers, networks and database volumes are temporary and must not be treated as production state.

This proves a local image build and application startup against temporary PostgreSQL. It does **not** prove target-host readiness, production role effective privileges, worker security, host firewall policy, off-host backup/restore or real learner execution.

### Independent Isolate security review — FAIL

KitCritic reviewed exact commit `e1b59042d7e4c8ce340f3570d3e832f3f2c79138` in read-only mode and retrieved the exact source successfully.

The disposition is **FAIL — REJECT FOR PRODUCTION EXECUTION**. Confirmed known findings include direct setuid CLI reachability (P1), seccomp denylist (P1), unrestricted box initialization (P2), incomplete systemd hardening (P2), CI token/bridge not being production identity (P2), and no hard PostgreSQL storage quota (P2). Additional findings cover aggregate cgroup resource limits, host egress, plaintext adapter transport, stale active job records, UID/GID range validation, non-blocking security CI and incomplete build provenance. A process-local box allocator also needs cross-instance validation.

The report explicitly distinguishes source-level findings from target-host validation. No production host, production firewall or production database was inspected; no kernel exploit or VM-escape test was performed. See the linked report for exact file:line evidence and remediation requirements.

### Release decision and next work

**Production deployment remains BLOCKED.** Keep `JUDGE0_EXECUTION_ENABLED=false`. Do not deploy the Isolate worker, enable real learner execution, publish exercises, expose Cloudflare tunnel/DNS, or merge PR #1 until the required security and product gates are closed.

Mandatory next work:

1. Replace unrestricted setuid CLI access with an independently reviewed fixed-operation broker, or move execution into dedicated disposable VMs/microVMs.
2. Add and validate deny-by-default host ingress/egress that remains effective with direct `--share-net`.
3. Enforce aggregate CPU/RAM/PID/swap limits on the complete Isolate cgroup hierarchy.
4. Harden the adapter systemd service and use authenticated confidential transport (mTLS or protected Unix socket).
5. Reserve and validate the entire UID/GID range; enforce cross-process box allocation or a single-adapter invariant.
6. Reconcile stale active PostgreSQL jobs periodically and establish hard storage/capacity monitoring.
7. Make the Isolate x64/ARM64 CI matrix a blocking release gate and record reproducible binary/toolchain provenance.
8. Complete independent target-host security testing, off-host backup/key custody/restore, content rights/review and privacy/safeguarding approvals.

### WIP / commit boundary

The fresh checkout outside KitControl is a clean clone of the remote branch. The older uncommitted WIP was not accessed or committed because its only known checkout is inside the excluded KitControl workspace. The 2026-12-31 commits record review/readiness documentation only; they do not claim that all historical local WIP has been committed.


## 2026-12-31 — remediation follow-up and CI #229

The current branch head is `a1f91abc1c8abb9c79c3d477f8fa794a717bcb76`. GitHub Actions [run #229](https://github.com/khanhkit/CodeLearn/actions/runs/52821143160) completed **SUCCESS, 10/10 jobs**.

### Security remediations verified in CI

- The Isolate x64/ARM64 jobs are now blocking workflow jobs; `continue-on-error` was removed.
- The complete configured Isolate UID/GID range is checked for collisions.
- Isolate source commit, compiler, linker, make/tool versions and installed binary SHA-256 values are recorded as build provenance.
- Adapter state tests pass **27/27 on x64 and 27/27 on ARM64**. Stale active records expire fail-closed as `RUNNER_JOB_LEASE_EXPIRED`; terminal retention uses `updated_at`; the retained-row cap counts all records; late completion cannot overwrite the expired state.
- Aggregate cgroup-v2 limits were read back on both native architectures: `memory.max=3221225472`, `memory.swap.max=0`, `pids.max=512`, `cpu.max=200000 100000`.
- A dedicated nftables output chain drops packets owned by the complete sandbox UID range.
- The Isolate smoke suite passed **20 checks on each architecture**, including a live `--share-net` test. The host loopback server was reachable from the host, but the sandbox connection was dropped and the nftables packet counter incremented. Adapter HTTP contract passed 3/3.

The host-runner script requires nftables to be preinstalled and refuses to install packages or change firewall state if it is absent. CI evidence does not certify the production host; target-host firewall installation, persistence and inbound policy remain unverified.

### Current disposition

The earlier KitCritic report reviewed commit `e1b59042d7e4c8ce340f3570d3e832f3f2c79138` and returned **FAIL — REJECT FOR PRODUCTION EXECUTION**. The later changes above have not yet received an independent re-review. The current head must be reviewed before any of these findings can be marked closed.

**Still NOT READY for deployment or real learner use.** Direct setuid CLI reachability, seccomp denylist, box initialization/allocator authority, production app-to-adapter identity/transport, systemd hardening, inbound host firewall policy, hard PostgreSQL storage quota/monitoring, off-host DR, content rights/review and privacy/safeguarding remain open.

Keep `JUDGE0_EXECUTION_ENABLED=false`. No production worker, public tunnel/DNS, registry push, exercise publication or PR merge is authorized by the green CI run.

Detailed handoff and the exact independent re-review scope: [2026-12-31 CodeLearn autopilot continuation handoff](../implementation/poc/docs/handoffs/2026-12-31-codelearn-autopilot-continuation.md).


## 2026-12-31 — CI #245 ingress and egress hardening

Latest code-bearing commit validated: `338d7c300572b722721173d1d32bf516373b7fbd`.

[GitHub Actions run #245](https://github.com/khanhkit/CodeLearn/actions/runs/52823870767) completed **SUCCESS, 10/10 jobs**.

- Native x64 and ARM64 Isolate smoke suites: **20/20 checks each**.
- Adapter HTTP contract: **3/3 on each architecture**.
- Adapter state suite: **27/27 on each architecture**, including stale-job expiry and late-result fencing.
- Aggregate cgroup-v2 slice limits verified on both architectures: `memory.max=3221225472`, `memory.swap.max=0`, `pids.max=512`, `cpu.max=200000 100000`.
- Persistent nftables network filter now has:
  - Output: drop packets from sandbox UID range `60000–60999`.
  - Input: drop packets associated with sockets under `isolate.slice`, using `socket cgroupv2 level 1 "isolate.slice"`.
- The systemd filter unit requires and starts after `isolate.slice`, and is tied to the slice and nftables service so it reapplies when either is restarted. The slice must exist when the cgroup rule is loaded.
- On x64 and ARM64, direct Isolate `--share-net` tests verified both directions: sandbox egress to a live host loopback server was dropped; a host connection to a sandbox listener was also dropped. Both packet counters incremented and the test programs recorded the blocked result.
- The complete workflow also passed x64/ARM64 app and browser verification, official GCC 9.2.0 compatibility, CodeQL, encrypted backup/restore under the 3 GiB cgroup, and native ARM64 image/SBOM/Trivy/Compose checks.

The nftables changes are CI-host evidence only. The target host has not been configured or validated. The host-runner setup requires nftables to be preinstalled and refuses to install packages or change firewall state when it is absent.

### Remaining production blockers

Still **NOT READY** for first deployment or real learner use:

- Direct setuid Isolate CLI reachability from the adapter account remains unresolved; a fixed-operation broker or stronger disposable VM/microVM boundary is still required.
- Upstream Isolate seccomp remains a denylist, not a minimal syscall allowlist.
- Box initialization/allocation authority and cross-instance ownership are not yet enforced by a broker-owned allocator.
- Production app-to-adapter identity/transport, systemd hardening and actual target-host firewall/cloud policy remain unverified.
- The PostgreSQL runner tables still lack a hard storage/tablespace quota and complete operational monitoring/alerting.
- Independent re-review of the current code-bearing commit, rights/content review, off-host DR/key custody, privacy/safeguarding and Access controls remain outstanding.

Keep `JUDGE0_EXECUTION_ENABLED=false`. No production worker, tunnel/DNS, registry push, exercise publication or PR merge is authorized by CI #245.

Detailed evidence and the independent re-review scope: [2026-12-31 CodeLearn autopilot continuation handoff](../implementation/poc/docs/handoffs/2026-12-31-codelearn-autopilot-continuation.md).
