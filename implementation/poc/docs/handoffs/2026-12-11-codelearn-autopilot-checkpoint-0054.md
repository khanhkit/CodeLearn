# CodeLearn autopilot checkpoint 0054 — CI #189 green; live PostgreSQL TLS test

Date: 2026-12-11 ICT

## Repository and CI

- Repo: `khanhkit/CodeLearn`; branch `poc/initial-implementation`.
- Current base commit: `e5096d97252ccd81ceb6a43bed65d7cd77b68c42`.
- PR #1 remains Draft/Open and unmerged.
- [CI run #189](https://github.com/khanhkit/CodeLearn/actions/runs/48731171844): **FULL SUCCESS, 10/10 jobs**.
  - PostgreSQL/Fastify: 202/202 on native x64 and 202/202 on native ARM64.
  - Live Docker/browser E2E: 25/25 on each architecture.
  - Isolate 2.7 sandbox: 18/18 and Judge0 HTTP adapter contract: 8/8 on both architectures.
  - Official Judge0 GCC 9.2.0: both candidate references 12/12 each.
  - CodeQL, native ARM64 image build/SBOM/Trivy/Compose smoke, encrypted backup/restore all PASS.
- Run #189 artifacts: x64 E2E `16493704165`, ARM64 E2E `16494533718`; x64 app evidence `16495335681`, ARM64 app evidence `16494588423`; Isolate x64 `16493763971`, ARM64 `16493899426`; GCC `16493474494`; ARM64 backup cgroup `16493993937`; SBOM `16493264935`; security `16493704442`.
- ARM64 backup/restore under 3 GiB no-swap cgroup: sampled peak `1,991,811,072` B, cgroup peak `1,993,445,376` B, memory max `3,221,225,472` B, swap max 0, `oom=0`, `oom_kill=0`, `oom_group_kill=0`.
- Trivy: 46 HIGH package records / 11 unique CVEs, all reported without fixed versions; policy passes only because no fixed HIGH/CRITICAL items are available. This is not a zero-CVE image.
- The #188 ARM64 Compose smoke failure was a stale assertion expecting ten migrations. Both assertions now expect eleven and run #189 validates the fix.

## CI #191 result and TLS smoke correction

- Run #191 reached the new live PostgreSQL TLS test after the base app/DB smoke had passed, but the ARM64 Compose job failed inside the first TLS-test implementation. Nine other jobs passed. The old test used a separate host-network PostgreSQL client container and had insufficient failure diagnostics.
- Reworked the live test to call `psql` inside the running PostgreSQL container, eliminating the extra client image and host-network path. It now emits phase markers, explicitly diagnoses the TLS PostgreSQL readiness/role/port assertions, and prints PostgreSQL logs on failure.
- The fixture key is root-owned and PostgreSQL-group-readable (`0640`), an accepted PostgreSQL private-key permission mode; the certificate remains readable to clients.

## Additional split-host TLS integration test prepared

- Added `tools/ci/test-split-host-postgres-tls.sh` and wired it into the native ARM64 Compose smoke step for the next CI run.
- It creates ephemeral self-signed server and untrusted certificates, uses a root-owned/PostgreSQL-group-readable private key, enables the split-host Compose override, checks app/DB health and loopback-only host binding, proves PostgreSQL `sslmode=verify-full`, rejects a wrong hostname and untrusted CA, and verifies `codelearn_runner` can SELECT `runner_submissions` but cannot SELECT learner `users`.
- No TLS key or certificate is committed; temporary files are removed after the test.
- `actionlint`, shell syntax and `git diff --check` pass locally. The revised Docker/PostgreSQL TLS integration is validated by [CI run #192](https://github.com/khanhkit/CodeLearn/actions/runs/48777446761), which passed the live PostgreSQL TLS/CA/hostname/runner-role smoke test because Docker is unavailable in the KitMCP workspace.
- This loopback CI simulation still does not validate an actual WireGuard peer, firewall, target VM or production network.

## Current local evidence

- PostgreSQL/Fastify 202/202; unit 34/34; production build PASS; content validation PASS (2 importable drafts, 24 testcases, weighted rubrics and source/archive hashes); PostgreSQL-only guard PASS; runner TLS preflight 8/8 in CI #192; 10/10 after adding the GSS-encryption guard locally; actionlint PASS.
- All eleven migrations are included in startup and encrypted backup/restore validation.

## Remaining blockers

- Independent Isolate setuid/seccomp/mount/cgroup/network review has not occurred; review request and evidence packet are in `docs/security/2026-12-11-isolate-independent-review-request.md`.
- No dedicated production execution VM or WireGuard peers; no target-host firewall, TLS, DB role, restore or recovery drill.
- Terminal-job retention/deletion policy, cancellation, metrics/alerts and production load/shutdown/failover tests remain open.
- PostgreSQL has no hard tablespace quota; storage monitoring and disk-full rehearsal remain open.
- Rights/attribution/reviewer approval, identity/MFA/recovery, privacy/safeguarding/age consent, off-host backup/key custody, incident response and private Access/origin controls remain open.
- KitMCP host has no Docker CLI and ext4 free space is below 10%; no local Docker operation or deployment.
- Production `JUDGE0_EXECUTION_ENABLED=false`; no worker deployment, merge, registry push, tunnel, DNS or production credential.

## Readiness

**NOT READY for first deployment or real learner use.** CI is green through PostgreSQL-only dispatch/poll, native x64/ARM64 E2E, and the split-host Compose design. CI #192 now validates the live PostgreSQL TLS handshake. The stricter GSS-encryption disable guard and its 10-case transport test await CI #193. Production still requires independent Isolate approval and a dedicated target worker with reviewed firewall/identity/backup operations.
