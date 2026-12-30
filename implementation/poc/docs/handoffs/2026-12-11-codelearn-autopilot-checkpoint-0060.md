# CodeLearn autopilot checkpoint 0060 — CI #197 green; bootstrap credential argv guard

Date: 2026-12-11 ICT

## Verified CI #197

- Commit `bd0fc3383b832ec876fa7fcd6d0814e4193cc480`.
- [Run #197](https://github.com/khanhkit/CodeLearn/actions/runs/48817139458): **10/10 jobs SUCCESS**.
- PostgreSQL/Fastify: **207/207 x64 and 207/207 ARM64**.
- Browser E2E 25/25 each architecture; Isolate 18/18 + adapter HTTP 8/8 each; GCC 9.2.0; CodeQL; ARM64 native image/SBOM/Trivy/Compose smoke; encrypted backup/restore all PASS.
- Live split-host PostgreSQL TLS smoke passed with `verify-full`, wrong-hostname/untrusted-CA rejection, loopback-only host binding, 10-case TLS/GSS preflight and 25-field runner role matrix.
- ARM64 backup/restore cgroup: 3 GiB limit, no swap, sampled workload peak 1,983,545,344 B, cgroup peak 1,986,236,416 B; `oom=0`, `oom_kill=0`, `oom_group_kill=0`.
- Artifacts: E2E x64 `16540247880`, ARM64 `16538424759`; app x64 `16539001944`, ARM64 `16539971272`; Isolate x64 `16538043151`, ARM64 `16540417094`; GCC `16538779386`; backup cgroup `16538198358`; SBOM `16539556547`; security `16539164400`.

## Additional local-only WIP

- `bootstrap-roles.sh` now uses psql `\getenv` to read app/runner passwords from environment variables inside psql. Secret values are no longer passed as `--set ...=secret` process arguments.
- Added a PostgreSQL integration-suite guard that checks the bootstrap source uses `\getenv` and contains no app/runner password `--set` arguments.
- Local `npm run test:postgres`: **208/208 PASS** on PostgreSQL 18.6 ARM64.
- CI #197 validates the previous 207/207 code, including the role revocations, but predates the psql `\getenv` adjustment and its new source guard. CI #198 is needed for that final bootstrap change.

## Deployment status

Still **NOT READY**. No target-host deployment, Docker operation on KitMCP, worker enablement, tunnel or DNS. Independent Isolate security review, dedicated execution host/firewall/TLS, retention/cancellation/monitoring/load/failover, off-host backup/key custody, rights/content approval, privacy/safeguarding/identity and Access/origin controls remain open.
