# CodeLearn autopilot checkpoint 0042 — Isolate app integration green

Date: 2026-12-10 (ICT)

## Verified state

- Repository: `khanhkit/CodeLearn`, branch `poc/initial-implementation`.
- Current verified code head: `f824231dbad8acea0a0fd746091767ca2c5fb206`.
- PR #1 remains Draft/Open; `main` unchanged.
- GitHub Actions [run #171](https://github.com/khanhkit/CodeLearn/actions/runs/48487892403) also completed SUCCESS after deleting the unused Room adapter/Dockerfile and removing the legacy container-stop branch from live E2E. This confirms the active workflow is Room-free.
- GitHub Actions [run #170](https://github.com/khanhkit/CodeLearn/actions/runs/48487037442) completed **SUCCESS**.
- Both native x64 and ARM64 live app-container/browser E2E: **25/25 PASS**. Both native Isolate 2.7 jobs: **18/18 sandbox hardening + 8/8 Judge0 HTTP adapter contract PASS**.
- E2E artifacts: x64 `16373460276`, ARM64 `16372034544`.
- Isolate artifacts: x64 `16372382633`, ARM64 `16371454644`.
- Official Judge0 GCC 9.2.0 compatibility artifact `16372934872`; ARM64 backup `16373213318`; ARM64 SBOM `16373360591`.
- Full workflow also passed native app suites, CodeQL, strict GCC C17 verification, encrypted backup/restore and ARM64 Docker build/scan/smoke.

## Verified architecture

- Isolate 2.7 is installed directly on the ephemeral GitHub runner host (not inside Docker).
- The Judge0-compatible adapter runs as a non-root systemd service under the runner UID and primary group `isolate`; service limits include CPU, memory and tasks.
- Only the root-owned setuid Isolate executable is privileged. The adapter rejects root execution, missing/short tokens, wildcard/public bind addresses and incorrect Isolate ownership/mode.
- The adapter binds only to the private Docker bridge gateway; the app container sends `X-Auth-Token`. No adapter port is published publicly.
- The CodeLearn app container remains non-root, read-only, capability-free, no-new-privileges, with no host mounts or Docker socket.
- Live E2E verifies C17 Run/Submit, weighted grading, compile/runtime errors, timeout, cgroup OOM at 128 MiB, output/PID caps, file/network isolation, browser flow, PostgreSQL persistence after app restart, and runner-stop fail-closed behavior.
- The former Room runner adapter/Dockerfile are retired and removed from the active codebase.

## Post-run #171 least-privilege review — pending CI verification

The run #170 service used the GitHub `runner` account. Although it was non-root and had no supplementary groups, that account has passwordless sudo on hosted runners. A compromised adapter process could therefore elevate itself. The current uncommitted follow-up creates a dedicated `codelearn-isolate` system account (no home, nologin shell, no sudoers entry), primary group `isolate`, and no supplementary groups. The systemd unit explicitly clears supplementary groups and sets a restrictive umask. Metadata is private to the service while it runs, then handed back to the runner after shutdown for artifact upload. The adapter now rejects any supplementary groups.

The same review hardens the CI adapter: derive box-ID range from Isolate `num_boxes`; quarantine IDs if cleanup cannot be confirmed; keep per-submission exception handling from stranding other batch items; put metadata-directory creation inside the exception boundary; and bound in-memory completed-token retention to 1,000 jobs / 10 minutes. These changes reduce CI failure and cross-job reuse risk but do not make the adapter durable: service restart still loses in-memory token state. Run #172 must verify the dedicated account and all tests.

## Earlier iteration findings resolved

- #167: runner workspace accidentally became root-owned; fixed by explicitly setting workspace/evidence ownership before device setup.
- #168: standalone adapter smoke ran Python as root; app E2E hit poll rate limiter.
- #169: fixed-window limiter regression added; RLIMIT_AS separated from cgroup memory limit; `setpriv` now drops privileges to runner UID + isolate GID without requiring sudo target-user policy.
- #170 confirms all of the above on both architectures.

## Remaining blockers before real learner use / first deployment

1. Independent security review of setuid Isolate, cgroup delegation, mount/quota, seccomp/device policy, UID/GID lifecycle, host service hardening and Docker bridge boundary.
2. Replace CI adapter's in-memory job/token state with a durable queue and restart-safe job lifecycle; define crash/retry/ambiguous-submission recovery and backpressure.
3. Production-grade authenticated transport (mTLS or equivalent), secret rotation, host firewall/ingress, service account isolation, monitoring, audit logs and incident/patch operations.
4. Dedicated target worker host validation under the intended kernel, cgroup v2, systemd, storage and network policy. No deployment to the user's Docker host has occurred.
5. Source rights/attribution, item language review and independent statement/reference/test/reviewer approval for the two complete tasks. Both remain unpublished.
6. Privacy, safeguarding/guardian consent, data retention/deletion/export, email verification, recovery/MFA/admin audit and off-host backup/restore remain open.
7. Public GitHub repo contains private testcase IO and reference solutions by the accepted data-as-code decision. The learner API redacts them, but repository readers can inspect them; this is not secret from GitHub readers.
8. KitControl ext4 remains below the user-defined 10% SafeDiskCleanup threshold. No local Docker build/pull or volume creation until a fresh safe audit clears it.

## Next work

Do not deploy. Start an independent Isolate security review and design the durable worker boundary (prefer reusing the existing platform PostgreSQL execution-job records and explicit worker leases rather than introducing another queue technology). In parallel, complete source-rights/content review. Keep `JUDGE0_EXECUTION_ENABLED=false` outside CI. PR remains Draft until all private-beta gates pass.
