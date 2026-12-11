# CodeLearn autopilot checkpoint 0058 — CI #195 full green; readiness docs reconciled

Date: 2026-12-11 ICT

## Source of truth

- Repo: `khanhkit/CodeLearn`
- Branch: `poc/initial-implementation`
- HEAD: `82e253d319b653f0b2720831153e81b85ac0ebfc`
- PR #1: Draft/Open, unmerged; `main` unchanged.
- [GitHub Actions run #195](https://github.com/khanhkit/CodeLearn/actions/runs/48782037656): **10/10 jobs SUCCESS**.

## Verified CI evidence

- PostgreSQL 18.6/Fastify integration: **205/205 x64 and 205/205 ARM64**.
- Native x64/ARM64 app + browser E2E: 25/25 each.
- Native Isolate 2.7 sandbox: 18/18 and HTTP contract: 8/8 each architecture.
- Official Judge0 GCC 9.2.0: both draft C17 reference solutions and 24 testcase IO pairs pass.
- CodeQL PASS.
- Native ARM64 image build, SBOM, Trivy and two-service Compose smoke PASS.
- Live PostgreSQL TLS test verifies trusted CA/hostname, rejects wrong hostname and untrusted CA, checks loopback-only bind and the 22-field `codelearn_runner` role matrix.
- 10-case runner TLS/GSS preflight PASS; remote libpq requires `PGSSLMODE=verify-full`, `PGGSSENCMODE=disable`, and readable `PGSSLROOTCERT`.
- Encrypted PostgreSQL backup/restore under ARM64 3 GiB no-swap cgroup PASS; measured peak below limit; no cgroup OOM events.

## Local verification on KitMCP ARM64

- `npm run build`: PASS.
- `npm test`: **34/34 PASS**.
- `npm run test:postgres`: **205/205 PASS**, PostgreSQL 18.6 ARM64.
- `npm run content:validate`: PASS; two importable drafts, 24 testcase IO pairs, source/archive hashes and weighted rubrics validate; drafts remain unpublished.
- `npm run check:postgres-only`: PASS; PostgreSQL is the sole runtime database, embedded PostgreSQL test-only.
- `actionlint`, relevant shell syntax and `git diff --check`: PASS.
- No target Docker build, local Docker operation, deployment, tunnel, DNS, production credential or execution opt-in.

## Documentation reconciled in current uncommitted WIP

- Root README and private-beta readiness gate now identify CI #195 as current evidence and update the artifact IDs, 205-check count and latest backup memory measurement.
- Deployment runbook and independent Isolate review request now point to #195.
- Remaining readiness gates are explicitly unchanged by CI success.

## Hard blockers before first deployment

1. Independent reviewer has not signed off the Isolate setuid binary, seccomp, mount/chroot, cgroup-v2 and network boundary. The review request is prepared; no reviewer evidence is present.
2. No dedicated production execution host, systemd service, host firewall/WireGuard peer, target-host PostgreSQL TLS certificate/CA rollout or target-host smoke evidence.
3. Production execution remains disabled (`JUDGE0_EXECUTION_ENABLED=false`).
4. No accepted retention/deletion policy for terminal execution jobs, cancellation workflow, production metrics/alerts, load, shutdown or failover rehearsal.
5. No off-host backup target/key custody/restore drill or incident rollback rehearsal.
6. Content rights/provenance and independent review are pending; two tasks remain drafts and hidden testcase IO/reference solutions are public in Git by accepted data-as-code tradeoff.
7. No approved privacy/safeguarding/age/consent policy, email verification, MFA or account recovery; no real learner/minor data.
8. Private Access/origin bypass policy not deployed or tested.
9. Trivy still reports 46 HIGH package records across 11 CVEs without fixed versions; not a zero-CVE image.

## Readiness and next step

**NOT READY for first deployment or real learner use.** CI #195 proves the code path on disposable x64/ARM64 runners only. Do not enable execution, deploy Docker on a target host, create a tunnel/DNS route, or publish draft tasks until the relevant gates pass. Next work should remain on deployment-independent operations: specify a retention policy before implementing deletion, complete independent security review, and prepare target-host rehearsal materials without performing deployment.
