# Independent security review request — CodeLearn Isolate 2.7 worker

Date: 2026-12-11 (ICT)

## Review status

**Requested; not yet performed.** This document prepares the scope and evidence for an independent Linux/container security reviewer. It is not a security certification, penetration-test result or production approval. No production execution host has been deployed and `JUDGE0_EXECUTION_ENABLED=false`.

## System under review

- Application: CodeLearn POC 0.7.0, Node 24 / Fastify, non-root read-only app container.
- Execution boundary: upstream Isolate tag `v2.7`, built natively in CI on x64 and ARM64; host-level Python Judge0-compatible adapter.
- Database: one PostgreSQL 18.7 cluster; API uses `clab_app`, host adapter uses `codelearn_runner`. No SQLite, Redis or worker-local database exists in runtime.
- Adapter account: dedicated non-root `codelearn-isolate`, member of the Isolate group; no home/shell/sudoers access. Root-owned setuid Isolate binary is required for namespace/cgroup setup.
- CI topology: ephemeral GitHub-hosted VM; app container reaches adapter only over a private bridge with per-run token authentication. This is not a production network design.
- Current CI evidence: [run #187](https://github.com/khanhkit/CodeLearn/actions/runs/48727701568), full SUCCESS; native x64/ARM64 app E2E 25/25 each, Isolate sandbox 18/18 each, HTTP contract 8/8 each, CodeQL and ARM64 Compose smoke.

## Primary review questions

1. Is the setuid Isolate CLI's complete option surface acceptable for a compromised `codelearn-isolate` account, given the adapter uses a narrower fixed C17 policy? In particular, assess direct CLI invocation, `--share-net`, custom bind rules, caller-selected commands and initialization of configured box IDs.
2. Is the upstream v2.7 seccomp denylist adequate for the threat model, or is an additional syscall policy / stronger VM boundary required? Explicitly assess the residual Linux kernel attack surface.
3. Are namespace, chroot, UID/GID transitions, capability handling, bind-mount permission checks, cgroup-v2 delegation, quotas and cleanup safe on the intended target kernel/configuration?
4. Can the service account read or modify application files, PostgreSQL data, credentials, backups, Docker socket, other users' processes or unrelated host paths?
5. Does the host firewall prevent both ingress and egress even if the adapter account directly invokes Isolate with shared networking? Are DNS, metadata endpoints, loopback and private address ranges handled?
6. Are systemd restrictions, cgroup limits, box/lock roots, UID/GID ranges, filesystem quotas, disk exhaustion handling and restart reconciliation correctly scoped?
7. Are the private app-to-adapter token and PostgreSQL runner credentials protected, rotated and restricted? Is the adapter endpoint unreachable outside the intended private network?
8. What residual risks require a dedicated disposable VM/microVM boundary rather than this host-level design?

## Known findings to validate

- **P1 — Direct setuid CLI reachability:** the adapter service account can invoke the root-owned Isolate CLI directly with supported options beyond the adapter's fixed API. A compromised adapter process is not constrained to the intended adapter payload builder.
- **P1 — Seccomp denylist:** upstream filter starts from allow and denies selected syscall families; it is not a minimal allowlist.
- **P2 — Box initialization scope:** upstream `restricted_init` is disabled; non-root callers may initialize all configured IDs. Simply enabling it is not compatible with the current non-root adapter without redesign.
- **P2 — systemd hardening:** current CI unit deliberately allows setuid and has not yet demonstrated a fully hardened `ProtectSystem`/`ProtectHome`/network-address policy compatible with cgroup delegation and mount operations.
- **P2 — CI transport is not production identity:** private Docker bridge + per-run token is ephemeral CI evidence, not mTLS or production firewall/identity assurance.
- **P2 — PostgreSQL storage:** adapter results are JSONB in the shared cluster. Limits are 256 KiB output, 1 MiB result JSON, 1,000 retained jobs and 600-second terminal retention; there is no hard tablespace quota. Review disk-full behavior and monitoring.

## Evidence to inspect

- `docs/research/2026-12-10-isolate-setuid-boundary-review.md` — preliminary source review and current findings.
- `docs/research/2026-12-10-isolate-v2-production-sandbox-research.md` — upstream Isolate v2.7 model and CI evidence.
- `implementation/poc/tools/ci/judge0-isolate-adapter.py` — fixed adapter API, PostgreSQL persistence, bounds, startup reconciliation and cleanup.
- `implementation/poc/tools/ci/isolate-host-runner.sh` and `implementation/poc/tools/ci/isolate-adapter-smoke.sh` — transient systemd service and host setup.
- `implementation/poc/db/009.sql` — PostgreSQL runner result table and role grants.
- `implementation/poc/compose.yaml`, `implementation/poc/Dockerfile`, `implementation/poc/db/bootstrap-roles.sh` — app/database boundary and credentials.
- `.github/workflows/code-practice-poc.yml` — pinned source build, native x64/ARM64 sandbox and live E2E validation.
- CI #184 artifacts: Isolate x64 `16493766033`, ARM64 `16492873675`; x64 E2E `16493861135`, ARM64 E2E `16493191180`; ARM64 security report `16493048681`.

## Requested review method and deliverables

1. Review exact source commit and build inputs; record Isolate source tag/commit, compiler/toolchain, binary SHA-256 and target kernel version/configuration.
2. Inspect the full service account, setuid binary, systemd unit, cgroup delegation, box/lock roots, UID/GID range, mount rules, quotas and firewall configuration on a disposable test host.
3. Perform independent threat modeling and adversarial tests covering namespace/cgroup boundaries, filesystem/mount/symlink behavior, direct CLI option surface, network egress, resource exhaustion, stale cgroups/locks, restart recovery and database/secret isolation.
4. Test service and host failure modes, including full disk, PostgreSQL unavailable, adapter restart, interrupted cleanup and exhausted box IDs.
5. Produce a signed report with findings, severity, reproducible evidence, required mitigations, residual-risk statement and explicit `APPROVE`, `APPROVE WITH CONDITIONS` or `REJECT` disposition.
6. Do not mark any P1/P2 closed without evidence and a named reviewer. A green CI suite alone is not an independent review.

## Minimum acceptance before production execution

- P1 findings mitigated or explicitly rejected by the reviewer and system owner; no unresolved critical/high escape path.
- Dedicated disposable execution VM with no app/DB secrets or unrelated workloads; deny-by-default ingress and egress, including direct `--share-net` invocation.
- Service UID cannot read app secrets, backup keys, PostgreSQL superuser credentials, Docker socket or unrelated host data.
- Hardened systemd policy and root-owned trusted configuration validated by the native test matrix on the actual target kernel.
- PostgreSQL `codelearn_runner` credentials scoped to the single result table; no superuser or schema-owner privileges.
- Monitoring for queue age, ambiguous submissions, cgroup cleanup, box/quota exhaustion, PostgreSQL table growth and host disk pressure; documented alert and incident response.
- Backup/restore and rollback rehearsal; production remains disabled until every release gate is signed off.

## Explicit non-approval

Run #184 is disposable CI evidence only. It does not approve the Isolate privilege boundary, the target host, production network policy, real learner data, public access or enabling Run/Submit. No target deployment, tunnel, DNS, registry push or production credential is authorized by this request.
