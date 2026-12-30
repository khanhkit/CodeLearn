# CodeLearn autopilot checkpoint 0046 — run #178 stale-box recovery

Date: 2026-12-10 (ICT)

## Verified baseline

- Repository: `khanhkit/CodeLearn`, branch `poc/initial-implementation`.
- Verified code head: `cc068adadadeed35900ac205e81350816a633725`.
- PR #1 remains Draft/Open; `main` unchanged; no deployment.
- GitHub Actions [run #178](https://github.com/khanhkit/CodeLearn/actions/runs/48554596267) completed **SUCCESS**.
- Native x64 + ARM64 app/browser E2E: 25/25 each. Artifacts `16410331582` / `16409386988`.
- Native x64 + ARM64 Isolate hardening: 18/18 each; adapter HTTP contract 8/8 each. Artifacts `16410985195` / `16408699760`.
- Eighteen adapter lifecycle/persistence/reconciliation unit tests passed on both architectures.
- Startup reconciliation cleaned stale numeric Isolate box directories and failed closed on unexpected entries, symlinks, out-of-range IDs and cleanup failures.
- Run #177 already verified systemd adapter stop/relaunch and retrieval of a completed result token from the persistent SQLite journal.
- Official GCC artifact `16409976760`; ARM64 backup/restore `16408928170`; ARM64 SBOM `16410800297`.

## Current local follow-up — pending run #179

- Source review of Isolate v2.7 showed cleanup removes the box directory before removing its cgroup and truncating the per-box lock record. An interruption can therefore leave a cgroup-only orphan with no box directory.
- Adapter now parses `lock_root`, validates root-owned/non-group-or-world-writable box and lock roots, scans non-empty in-range lock records and calls `isolate --cleanup --cg` for cgroup-only orphans.
- Empty lock files are intentionally ignored, including low-numbered IDs left by the separate Isolate hardening suite; non-empty out-of-range records fail closed.
- Successful cleanup requires the box directory to be absent and the lock record to be truncated.
- Host smoke now creates a sandbox as `codelearn-isolate`, removes its box directory but leaves cgroup + lock record, restarts the adapter, and verifies cgroup removal/lock truncation plus restoration of the earlier completed token.
- Local verification: 25/25 Python stdlib tests PASS; Python compile, shell syntax and `git diff --check` PASS.
- Native x64/ARM64 CI verification pending run #179.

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

Commit the lock-root/cgroup-only orphan recovery change and run full native x64/ARM64 GitHub Actions. If it passes, continue independent privilege-boundary review and design the production Postgres outbox/lease worker before any deployment. Keep production `JUDGE0_EXECUTION_ENABLED=false`.
