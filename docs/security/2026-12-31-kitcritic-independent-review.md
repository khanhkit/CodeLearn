# Independent security review — CodeLearn Isolate 2.7

- Review date: 2026-12-31 (ICT)
- Disposition: **FAIL — REJECT FOR PRODUCTION EXECUTION**
- Repository: `khanhkit/CodeLearn`
- Branch: `poc/initial-implementation`
- Exact reviewed commit: `e1b59042d7e4c8ce340f3570d3e832f3f2c79138`
- Scope: Isolate 2.7 host execution boundary, privileged CLI, namespaces, seccomp, cgroups, mounts, service hardening, network containment, PostgreSQL isolation and failure recovery.
- Method: Separate, read-only adversarial source review of the exact public GitHub commit and the upstream Isolate source pinned by the repository. No files were modified during the review.

> This is an AI-generated independent source-review assessment, not a cryptographic signature, penetration-test certificate, or certification by a licensed security assessor. The reviewer did not inspect a production target host.

## 1. Executive disposition

**FAIL for production execution deployment.**

The exact requested repository commit and review request were retrieved successfully. The code demonstrates meaningful engineering controls and a functioning CI integration prototype. However, direct access to the privileged setuid Isolate CLI, a broad seccomp syscall surface, insufficiently demonstrated aggregate resource containment, and missing production network/security controls prevent approval.

The review does **not** establish that an attacker has achieved a sandbox escape or arbitrary host-root exploit. It establishes that the current privileged interface and deployment architecture have unresolved security weaknesses that must be mitigated and independently validated before production execution.

Production `JUDGE0_EXECUTION_ENABLED` must remain `false`.

## 2. Threat model and boundary assumptions

### Assets

- Host root privileges, kernel and host filesystem.
- PostgreSQL application data and database credentials.
- Application secrets, backup encryption keys and Docker credentials.
- Other execution jobs and their source, input and output.
- Sandbox resource availability and persistent result integrity.
- Host network, private services and cloud metadata endpoints.

### Adversary capabilities considered

The review assumes an attacker can submit arbitrary C17 source code, cause it to execute inside Isolate, and potentially compromise the application or adapter process. If the adapter process is compromised, the attacker can execute arbitrary commands as `codelearn-isolate` and invoke the installed setuid Isolate executable directly.

The final capability is particularly important: the adapter's fixed command construction does not constrain a compromised adapter account.

### Intended trust boundaries

1. CodeLearn application: non-root, read-only, no capabilities.
2. App-to-adapter transport: HTTP plus shared token over a private bridge in CI.
3. Host adapter: non-root `codelearn-isolate`, Isolate group, PostgreSQL credentials.
4. Isolate privileged boundary: root keeper, namespaces, cgroups, mounts and seccomp.
5. Untrusted compiled program: per-box UID/GID, restricted filesystem and resource limits.
6. PostgreSQL: separate logical roles but one shared database cluster.

The following assumptions are **not verified** for production: a dedicated host; no unrelated access to the Isolate service account; effective host firewall policy when `--share-net` is used; reservation of the complete UID/GID ranges; target-kernel compatibility; and effective PostgreSQL privileges on the deployed database.

## 3. Findings

### High severity

#### H-01 — Direct invocation of the privileged Isolate CLI

**Known P1 — confirmed.**

Evidence:
- [Host setup installs root:isolate setuid binary](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/implementation/poc/tools/ci/isolate-host-runner.sh#L75-L81)
- [Transient adapter service permits setuid execution](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/implementation/poc/tools/ci/isolate-host-runner.sh#L134-L139)
- [Upstream Isolate command and option surface](https://github.com/ioi/isolate/blob/8f185bb37f3f23e29b33b0c7727c91c13429abe3/isolate.c#L1211-L1261)

The host setup assigns the Isolate executable to `root:isolate` and mode `4754`. The adapter account belongs to the `isolate` group. Its systemd service explicitly sets `NoNewPrivileges=no`.

Upstream Isolate exposes a broader interface than the adapter API, including `--share-net`, custom `--dir` bind mounts, caller-selected commands, custom resource limits, `--init`, `--cleanup`, environment inheritance and working-directory selection. The adapter's fixed C17 command construction does not restrict direct CLI invocation.

- **Precondition:** compromise of the adapter process or execution as `codelearn-isolate`.
- **Impact:** bypass of adapter API policy, manipulation of sandbox configuration, interference with other box IDs and access to additional host resources permitted to the service account. This does not by itself establish arbitrary root escape; upstream mount permission checks remain relevant.
- **Reproducible validation required:** on a disposable host, invoke the binary as `codelearn-isolate`; exercise direct `--init`, `--run`, `--share-net` and custom bind rules against host-readable paths; record which operations succeed without the adapter API. No live exploit test was performed in this review.
- **Required fix:** replace direct setuid CLI access with a narrowly scoped privileged broker that accepts only fixed operations and validates box IDs, executable paths, mount rules, resource limits, environment variables and cleanup ownership. Do not expose a generic command-execution interface.
- **Residual risk:** the broker remains security-critical and needs independent review. A disposable VM/microVM is still preferable.

#### H-02 — No demonstrated aggregate resource limit for sandbox cgroups

**Additional High finding.**

Evidence:
- [Isolate slice and adapter transient service configuration](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/implementation/poc/tools/ci/isolate-host-runner.sh#L82-L86)
- [Adapter transient service limits](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/implementation/poc/tools/ci/isolate-host-runner.sh#L134-L139)
- [Upstream Isolate cgroup keeper is delegated under isolate.slice](https://github.com/ioi/isolate/blob/8f185bb37f3f23e29b33b0c7727c91c13429abe3/systemd/isolate.service.in#L1-L8)
- [Upstream per-box memory behavior](https://github.com/ioi/isolate/blob/8f185bb37f3f23e29b33b0c7727c91c13429abe3/cg.c#L302-L310)

The adapter transient service receives `CPUQuota=200%`, `MemoryMax=512M` and `TasksMax=128`. The Isolate cgroup hierarchy is separately delegated under `isolate.slice`; that slice configuration only sets `MemorySwapMax=0`. The adapter service's limits do not demonstrate equivalent aggregate limits on the sandbox cgroup hierarchy. Upstream `cg_setup()` writes `memory.max=max` when no per-box memory limit is supplied. Direct CLI invocation can choose its own limits.

- **Precondition:** compromise of the adapter account and direct CLI access.
- **Impact:** potential host resource exhaustion through multiple boxes, CPU consumption and memory allocation. The fixed adapter concurrency limit does not constrain a direct CLI caller.
- **Required fix:** enforce aggregate `MemoryMax`, `CPUQuota`, `TasksMax` and swap policy on the complete Isolate hierarchy, in addition to per-box limits. Restrict box allocation through the privileged broker.
- **Residual risk:** resource limits do not prevent kernel vulnerabilities; use a dedicated disposable VM.

#### H-03 — Host egress protection is not implemented or demonstrated

**Additional High finding.**

Evidence:
- [Host setup and adapter network configuration](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/implementation/poc/tools/ci/isolate-host-runner.sh#L101-L152)
- [Upstream `--share-net` bypasses creation of a new network namespace](https://github.com/ioi/isolate/blob/8f185bb37f3f23e29b33b0c7727c91c13429abe3/isolate.c#L718-L722)
- [Upstream network namespace flags](https://github.com/ioi/isolate/blob/8f185bb37f3f23e29b33b0c7727c91c13429abe3/isolate.c#L1164-L1168)

Default Isolate execution creates a network namespace. Upstream explicitly supports `--share-net`, which shares the parent's network namespace. The normal adapter API does not expose this option, but H-01 establishes that the service account can invoke the binary directly. The repository's host setup does not configure or demonstrate a deny-by-default host firewall. The normal network smoke test does not establish that egress remains blocked under direct `--share-net` execution.

- **Precondition:** compromise of the adapter account.
- **Impact:** potential access to external networks, private host services, cloud metadata endpoints, internal databases and other reachable infrastructure. Actual reachability depends on target-host networking.
- **Required fix:** deploy and test host-level deny-by-default ingress and egress that remains effective under `--share-net`; explicitly deny metadata endpoints, host management interfaces, private infrastructure and unapproved DNS/external destinations.
- **Residual risk:** network namespaces alone are insufficient.

#### H-04 — Seccomp is a denylist, not a restrictive allowlist

**Known P1 — confirmed.**

Evidence:
- [Upstream seccomp initialization and selected deny rules](https://github.com/ioi/isolate/blob/8f185bb37f3f23e29b33b0c7727c91c13429abe3/isolate.c#L817-L934)

Upstream initializes the filter with `seccomp_init(SCMP_ACT_ALLOW)` and blocks selected syscall families, including `keyctl`, `AF_VSOCK`, selected `fcntl` commands, `flock` and `io_uring_setup`. This is a denylist, not a minimal allowlist.

- **Precondition:** a kernel vulnerability reachable through the remaining syscall surface.
- **Impact:** malicious compiled programs retain a broad kernel interface despite namespace and credential isolation.
- **Required fix:** implement and independently validate a substantially stricter syscall policy compatible with the compiler/runtime, or use dedicated disposable VMs/microVMs as the primary isolation boundary.
- **Residual risk:** no seccomp policy eliminates kernel vulnerabilities.

### Medium severity

#### M-01 — Non-root users can initialize every configured box ID

**Known P2 — confirmed.**

Evidence:
- [CodeLearn box configuration](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/implementation/poc/tools/ci/isolate-host-runner.sh#L70-L74)
- [Upstream restricted_init default](https://github.com/ioi/isolate/blob/8f185bb37f3f23e29b33b0c7727c91c13429abe3/default.cf.in#L32-L37)
- [Upstream init permission check](https://github.com/ioi/isolate/blob/8f185bb37f3f23e29b33b0c7727c91c13429abe3/isolate.c#L1054-L1062)

`restricted_init` is disabled by default. The adapter reserves IDs 100–999 for its allocator, but the CLI does not enforce that adapter-specific range. A compromised account can attempt to initialize other configured IDs and interfere with normal allocation.

- **Impact:** box exhaustion, cgroup exhaustion, lock contention, tmpfs consumption and denial of service.
- **Required fix:** enforce initialization through the privileged broker or redesign box ownership. Simply enabling `restricted_init=1` breaks the current non-root adapter initialization path.

#### M-02 — Adapter systemd sandboxing is incomplete

**Known P2 — confirmed.**

Evidence:
- [Transient adapter service properties](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/implementation/poc/tools/ci/isolate-host-runner.sh#L134-L139)

The transient service configures a dedicated UID/GID, no supplementary groups, umask, CPU quota, memory limit and task limit. It also requires `NoNewPrivileges=no`. It does not configure `ProtectSystem`, `ProtectHome`, `PrivateTmp`, `IPAddressDeny`, `RestrictAddressFamilies` or explicit filesystem write restrictions.

- **Impact:** a compromised adapter has a larger host-accessible attack surface than necessary.
- **Required fix:** create a hardened systemd unit with narrowly scoped writable paths and explicit network policy. Validate compatibility with Isolate mount and cgroup operations.

#### M-03 — App-to-adapter communication uses plaintext HTTP

**Known P2 — confirmed.**

Evidence:
- [Adapter bind and systemd setup](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/implementation/poc/tools/ci/isolate-host-runner.sh#L116-L142)
- [ThreadingHTTPServer token check](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/implementation/poc/tools/ci/judge0-isolate-adapter.py#L475-L491)

The adapter uses `ThreadingHTTPServer` and authenticates with `X-Auth-Token` using constant-time comparison. The CI topology uses HTTP over a private Docker bridge. This provides request authentication but not transport confidentiality or authenticated peer identity.

- **Precondition:** access to the relevant network segment or compromise of a network participant.
- **Impact:** potential token interception, impersonation and submission/result manipulation.
- **Required fix:** use mTLS with independently managed service identities, or a protected Unix-domain socket with peer credential validation where architecture permits. Add credential rotation and explicit ingress restrictions.

#### M-04 — Stale active PostgreSQL records can accumulate

**Additional Medium finding.**

Evidence:
- [Terminal-only pruning](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/implementation/poc/tools/ci/judge0-isolate-adapter.py#L382-L405)
- [Admission count only includes recent records](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/implementation/poc/tools/ci/judge0-isolate-adapter.py#L435-L458)

Pruning deletes expired terminal jobs, while admission counts only records created in the last TTL window. If PostgreSQL becomes unavailable after a job is inserted, its status can remain active (status 1 or 2). Such old active records are excluded from pruning and excluded from the retained-job count after 600 seconds. Startup reconciliation converts interrupted jobs to terminal failures, but there is no equivalent periodic stale-active reconciliation.

- **Precondition:** repeated PostgreSQL outages or persistence failures while the adapter remains running.
- **Impact:** stale records can accumulate across repeated failure events, despite the nominal 1,000-job admission ceiling.
- **Required fix:** add lease-aware stale-job reconciliation; count all retained records; distinguish genuinely active jobs using explicit leases; establish a hard storage quota or independent storage boundary; test full-disk behavior and recovery.

#### M-05 — UID/GID range collision is not adequately checked

**Additional Medium finding.**

Evidence:
- [Configured range](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/implementation/poc/tools/ci/isolate-host-runner.sh#L70-L74)
- [CI checks only the first UID/GID](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/.github/workflows/code-practice-poc.yml#L903-L918)

The configuration uses `first_uid=60000`, `first_gid=60000`, `num_boxes=1000`. The prototype checks only that UID/GID 60000 are unused; it does not establish that the complete configured ranges are reserved.

- **Impact:** potential identity collisions on a non-disposable host.
- **Required fix:** reserve and validate the complete UID/GID ranges on the actual target host.

#### M-06 — Isolate security CI job is non-blocking

**Additional Medium finding.**

Evidence:
- [Isolate prototype job sets continue-on-error](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/.github/workflows/code-practice-poc.yml#L860-L875)

The Isolate prototype job explicitly declares `continue-on-error: true`. The current exact-commit run (#203) reports both x64 and ARM64 Isolate jobs successful, but a future failure in this security-sensitive matrix can be masked by overall workflow success.

- **Required fix:** remove `continue-on-error: true` if this job is intended to be a mandatory security gate. Require successful results from both architectures and all mandatory sandbox checks before release.

#### M-07 — Build provenance is incomplete

**Additional Medium finding.**

Evidence:
- [Unpinned APT dependency resolution and build steps](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/.github/workflows/code-practice-poc.yml#L889-L902)
- [Host runner source build](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/implementation/poc/tools/ci/isolate-host-runner.sh#L60-L69)

The upstream source is pinned to `8f185bb37f3f23e29b33b0c7727c91c13429abe3`, which is good source pinning. However, build dependencies use unpinned APT resolution; compiler/toolchain versions are not comprehensively recorded; the installed Isolate binary SHA-256 is not recorded; and no production target binary has been verified.

- **Required fix:** produce a reproducible build record containing source commit, compiler versions, build flags, dependency versions, binary hashes and target kernel information.

#### Additional cross-instance allocator concern

Evidence: [Process-local ID lock and active ID set](https://github.com/khanhkit/CodeLearn/blob/e1b59042d7e4c8ce340f3570d3e832f3f2c79138/implementation/poc/tools/ci/judge0-isolate-adapter.py#L47-L50).

The adapter's `ID_LOCK` and `ACTIVE_IDS` are process-local. If multiple adapter instances run simultaneously on the same Isolate host, they do not share allocator state. Isolate's own lock mechanism offers some protection, but failed competing initialization followed by cleanup needs explicit concurrency testing. Either enforce a strict single-adapter invariant or implement cross-process atomic box allocation.

## 4. Known P1/P2 findings disposition

| Known finding | Priority | Source disposition | Production status |
|---|---:|---|---|
| Direct setuid CLI reachability | P1 | Confirmed | Open |
| Seccomp denylist | P1 | Confirmed | Open |
| Unrestricted box initialization | P2 | Confirmed | Open |
| Incomplete systemd hardening | P2 | Confirmed | Open |
| CI token/bridge is not production identity | P2 | Confirmed | Open |
| No hard PostgreSQL tablespace quota | P2 | Confirmed | Open |

None of the six known findings is refuted. A source-level weakness does not prove a successful sandbox escape; passing normal sandbox tests does not refute the weakness.

## 5. Controls present at source level

The review also identified meaningful controls:

- Separate namespaces, private mount propagation, chroot and UID/GID credential transition in upstream Isolate.
- Supplementary group removal and bind-mount DAC permission checks.
- cgroup-v2 clone placement, per-box memory controls and cleanup.
- Per-box filesystem quota mechanism exercised in CI.
- Minimal device directory configuration.
- Root-owned box root and lock-root validation in the adapter.
- Startup stale-box reconciliation.
- Separate PostgreSQL application and runner roles. Migration 009 grants `USAGE` on `clab_recreated` and CRUD only on `clab_recreated.runner_submissions` to `codelearn_runner`.
- Application container hardening in the supported Docker configuration.

These controls do not compensate for unrestricted access to the privileged CLI or the absence of demonstrated aggregate host resource and network boundaries.

## 6. Cross-job and failure-mode assessment

| Scenario | Source-level result | Remaining validation |
|---|---|---|
| Concurrent jobs in one adapter | Separate box IDs and process-local allocator lock | Multi-instance behavior |
| Adapter restart | Active jobs converted to unknown outcomes | Target restart testing |
| Stale box directories | Startup reconciliation | Filesystem race testing |
| Stale cgroups | Lock-record reconciliation | Target-kernel behavior |
| Cleanup failure | Failed IDs retained | Long-term exhaustion and alerting |
| PostgreSQL unavailable | Persistence errors caught | Recovery without restart |
| PostgreSQL full | No hard storage quota | Full-disk behavior |
| Tmpfs full | Per-box quota and global tmpfs cap | Aggregate host pressure |
| Box ID exhaustion | Allocation fails | Monitoring and alerting |
| Direct `--share-net` | Option exists upstream | Host firewall behavior |
| Host symlink attacks | Several root-owned path checks | Full adversarial filesystem testing |

## 7. Exact blockers before production execution

All of the following are mandatory:

1. Remove direct unrestricted setuid CLI access or introduce an independently reviewed fixed-operation broker.
2. Deploy and test host-level deny-by-default ingress and egress, including direct `--share-net` execution.
3. Apply enforceable aggregate memory, CPU and PID limits to the complete Isolate cgroup hierarchy.
4. Provision a dedicated disposable VM or stronger isolation boundary with no application secrets, database superuser credentials or unrelated workloads.
5. Implement and validate hardened systemd restrictions and filesystem/network policies.
6. Reserve and validate the complete UID/GID ranges on the actual host.
7. Use mTLS or protected local transport with explicit peer identity and credential rotation.
8. Fix stale active-job retention, test full-disk recovery and establish storage monitoring/capacity limits.
9. Run adversarial direct CLI, bind, symlink, namespace, egress, cgroup exhaustion and interrupted-cleanup tests on the actual target kernel.
10. Record Isolate binary hashes, compiler/toolchain versions, build inputs and target kernel configuration.
11. Make mandatory Isolate security jobs blocking in CI.
12. Complete monitoring, alerting, backup/restore, rollback and incident-response rehearsals.

Additional product gates remain applicable: exercise source rights and provenance; independent problem/reference/test review; privacy and safeguarding approval; appropriate account and identity protections; and off-host backup with independent key custody.

## 8. CI evidence assessment

The exact commit has associated GitHub Actions run [#203](https://github.com/khanhkit/CodeLearn/actions/runs/49865933771), which completed successfully. The workflow reported success for all 10 jobs, including both x64 and ARM64 Isolate prototype jobs.

However, the Isolate matrix has `continue-on-error: true`; the CI hosts are disposable GitHub-hosted machines; and no production target host, production firewall, deployed database role, target-host recovery path or full-disk scenario was inspected. Run #203 is useful integration evidence, not security certification.

## 9. Review limitations and reviewer statement

| Review activity | Result |
|---|---|
| Exact requested commit retrieval | Completed |
| Review request retrieval | Completed |
| Readiness gate retrieval | Completed |
| CodeLearn adapter source | Inspected |
| Host setup scripts | Inspected |
| PostgreSQL grants/bootstrap | Inspected |
| Docker Compose and Dockerfile | Inspected |
| CI workflow | Inspected |
| Upstream Isolate v2.7 source | Inspected at pinned commit |
| Live target-host inspection | Not performed |
| Binary hash verification | Not performed |
| Actual kernel exploit testing | Not performed |
| Firewall penetration testing | Not performed |
| Full-disk/restart adversarial testing | Not performed |
| Independent VM escape testing | Not performed |

**Independent Security Review — FAIL / REJECT FOR PRODUCTION EXECUTION**

Reviewer role: KitCritic  
Review type: Independent, read-only source security review  
Repository: `khanhkit/CodeLearn`  
Branch: `poc/initial-implementation`  
Reviewed commit: `e1b59042d7e4c8ce340f3570d3e832f3f2c79138`

The implementation demonstrates a functioning CI integration prototype. Direct setuid CLI reachability, incomplete syscall restrictions, unrestricted box initialization, insufficiently demonstrated aggregate resource containment and missing production network controls prevent approval. Production execution must remain disabled until the identified blockers are mitigated and independently validated on the actual target infrastructure.

No files were modified, no commits were created and no deployment was performed during the review.

Signed-style attribution: `/s/ KitCritic`  
Independent source-review assessment, GPT-6.  
This is an AI-generated reviewer statement, not a cryptographic signature or certification by a licensed security assessor.

**Final decision: Do not deploy the Isolate worker for real learner execution at this commit.** The PostgreSQL-backed application may continue development and synthetic CI testing with production execution disabled.
