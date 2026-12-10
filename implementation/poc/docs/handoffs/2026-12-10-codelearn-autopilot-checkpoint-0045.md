# CodeLearn autopilot checkpoint 0045 — run #177 durable restart recovery

Date: 2026-12-10 (ICT)

## Verified repository and CI state

- Repository: `khanhkit/CodeLearn`, branch `poc/initial-implementation`.
- Verified code head: `309ac1a9ec01fbd366700b2273bb73e54ef52c32`.
- PR #1 remains Draft/Open; `main` unchanged; no deployment.
- GitHub Actions [run #177](https://github.com/khanhkit/CodeLearn/actions/runs/48553148596) completed **SUCCESS**.
- Native x64 + ARM64 app/browser E2E: 25/25 each. Artifacts `16408354122` / `16409396108`.
- Native x64 + ARM64 Isolate hardening: 18/18 each; adapter HTTP contract 8/8 each. Artifacts `16409340616` / `16409465907`.
- Twelve adapter lifecycle/persistence unit tests passed on each architecture.
- Systemd adapter process was stopped and relaunched on both architectures; the original completed C17 token/result remained fetchable from SQLite.
- Official GCC 9.2.0 artifact `16409047336`; ARM64 backup/restore `16408641944`; ARM64 SBOM `16410400135`.
- Full workflow also passed x64/ARM64 app suites, strict GCC C17 compatibility, CodeQL, encrypted backup/restore, native ARM64 Docker build/scan/smoke.

## New local follow-up — pending run #178

- Added startup reconciliation of numeric Isolate box directories under the dedicated box root.
- On startup, stale numeric IDs within the configured range are cleaned with `isolate --cleanup --cg` before the HTTP server accepts requests.
- Adapter startup fails closed on out-of-range IDs, symlink/non-directory entries, unexpected non-numeric entries, cleanup errors, or a box directory remaining after cleanup.
- `cleanup_box` now verifies the box directory is gone before releasing its ID.
- Local verification: 18/18 Python stdlib unit tests PASS; Python compile, shell syntax and `git diff --check` PASS.
- Native x64/ARM64 CI verification pending run #178.

## Remaining production blockers

1. Independent privilege-boundary review of setuid Isolate, cgroup delegation, mount/quota, seccomp/device policy, UID/GID lifecycle, systemd hardening and Docker bridge boundary.
2. Production-grade durable queue, worker leases/heartbeats, dispatch outbox, ambiguous submission/recovery policy and monitoring. SQLite adapter journal is durable result recovery only; it is not a distributed queue.
3. Production authenticated transport, host firewall/egress restrictions, monitoring, audit logs, patch/incident operations and off-host disaster recovery.
4. Dedicated target worker validation under intended kernel/cgroup-v2/systemd/storage/network policy. No deployment to the user's Docker host, tunnel, DNS or registry.
5. Source rights/attribution and independent content/reference/test/reviewer approval for both task candidates; they remain unpublished.
6. Privacy/safeguarding, guardian consent, data retention/deletion/export, email verification, recovery/MFA/admin audit and off-host backup remain open.
7. Hidden testcase IO/reference solutions remain visible to public GitHub readers under the accepted data-as-code decision.
8. Latest known KitControl ext4 snapshot was below the user's 10% SafeDiskCleanup threshold; no local Docker build/pull/volume creation until a fresh safe audit clears it.

## Next action

Push the stale-box reconciliation follow-up and run full native x64/ARM64 GitHub Actions. If it passes, review Isolate's privilege boundary independently and design the production Postgres outbox/lease worker before any deployment. Keep production `JUDGE0_EXECUTION_ENABLED=false`.
