# CodeLearn autopilot checkpoint 0051 — split-host transport hardening

Date: 2026-12-11 ICT

## Repository state

- Repo: `khanhkit/CodeLearn`; branch `poc/initial-implementation`.
- Parent PR head: `0a1d56f7a823a8cdc9d223d658a5078e1b4b3574`; current split-host changes are pending commit at checkpoint creation.
- PR #1 remains Draft/Open, unmerged.
- No deployment, merge, registry push, tunnel, DNS or production credentials.

## Split-host design added

- One PostgreSQL 18.7 cluster remains the only database. API role `clab_app`; execution adapter role `codelearn_runner`.
- New `compose.split-host.yaml` enables PostgreSQL TLS and mounts server certificate/key from an external protected directory. Base Compose remains loopback-only by default. `CLAB_PG_BIND_ADDRESS` is explicit for the WireGuard interface.
- New `docs/deployment/split-host-runner.md` describes a dedicated disposable Isolate VM, WireGuard-only peer communication, PostgreSQL TLS SAN/CA verification, Docker-aware firewall enforcement, least-privilege runner role, negative tests and release gates.
- `isolate-host-runner.sh` rejects remote PostgreSQL URLs unless `PGSSLMODE=verify-full` and `PGSSLROOTCERT` is readable both by the launcher and `codelearn-isolate`; it passes optional libpq TLS variables into the root-only systemd environment file.
- New `test-isolate-runner-tls.sh`: 8/8 cases pass (local loopback accepted, remote plaintext/prefer/missing CA/missing file/non-PostgreSQL URL rejected, verified remote TLS accepted).
- CI now validates both Compose configurations using fixture cert files and runs the TLS transport-policy tests. `actionlint` passes. The actual split-host VM/network has not been provisioned or tested.

## Local evidence this turn

- TypeScript/unit suite: 34/34 PASS.
- PostgreSQL/Fastify integration suite: 199/199 PASS.
- Production build: PASS.
- Content validation: PASS, two importable draft records, 24 testcases, weighted rubrics/corpus hashes; drafts remain unpublished.
- PostgreSQL-only architecture guard: PASS.
- Shell syntax (`isolate-host-runner.sh`, adapter smoke): PASS.
- Split-host transport test: 8/8 PASS.
- `actionlint`: PASS; `git diff --check`: PASS.
- Local adapter DB unit test was not run in the shell because this workspace does not export `DATABASE_URL`; the CI Isolate smoke job provisions a disposable PostgreSQL and runs it.
- Docker is not available in this KitMCP workspace; no local image build or deployment.

## Readiness and remaining blockers

**NOT READY for first deployment or real learner use.** Production `JUDGE0_EXECUTION_ENABLED=false`. Still open: background provider polling/leases/backoff/retention/metrics/shutdown, independent Isolate privilege-boundary audit, target worker VM and firewall validation, role grant review, off-host backup/restore/key custody, privacy/safeguarding/identity gates, rights/content approval and incident response. The split-host document is a runbook, not proof of deployment.
