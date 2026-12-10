# Isolate 2.7 setuid and host boundary review (preliminary)

Date: 2026-12-10 (ICT)

Status: source-level threat-model review only. This is **not** an independent security audit, penetration test, kernel review or production approval. The review is pinned to upstream Isolate tag `v2.7`; the CI build checks the expected source commit before compiling.

## Scope and upstream sources

- [`isolate.c`](https://github.com/ioi/isolate/blob/v2.7/isolate.c): keeper/proxy/inside process model, credentials, namespaces, chroot, seccomp, box lifecycle.
- [`cg.c`](https://github.com/ioi/isolate/blob/v2.7/cg.c): cgroup-v2 setup, `clone3(CLONE_INTO_CGROUP)`, resource controls and cleanup.
- [`rules.c`](https://github.com/ioi/isolate/blob/v2.7/rules.c): default bind mounts, capability handling and disk quotas.
- [`util.c`](https://github.com/ioi/isolate/blob/v2.7/util.c): descriptor-relative tree walking and cleanup.
- [`config.c`](https://github.com/ioi/isolate/blob/v2.7/config.c) and [`default.cf.in`](https://github.com/ioi/isolate/blob/v2.7/default.cf.in): trusted box/lock/cgroup roots and UID/GID ranges.
- [`isolate.service.in`](https://github.com/ioi/isolate/blob/v2.7/systemd/isolate.service.in): delegated cgroup helper service.

## Security properties confirmed in source and exercised in CI

1. **Three-process model.** Isolate documents a privileged keeper in the parent namespace/cgroup, a proxy under the caller UID/GID that is init of the child PID namespace, and the actual program inside the child namespace. The keeper observes and kills the proxy/box process tree.
2. **Namespace and filesystem boundary.** The inside process gets new IPC, network (unless `--share-net` is requested), mount and PID namespaces. Mount propagation is made recursively private; a tmpfs root is populated with configured bind mounts and then chrooted. The built-in directory rules include the writable box, a minimal `/dev`, tmpfs `/dev/shm`, read-only system binaries/libraries, proc with `hidepid=2`, and a private tmp directory.
3. **Credential drop.** The inside process sets real/effective/saved GID and UID to the per-box IDs and clears supplementary groups before exec. The proxy similarly returns to the original caller identity.
4. **Bind-mount permission check.** For bind mounts, Isolate switches effective UID/GID back to the caller and enables `CAP_SYS_ADMIN` without `CAP_DAC_OVERRIDE`, then mounts/remounts. This avoids using root's DAC override to mount a path the caller could not access.
5. **Cgroup-v2 controls.** The cgroup helper runs as a delegated systemd service. Per-box cgroups are created beneath its delegated root; `clone3` places the process directly into the cgroup. The runner sets `memory.max`, disables swap with `memory.swap.max=0`, reads cgroup usage/OOM evidence and uses `cgroup.kill` during cleanup.
6. **CPU/process/file bounds.** Isolate applies rlimits and wall/CPU timers; the adapter additionally supplies fixed per-run CPU, wall, memory, process and file-size limits. CI exercises timeout, process cap, cgroup OOM, output/file cap and process-tree cleanup.
7. **Block/inode quotas.** `rules.c` uses `quotactl_fd` with `Q_SETQUOTA` / `USRQUOTA` on the sandbox box directory. The native x64/ARM64 CI suite has demonstrated `EDQUOT` for both blocks and inodes on tmpfs `usrquota`.
8. **Seccomp restrictions.** Isolate's seccomp filter blocks keyctl, AF_VSOCK creation, selected `fcntl` locking/lease/notification commands, `flock` and `io_uring_setup`. CI probes these on both architectures.
9. **Filesystem cleanup.** The upstream tree walker uses `openat`, `fstatat(..., AT_SYMLINK_NOFOLLOW)` and `O_NOFOLLOW`, rejects unexpected mountpoints, and avoids symlink-swapping patterns in recursive cleanup. The adapter additionally retains a box ID when cleanup fails, verifies the directory and lock record are gone/truncated, and reconciles stale box/cgroup records before accepting traffic.
10. **Trusted configuration.** Isolate's default config explicitly states that the box root and all ancestors must be writable only by root. The CodeLearn adapter now checks that box and lock roots are real root-owned directories without group/world write permission and validates numeric lock records with `lstat`.

Latest full CI evidence: [run #179](https://github.com/khanhkit/CodeLearn/actions/runs/48556225150), full workflow SUCCESS on native x64 and ARM64. The current SQLite page-cap follow-up is newer local work and is not included in that CI run. It exercised a real cgroup-only orphan: initialize a sandbox as `codelearn-isolate`, remove only its box directory while retaining the cgroup and non-empty lock record, restart the adapter, then verify the cgroup was removed, lock record truncated and a prior completed token/result remained fetchable. Both architectures passed 25/25 adapter state tests, 18/18 sandbox checks and 8/8 HTTP contract checks.

## Findings and production implications

### P1 — The setuid Isolate CLI is directly reachable by the adapter account

The CI binary is installed root-owned with setuid and executable by the dedicated `isolate` group; `codelearn-isolate` is a member of that group. `NoNewPrivileges=no` is required for the setuid transition. The Python adapter itself uses only fixed compiler commands and fixed resource/mount arguments, but that is not a hard boundary against compromise of the adapter process: the same service account can invoke the Isolate CLI directly with other supported options, including `--share-net`, custom bind rules and a caller-selected command. Isolate's permission model still prevents the service account from using root's DAC override for bind mounts, but the CLI surface is broader than the adapter's fixed C17 API.

**Required before production:** run this worker on a dedicated, disposable execution host with no application secrets or unrelated workloads; enforce host-level egress/inbound firewall policy that remains effective even if `--share-net` is used; restrict what the service UID can read/write; and decide whether to replace direct setuid CLI access with a small root-owned broker that accepts only fixed `init/run/cleanup` operations. A broker must validate IDs, paths, executable, limits and environment; do not expose a generic command runner. This finding remains open.

### P1 — Seccomp is a narrow denylist, not a syscall allowlist

The upstream filter starts with `SCMP_ACT_ALLOW` and adds rules for the specific syscall families listed above. The primary isolation therefore remains namespaces, credentials, capabilities, cgroups, filesystem mounts and kernel correctness. This is not equivalent to a minimal syscall allowlist and does not remove the broad Linux kernel attack surface available to a C compiler process.

**Required before production:** independent kernel/container security review, patched supported kernel baseline, adversarial syscall/fuzz testing and explicit acceptance of the remaining kernel attack surface. Do not describe the four syscall probes as complete seccomp coverage.

### P2 — Non-root callers may initialize all configured box IDs

The upstream default config leaves `restricted_init` disabled. This is compatible with the adapter's non-root service account, but a compromised process under that account can bypass the adapter's semaphore and attempt to initialize every configured box ID, consuming cgroups, lock records and tmpfs metadata.

**Required before production:** either constrain initialization through a privileged broker / pre-provisioned per-box identity model, or document and test why the dedicated host, finite ID range, per-box quota, service cgroup and monitoring sufficiently contain this risk. Simply setting `restricted_init=1` would break the current non-root adapter and is not a drop-in fix.

### P2 — Adapter systemd sandboxing is intentionally incomplete

The current transient unit sets a dedicated UID/GID, clears supplementary groups, `UMask=0077`, CPU/memory/task limits and `NoNewPrivileges=no`. It does not yet enable `ProtectSystem=strict`, `ProtectHome`, `PrivateTmp`, `IPAddressDeny`, `RestrictAddressFamilies` or similar hardening. Those settings can conflict with setuid execution, namespace creation, cgroup delegation, bind mounts, the tmpfs box root and the private Docker bridge; they must be introduced as separately tested changes, not copied blindly.

**Required before production:** create a hardened systemd unit with narrowly scoped `ReadWritePaths` for state/meta/box roots, explicit private-bridge address policy, no access to home directories or unrelated host paths, and a CI matrix proving Isolate still initializes, runs, quotas, cleans and recovers under those restrictions.

### P2 — Private bridge + token is CI transport, not production authentication

The app reaches the adapter over an ephemeral private Docker bridge with a per-run token. The adapter binds to the bridge gateway and does not expose a public endpoint in CI. This is not mTLS, service identity or a production firewall design; a compromised app container can use its adapter token and submit requests within the adapter contract.

**Required before production:** private network segmentation, ingress allowlist, egress deny-by-default, secret rotation, authenticated service identity (mTLS or a local socket where architecture permits), audit/metrics and an incident response path. The firewall must also constrain direct `--share-net` invocation from the adapter UID.

### P2 — Persistent adapter state has a disk-growth ceiling to enforce

The SQLite journal stores only provider tokens/status/results, not learner source or testcase inputs. Results are retained for ten minutes and the adapter caps retained tokens. A large number of maximum-sized stdout/stderr results can still make the journal grow. A 256 MiB SQLite page cap is present in the current uncommitted local follow-up. Its configuration and actual SQLITE_FULL refusal behavior now pass 27/27 local stdlib tests, but this change has not yet passed native CI. The page cap limits the main SQLite database; transient rollback-journal space is additional and should be included in worker disk budgeting. If reached, the adapter must fail closed rather than expand without bound.

## Current implementation boundary

- Dedicated non-root `codelearn-isolate`, no home/nologin, no sudoers rule, no supplementary groups.
- Root-owned setuid Isolate executable, mode `4754`, group `isolate`; adapter systemd unit explicitly allows setuid (`NoNewPrivileges=no`).
- Box root is a quota-enabled tmpfs; per-box block/inode quota is 32 MiB / 256 inodes. The minimal device directory is root-owned and only binds the required character devices.
- The app container is non-root, read-only, capability-free, has no host mounts or Docker socket, and reaches the host adapter only through the private ephemeral bridge.
- The adapter uses a fixed C17 compile command, fixed limits, token auth, a bounded batch/concurrency policy, persistent token/result journal, restart-safe completed-result recovery and startup stale-box/cgroup reconciliation.
- The actual app integration and sandbox path are CI-only. Production `JUDGE0_EXECUTION_ENABLED=false`; no deployment to the user's Docker host has occurred.

## Release gate

Do not mark Isolate production-ready until all P1/P2 findings have an explicit accepted mitigation, an independent reviewer signs off the host threat model, the production worker host passes the native x64/ARM64-equivalent validation appropriate to its architecture, and the outbox/lease worker, transport, monitoring, backups, content rights, privacy/safeguarding and operational runbooks are complete.
