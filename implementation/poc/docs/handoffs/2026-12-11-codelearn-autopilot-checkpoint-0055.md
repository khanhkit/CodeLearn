# CodeLearn autopilot checkpoint 0055 — GSS encryption bypass prevention

Date: 2026-12-11 ICT

## Current repository and CI state

- Repository: `khanhkit/CodeLearn`; branch `poc/initial-implementation`.
- Parent base commit: `2fe957df517fad5b9b201df269a7603ffb570552`.
- PR #1 remains Draft/Open and unmerged.
- [CI run #192](https://github.com/khanhkit/CodeLearn/actions/runs/48777446761): FULL SUCCESS, 10/10 jobs.
  - PostgreSQL/Fastify: 202/202 on x64 and 202/202 on ARM64.
  - Docker/browser E2E: 25/25 on each native architecture.
  - Isolate 2.7 sandbox: 18/18 and HTTP contract 8/8 on x64 and ARM64.
  - GCC 9.2.0, CodeQL, ARM64 image/SBOM/Trivy/Compose smoke and encrypted backup/restore all pass.
  - Live PostgreSQL TLS check created ephemeral CA/server certificates, proved the TLS handshake with `verify-full`, rejected wrong-hostname and untrusted-CA connections, checked loopback-only publication, and checked runner-role table privilege separation.
- CI #192 artifacts: x64 E2E `16519862535`, ARM64 E2E `16519907137`; app x64 `16518268231`, ARM64 `16519703224`; Isolate x64 `16518368096`, ARM64 `16519132787`; GCC `16518448246`; backup cgroup `16519342959`; SBOM `16519477847`; security `16519768497`.
- ARM64 3 GiB/no-swap backup/restore: sampled peak `2,066,657,280` B; cgroup peak `2,083,004,416` B; limit `3,221,225,472` B; swap max 0; `oom=0`, `oom_kill=0`, `oom_group_kill=0`.

## Additional libpq GSS-encryption hardening

- PostgreSQL 18 libpq may prefer GSS encryption over SSL where Kerberos/GSS credentials exist, regardless of `sslmode`. The PostgreSQL documentation recommends `gssencmode=disable` when SSL must be used.
- Remote `DATABASE_URL` preflight now requires all three: `PGSSLMODE=verify-full`, a readable `PGSSLROOTCERT`, and `PGGSSENCMODE=disable`. Local loopback URLs retain the existing local transport behavior.
- The launcher includes `PGGSSENCMODE` in the root-only systemd `EnvironmentFile`, and tests reject missing or relaxed GSS mode.
- The live PostgreSQL TLS smoke explicitly sets `gssencmode=disable` on the psql client.
- Local `test-isolate-runner-tls.sh`: **10/10 PASS**; CI #193 also passed all 10 cases. `actionlint`, all three shell syntax checks, `npm run build`, PostgreSQL/Fastify **202/202**, unit **34/34**, content validation and PostgreSQL-only guard all PASS.
- The GSS-specific change was validated by [CI #193](https://github.com/khanhkit/CodeLearn/actions/runs/48779000389): the 10-case policy test and live PostgreSQL TLS smoke passed.

## Readiness blockers remain

- Independent Isolate setuid/seccomp/mount/cgroup/network security review is not complete.
- No dedicated production execution VM or WireGuard peers; no target-host firewall, certificate rollout, TLS, DB role or disaster-recovery drill.
- Terminal-job retention/deletion policy, cancellation, metrics/alerts and production load/shutdown/failover tests remain open.
- PostgreSQL has no hard tablespace quota; storage monitoring and disk-full rehearsal remain open.
- Rights/attribution/reviewer approval, identity/MFA/recovery, privacy/safeguarding/age consent, off-host backup/key custody, incident response and private Access/origin controls remain open.
- KitMCP host has no Docker CLI and ext4 free space remains below the 10% safety threshold; no local Docker operation or deployment.
- Production `JUDGE0_EXECUTION_ENABLED=false`; no worker deployment, merge, registry push, tunnel, DNS or production credential.

## Readiness

**NOT READY for first deployment or real learner use.** CI #193 validates PostgreSQL-backed dispatch/poll, x64/ARM64 app/browser, Isolate, backup, GSS-disabled verified TLS preflight and the live PostgreSQL TLS simulation. Independent security approval and the dedicated production worker remain hard gates.
