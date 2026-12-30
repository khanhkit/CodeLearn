# CodeLearn autopilot checkpoint — 2026-12-31

## Scope and safety boundary

- Project: `khanhkit/CodeLearn`
- Branch: `poc/initial-implementation`
- This checkpoint uses the standalone checkout at `/home/coder/MCP/CodeLearn` and Docker through MCPHub Smart Routing.
- No KitControl tools or KitControl checkout were used.
- No production deployment, public endpoint, registry push, exercise publication, PR merge, or real learner execution was performed.
- Keep `JUDGE0_EXECUTION_ENABLED=false`.

## GitHub state

- PR #1 remains **OPEN / DRAFT**, base `main`.
- PR head immediately before this checkpoint commit: `905f13c975ca36da165a2985564f294beac8992e`.
- This checkpoint's commit: `48b5430c8f4e4b569007048cb2e940fd50f8169c`.
- That head commit changes readiness documentation only. Latest code-bearing commit recorded by the readiness gate is `338d7c300572b722721173d1d32bf516373b7fbd`.
- GitHub Actions run #247: https://github.com/khanhkit/CodeLearn/actions/runs/52824679486
- Run #247 completed **SUCCESS, 10/10 jobs**. Both native x64 and ARM64 container/browser E2E jobs passed; x64/ARM64 app verification, GCC 9.2.0, Isolate prototype matrix, CodeQL, backup/restore and ARM64 Docker image/Compose checks all passed.

## Docker build on the standalone checkout

Docker MCP was reachable through MCPHub Smart Routing.

A new build invocation used context `/home/coder/MCP/CodeLearn/implementation/poc` and Dockerfile `Dockerfile`.

- Tag: `codelearn:poc-0.7.0-20261231-r2`
- Image ID: `sha256:5c3975170c5527d225c56af7eac629b7f34415b131d17b1585e6619a40bf7431`
- Size: 432,986,352 bytes.
- PostgreSQL-only runtime check: PASS.
- Unit tests in the Docker build: **34/34 PASS**.
- TypeScript checks and production Vite/API build: PASS.
- The final image was tagged locally only; it was not pushed to a registry.

The build emitted npm install-script policy warnings for esbuild and embedded-postgres packages. The production build and test command still completed successfully; this warning is recorded rather than hidden.

## Local runtime smoke attempt

A separate synthetic smoke was attempted with a new internal-only Docker network and temporary PostgreSQL volume. The Docker tool safety gate blocked the container-start action before either CodeLearn service was started. The temporary network and volume were removed; follow-up inventory showed no remaining resources named for this smoke.

Therefore, **no new local app/PostgreSQL runtime smoke is claimed** in this checkpoint. The latest actual full container/browser runtime evidence remains GitHub Actions run #247 on disposable CI infrastructure.

## Security and deployment disposition

The latest independent KitCritic report in the repository reviewed older commit `e1b59042d7e4c8ce340f3570d3e832f3f2c79138` and returned **FAIL — REJECT FOR PRODUCTION EXECUTION**.

CI #229/#245 added meaningful remediations, including blocking Isolate matrix jobs, complete UID/GID range checks, build provenance, stale-job lease expiry, aggregate cgroup-v2 limits and persistent nftables ingress/egress filtering with direct `--share-net` tests. These are CI-host results, not target-host security certification.

The current code-bearing commit `338d7c300572b722721173d1d32bf516373b7fbd` has not yet received the requested independent re-review. The readiness gate still lists these unresolved deployment blockers:

1. Adapter account can directly invoke the privileged setuid Isolate CLI outside the adapter's fixed policy.
2. Upstream Isolate seccomp remains a denylist rather than a minimal syscall allowlist.
3. Box initialization/allocation authority is not restricted to a broker-owned allocator.
4. Production app-to-adapter identity and confidential transport are not established.
5. Production systemd hardening and actual target-host ingress/firewall policy are unverified.
6. PostgreSQL runner storage lacks a hard quota and complete operational monitoring/alerting.
7. Off-host backup/key custody/restore, content rights and independent exercise review, privacy/safeguarding, and Access/origin controls remain open.

**Deployment remains BLOCKED.** Do not deploy the Isolate worker or enable learner Run/Submit until the independent review and all private-beta gates pass.

## Next autopilot work

1. Obtain an independent read-only KitCritic re-review of exact code-bearing commit `338d7c300572b722721173d1d32bf516373b7fbd`, checking the CI #245 remediations and all residual findings.
2. Implement the privileged-operation boundary (or adopt a stronger disposable VM/microVM execution architecture) before production worker deployment.
3. Re-run CI against every code change and repeat target-host validation only after independent security approval.
4. Complete storage quotas/monitoring, off-host restore and rollback, rights/content review, privacy/safeguarding and Access controls.
5. Only then prepare a private, loopback-only deployment with synthetic accounts and execution disabled until the worker is separately approved.
