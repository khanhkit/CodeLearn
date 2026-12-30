# CodeLearn autopilot checkpoint 0043 — Run #175 full workflow green

Date: 2026-12-10 (ICT)

## Verified repository and CI state

- Repository: `khanhkit/CodeLearn`, branch `poc/initial-implementation`.
- Code head: `78943458008c1af7c07ee97dfdc8e80b5a809ce3`.
- PR #1 remains Draft/Open; `main` unchanged; no merge or deployment.
- GitHub Actions [run #175](https://github.com/khanhkit/CodeLearn/actions/runs/48491758871) completed **SUCCESS**.
- Native x64 + ARM64 app/browser E2E: **25/25 PASS** each. Artifacts `16375451445` / `16375665396`.
- Native x64 + ARM64 Isolate 2.7 hardening: **18/18 PASS** each. Adapter HTTP contract: **8/8 PASS** each. Artifacts `16374882337` / `16375700741`.
- Five Python stdlib adapter lifecycle unit tests PASS: cleanup ID quarantine/release, completed-job retention, capacity-slot release, and per-item exception isolation.
- Official GCC 9.2.0 compatibility artifact `16375601103`; ARM64 backup/restore `16375625576`; ARM64 SBOM `16375317114`.
- Full workflow also passed native app suites, CodeQL, strict GCC C17 verification, encrypted backup/restore and ARM64 Docker build/scan/smoke.

## Verified execution architecture

- Isolate 2.7 runs directly on ephemeral GitHub host; no Room runner container remains in the active workflow.
- Dedicated `codelearn-isolate` system account: no home, nologin shell, no sudoers privileges, no Docker group; primary `isolate` GID only.
- Adapter executable, working directory, minimal device directory and private metadata live under `/var/lib/codelearn-isolate`, not `/home/runner`.
- Adapter environment is rebuilt with `env -i`; no GitHub job credentials are inherited.
- Only the root-owned setuid Isolate executable is privileged. Service is bounded by CPU, memory and task limits; standalone cleanup stops the full systemd cgroup.
- Adapter binds only to the private Docker bridge, requires token authentication; app container remains non-root, read-only, capability-free, with no host mounts or Docker socket.
- Run #175 verifies fail-closed behavior after host adapter shutdown, C17 Run/Submit, weighted grading, timeout, OOM, output/PID/file limits, filesystem/network isolation, Chromium learner flow, PostgreSQL persistence and app restart.

## Current production blockers

1. Independent privilege-boundary review of setuid Isolate, cgroup delegation, mount/quota, seccomp/device policy, UID/GID lifecycle, systemd hardening and Docker bridge boundary.
2. Durable worker queue/job state and restart-safe recovery. CI adapter still keeps tokens/results in memory; a service restart loses them. Production must use persistent job records/leases and explicit ambiguous-submission/crash semantics.
3. Production-grade authenticated transport, secret rotation, host firewall/egress restrictions, monitoring, audit logs, patch/incident operations and off-host disaster recovery.
4. Dedicated target worker validation under intended kernel/cgroup-v2/systemd/storage/network policy. No deployment to the user's Docker host, tunnel, DNS or registry.
5. Source rights/attribution and independent content/reference/test/reviewer approval for both task candidates; they remain unpublished.
6. Privacy/safeguarding, guardian consent, data retention/deletion/export, email verification, recovery/MFA/admin audit and off-host backup remain open.
7. Hidden testcase IO/reference solutions are in the public repo by the accepted data-as-code decision. Learner API redacts them, but GitHub readers can inspect them.
8. Last verified KitControl ext4 snapshot (2026-12-02) was below the 10% SafeDiskCleanup threshold; no fresh disk audit was done in this run. No local Docker build/pull/volume creation until a fresh safe audit clears it.

## Immediate next work

- Rotate all workflow admin passwords and host-adapter tokens per run, register them with GitHub `add-mask`, and remove fixed test credentials from `test-live-e2e.ts` defaults. Run #175 logs exposed fixed CI-only values; they were not production credentials, but must not remain static.
- Then perform the independent Isolate security review and design the durable worker boundary. Keep `JUDGE0_EXECUTION_ENABLED=false` outside CI; do not deploy until all private-beta gates pass.
