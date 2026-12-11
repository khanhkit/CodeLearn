# CodeLearn autopilot checkpoint 0062 — CI #199 full green

Date: 2026-12-11 ICT

## Repository and workflow

- Repo: `khanhkit/CodeLearn`, branch `poc/initial-implementation`.
- CI-tested code commit: `ed3f211ee36c3f385c75b270ac660cbbc6e8582d`.
- Current PR head: `6dab0e1963785415ce1b9d44d3e35880b6fa930b` (documentation-only readiness reconciliation after CI #199; no runtime code changed).
- PR #1 remains Draft/Open and unmerged; `main` unchanged.
- [GitHub Actions run #199](https://github.com/khanhkit/CodeLearn/actions/runs/48819638876): **10/10 jobs SUCCESS** on the CI-tested code commit.

## CI #199 evidence

- PostgreSQL/Fastify: **208/208 x64 and 208/208 ARM64**.
- Native x64/ARM64 app + browser E2E: **25/25 each**.
- Native Isolate 2.7: sandbox 18/18 and adapter HTTP contract 8/8 on both architectures.
- Official Judge0 GCC 9.2.0 draft compiler checks and CodeQL: PASS.
- Native ARM64 Docker image build, SBOM, Trivy policy and two-service Compose smoke: PASS.
- Live PostgreSQL TLS: `verify-full`, rejects wrong hostname and untrusted CA, DB host binding loopback-only, 10-case TLS/GSS preflight PASS.
- Runner role: 25-field privilege matrix; no admin/DDL/temporary-table/public-schema CREATE, no learner table SELECT, and only CRUD on `runner_submissions`.
- Bootstrap uses psql `\getenv` for role passwords, not command-line arguments; fresh Compose startup passed.
- The x64 browser E2E setup now disables the optional `packages.microsoft.com` APT feed on ephemeral GitHub runners; this resolved the HTTP 403 seen in CI #198. The Ubuntu package sources remain enabled.
- ARM64 3 GiB/no-swap backup/restore: sampled peak `1,975,017,472` B; cgroup peak `1,979,396,096` B; `oom=0`, `oom_kill=0`, `oom_group_kill=0`.
- Trivy: 46 HIGH package records across 11 CVEs, all without fixed versions; policy passes only because no fixed HIGH/CRITICAL findings were available. Image is not zero-CVE.
- Artifacts: x64 E2E `16538169094`, ARM64 E2E `16541410159`; app x64 `16540820666`, ARM64 `16539188825`; Isolate x64 `16541530359`, ARM64 `16540153430`; GCC `16541450595`; backup `16542325196`; SBOM `16539808468`; security `16542875129`.

## Local verification on KitMCP ARM64

- `npm run build`: PASS.
- `npm test`: **34/34 PASS**.
- `npm run test:postgres`: **208/208 PASS**, PostgreSQL 18.6 ARM64.
- `npm run content:validate`: PASS; two importable drafts, 24 testcase IO pairs, source/archive hashes and weighted rubrics validate; both remain unpublished.
- `npm run check:postgres-only`: PASS; PostgreSQL is the sole runtime DB, embedded PostgreSQL test-only.
- `actionlint`, relevant shell syntax and `git diff --check`: PASS.
- Working tree clean; no target-host Docker operation, deployment, production worker, tunnel, DNS or execution opt-in.

## Readiness

**NOT READY for first deployment or real learner use.** CI is now fully green on both architectures, but it validates disposable runners only. Remaining hard gates: independent Isolate privilege-boundary review; dedicated production execution host and firewall/WireGuard/TLS; terminal-job retention policy and cancellation; production metrics/alerts/load/shutdown/failover; off-host backup and key custody; rights/provenance and independent review for pilot content; privacy/safeguarding/identity/MFA/recovery; and private Access/origin protection. Production `JUDGE0_EXECUTION_ENABLED=false`; no host worker deployed. The two tasks remain unpublished, and hidden testcase IO/reference solutions are visible to public GitHub readers under the accepted data-as-code tradeoff.
