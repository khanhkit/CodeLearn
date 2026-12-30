# CodeLearn autopilot checkpoint 0061 — CI #198, psql bootstrap validated; APT runner fix

Date: 2026-12-11 ICT

## CI #198 results

- Commit `a6419d5a33104a454b967b41bac44dd35c22b3ce`.
- [Run #198](https://github.com/khanhkit/CodeLearn/actions/runs/48818484282) overall conclusion: **FAILURE**, isolated to x64 container/browser E2E setup.
- PostgreSQL/Fastify: **208/208 x64 and 208/208 ARM64**.
- Both native app verification jobs, ARM64 live container/browser E2E, both Isolate prototype jobs, GCC 9.2.0 and CodeQL passed.
- ARM64 native Docker image build, SBOM/Trivy and Compose smoke passed. This fresh Compose start validated `bootstrap-roles.sh` using psql `\getenv`, shared PostgreSQL persistence, 10-case TLS/GSS preflight, live TLS hostname/CA rejection, loopback binding and the 25-field runner-role matrix.
- Backup/restore under 3 GiB no-swap ARM64 cgroup: sampled peak `1,983,852,544` B, cgroup peak `1,986,019,328` B, swap 0; `oom=0`, `oom_kill=0`, `oom_group_kill=0`.
- The only failed job was `Container + browser E2E (native x64)`, before its tests: `apt-get update` received HTTP 403 from the optional `packages.microsoft.com` APT feed and then failed signature validation. This is a hosted-runner package-source failure, not a CodeLearn test failure.
- Artifacts: ARM64 E2E `16540134282`; app x64 `16539262697`, ARM64 `16540701083`; Isolate x64 `16538354293`, ARM64 `16539812107`; GCC `16539833058`; backup cgroup `16540092956`; SBOM `16538848011`; security `16539498370`.

## Follow-up WIP for CI #199

- `implementation/poc/tools/ci/isolate-host-runner.sh` now disables only APT source files referencing `packages.microsoft.com` on the disposable GitHub runner before `apt-get update`.
- The Isolate build needs only Ubuntu packages (`build-essential`, `pkg-config`, libcap, libseccomp, libsystemd, curl and Python venv); the Microsoft feed is not needed.
- This is scoped to the ephemeral CI host, not the deployment host or user system.
- `bash -n` and `git diff --check` pass locally. CI #199 must prove the x64 browser lane proceeds and all workflow jobs return green.

## Deployment readiness

Still **NOT READY**. Production execution remains disabled. No target-host Docker deployment, production worker, tunnel or DNS has been made. Independent Isolate security review, dedicated execution host/firewall/TLS, retention/cancellation/monitoring/load/failover, off-host backup/key custody, content rights/reviewer approval, privacy/safeguarding/identity and Access/origin controls remain open.
