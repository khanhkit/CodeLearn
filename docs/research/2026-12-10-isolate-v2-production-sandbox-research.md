# Isolate 2.7 as a production execution-boundary candidate

Date: 2026-12-10  
Project: CodeLearn  
Status: research only; no production provider change and no target-host deployment.

## Executive finding

The retired CI-only Room adapter previously proved the CodeLearn Judge0-compatible API path on cgroup v2, but it was not a production security boundary. The current CI path uses host-level Isolate 2.7. Official Judge0 CE v1.13.1 expects cgroup v1 on its documented Ubuntu 22.04 deployment. That conflicts with the existing ARM64/cgroup-v2 application host.

**IOI Isolate 2.7 is the strongest next candidate to prototype on the existing architecture**: it is designed for programming-contest submissions, requires cgroup v2, creates a private network namespace by default, supports per-run resource limits, and can run directly on a Linux VM without nesting inside Docker. It is not yet approved for production; its host-level setup, UID/GID allocation, systemd delegation and security configuration need testing and review.

Pinned upstream source:
- Repository: https://github.com/ioi/isolate
- Tag: `v2.7`
- Verified tag commit: `8f185bb37f3f23e29b33b0c7727c91c13429abe3`
- Version date: 2026-08-24.

## Compatibility findings

### Isolate 2.7

- Isolate 2.0 and later require cgroup v2. With systemd, `isolate.service` delegates an `isolate.slice` subtree to the sandbox manager; without systemd, the cgroup root must be configured and delegated manually.
- Upstream explicitly discourages running Isolate inside containers because container managers often do not delegate cgroups correctly and host contention harms timing accuracy. The prototype must run directly on the GitHub-hosted VM, not inside Docker.
- Isolate is designed as a setuid-root executable. Sandboxed processes switch to non-privileged per-box UIDs/GIDs. Configuration can use `/etc/subuid` and `/etc/subgid` or a fixed UID/GID range and box count.
- A sandbox is initialized, populated under `/box`, run, inspected through its metadata file, and cleaned up. Different concurrent sandboxes need unique box IDs.
- By default, the child gets a new network namespace containing only loopback. Do not pass `--share-net` for learner code.
- The stock default directory policy includes a non-recursive `/dev` bind with device nodes allowed. The smoke prototype does not certify this as a production device policy. Before production, inventory exposed device nodes and narrow the sandbox device surface; explicitly test that sensitive devices such as `/dev/kvm`, `/dev/fuse` and raw block devices are unavailable to the sandbox UID.
- Relevant controls include CPU time (`--time`), wall time (`--wall-time`), per-process address space (`--mem`), total cgroup memory (`--cg-mem`), process/thread count (`--processes`), per-file size (`--fsize`), open files, stack and optional filesystem quota.
- Cgroup mode (`--cg`) is needed for process-tree accounting. `--cg-mem` is supplied on each `--run` invocation.
- Important 2.7 caveat: memory limits do not survive between repeated `isolate --run` calls on the same sandbox; metadata also includes cached cgroup data from earlier runs. The first adapter should use a fresh sandbox per testcase/run or prove a safe reset strategy before reusing a box.
- Upstream recommends disabling swap for reliable memory enforcement. The prototype tests a narrower alternative: systemd `MemorySwapMax=0` on `isolate.slice`, so sandbox cgroups cannot swap while unrelated host workloads can retain host swap. This must be verified at the slice/cgroup level and under OOM before accepting it; if it does not enforce the intended boundary, use a dedicated no-swap worker rather than globally disabling swap on the application host.
- systemd documents `MemorySwapMax=` as the absolute swap limit for a unit and maps it to cgroup v2 `memory.swap.max`; a limit on the parent `isolate.slice` is intended to constrain all sandbox descendants. The prototype verifies the slice value and then exercises cgroup OOM. This is a testable design hypothesis, not yet production evidence.
- Upstream 2.5 fixed privilege-boundary issues; 2.6 stopped sharing `/dev/shm` between sandboxes and disabled `io_uring` by default; 2.7 changed cgroup placement to reduce sandbox startup time.
- The binary is GPL-2.0-or-later. Review distribution obligations if it is bundled into a shipped image; a host-installed package/service is the initial prototype shape.

Sources:
- Isolate manual: https://github.com/ioi/isolate/blob/v2.7/isolate.1.txt
- Isolate release notes: https://github.com/ioi/isolate/blob/v2.7/NEWS
- Isolate source and installation notes: https://github.com/ioi/isolate/tree/v2.7
- systemd resource control (`MemorySwapMax` → `memory.swap.max`): https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control

### Judge0 CE comparison

Judge0 CE v1.13.1's published deployment procedure recommends Ubuntu 22.04 and requires `systemd.unified_cgroup_hierarchy=0` to use cgroup v1. It also runs the worker stack as a privileged Docker deployment. This remains a viable compatibility fallback on a separate x86_64 VM, but it is not a fit for the current ARM64/cgroup-v2 host without a separate worker boundary.

Source: https://github.com/judge0/judge0/tree/v1.13.1

### NsJail comparison

Google NsJail supports cgroup v1/v2, Linux namespaces, seccomp-bpf, filesystem restrictions, CPU/memory/process/file-descriptor limits and network isolation. Its quick-start Docker example uses `--privileged`; a production design would need a host-level deployment and its own carefully reviewed configuration. It remains a secondary candidate, not the first prototype.

Source: https://github.com/google/nsjail

## First GitHub Actions setup observation (run #148)

Both native x64 and ARM64 hosted VMs built the pinned v2.7 source, installed the setuid binary and started `isolate.service`. The cgroup-v2 root and `cpuset`, `cpu`, `pids` and `memory` controllers were detected; swap check passed. `isolate-check-environment` nevertheless returned nonzero because the shared hosted runners have SMT enabled, a `schedutil` CPU governor, turbo/frequency boost, ASLR, transparent hugepages and a piped core-dump handler. Those checks target benchmark determinism, not the basic cgroup setup. The prototype records their output as informational and does not disable ASLR or change host kernel/security settings. Functional sandbox tests are the next gate.

## Run #149 observation: swap boundary passed, harness invocation fixed

Both x64 and ARM64 runs passed the Isolate 2.7 source build, setuid install, systemd service setup, cgroup-v2 controller checks and `MemorySwapMax=0` verification on `isolate.slice`. No host-wide `swapoff` was performed. The functional harness then stopped before creating its first sandbox because it placed `--init`/`--run`/`--cleanup` after options; Isolate requires the action immediately after the executable. The script has been corrected to use `isolate --init ...`, `isolate --run ...` and `isolate --cleanup ...`. Run #150 is required to validate the actual C17 and resource-limit tests; no sandbox security claim is made yet.

## Run #150 observation: functional boundary checks

On both native x64 and ARM64, the corrected action-first CLI reached the sandbox tests. The following passed: strict C17 compilation inside Isolate, execution, default network egress blocked, `/etc/shadow` unreadable, PID cap (7 children under an 8-process limit), CPU timeout (`status:TO`), and cgroup memory OOM (`cg-oom-killed:1`, `cg-mem:65536`). The per-file-size test also triggered `SIGXFSZ` (`exitsig:25`, `status:SG`), confirming enforcement; however, the harness checked for the output file as the unprivileged runner instead of using `sudo`, so it recorded size 0 and marked the step failed. The collector was fixed to inspect the file with root privileges and assert `0 < size <= 65536` plus the expected signal; run #151 verified exactly 65,536 bytes on both architectures. Artifacts: x64 `16361606282`, ARM64 `16361137543`.

## Run #151 result: functional suite PASS on x64 and ARM64

Both pinned Isolate 2.7 jobs completed successfully. Each artifact reports `result: PASS` and all checks pass: cgroup-v2/systemd delegation, `MemorySwapMax=0` on `isolate.slice`, strict C17 compile inside the sandbox, executable run, no outbound network, `/etc/shadow` unreadable, process limit (7 children under 8), CPU timeout (`status:TO`), cgroup OOM (`cg-oom-killed:1` at 65,536 KiB), file-size cap (`status:SG`, `exitsig:25`, exactly 65,536 bytes), and cleanup. Host swap was not globally disabled. Evidence artifacts: x64 `16361598796` (sha256 `40f5d46a2250c33c8265d7bb29fdcf5e933a4394adf3f7a415f4e7d7a13fe9ae`), ARM64 `16361239946` (sha256 `3bb42c043b398324050e1df986162876aa867decd2d3fa7cab3b4f2974400cd7`).

This is a functional prototype result, not production approval. Remaining gates: review/narrow the default `/dev` device surface; test concurrent sandboxes, abnormal termination and cgroup cleanup; test disk quotas and output caps; independently review the setuid-root binary, seccomp, mount and namespace policy; then integrate a dedicated host-level worker adapter. Do not run Isolate inside the application Docker container or deploy it to the user's host yet.

## Run #157 — adversarial hardening evidence

Run #157 completed the full CodeLearn workflow successfully. The pinned Isolate 2.7 jobs passed on both native architectures (x64 artifact `16367063361`, ARM64 artifact `16366269424`). In addition to the earlier functional checks, both architectures verified:

- A root-owned minimal `/dev` source directory with only `/dev/null`, `/dev/zero`, `/dev/random`, `/dev/urandom` plus the required `/dev/shm` mountpoint. The replacement rule is non-recursive (`dev:norec`), preserving Isolate's private tmpfs `/dev/shm` behavior.
- Sensitive device paths (`kvm`, `fuse`, `sda`, `mem`, `kmsg`, `uinput`, `dri/card0`) absent inside the sandbox, and sandbox user cannot create a forged device node in `/box`.
- Two independent box IDs execute concurrently and clean up independently.
- Sending SIGTERM to the Isolate keeper terminates the parent/child sandbox tree; `cgroup.procs` is empty before cleanup, and `--cleanup` removes both box directory and cgroup.

**Quota is not yet verified.** The default GitHub runner box filesystem reports `quotas have not been enabled for this filesystem`; the harness records `disk-quota-enforcement SKIP` on both architectures, not PASS. Isolate's manual requires a quota-enabled filesystem and notes its quota API was tested on ext filesystems and tmpfs. The Linux kernel documents tmpfs `usrquota` mount support. A follow-up harness change now attempts a disposable tmpfs mount with `usrquota`, then checks actual `EDQUOT` enforcement; it also adds tests for Isolate's default seccomp denials (keyctl, AF_VSOCK, file locks and io_uring). These follow-up changes are uncommitted/unverified at this checkpoint and must not be described as passing until a new CI run completes.

Run #157 full-workflow evidence: [GitHub Actions](https://github.com/khanhkit/CodeLearn/actions/runs/48474435489). E2E artifacts x64 `16367403493`, ARM64 `16368255049`; GCC 9.2.0 artifact `16366209781`; ARM64 backup artifact `16366703292`. Isolate artifact digests: x64 `sha256:358afe6ab6963c0dc1db1efee98ccb5093cfccb35c34c48c62082c8c434f9be2`, ARM64 `sha256:b98ffb6cd0b77b35786d807c44e9d46b55ae94618e0ae9c47446489b7c340481`.

## Run #158 — seccomp pass; quota evidence harness correction required

Run #158 passed the full CodeLearn workflow; the two Isolate jobs are deliberately non-blocking and ended failed only at the quota evidence assertion. On both x64 and ARM64, the new seccomp probe passed: keyctl and io_uring returned the expected `ENOSYS`, AF_VSOCK the expected `EAFNOSUPPORT`, `flock` returned `ENOSYS`, and `fcntl(F_SETLK)` returned `EPERM`. The `/dev`, concurrency and SIGTERM/cgroup cleanup tests remained green.

The disposable tmpfs mounted with `usrquota`, `findmnt` confirmed the option, and `isolate --init --quota=16,16` succeeded. The quota test program's metadata reported `exitcode:0`; in that version, zero was returned only from its `EDQUOT` branch. However, it attempted to print the marker to a stdout file inside the same quota-limited sandbox, and the artifact's `quota.stdout` was empty. The harness therefore failed its marker assertion. This is evidence that the process reached an EDQUOT branch, but it does not distinguish block from inode quota and is not yet a verified quota PASS.

The follow-up harness now runs two independent tests on a fresh tmpfs `usrquota` mount: block quota `16,1024` and inode quota `1024,16`. Each program returns a unique exit code `42` only on `EDQUOT`; the host-side meta file is used for the assertion, avoiding writes to a quota-exhausted stdout file. This correction is uncommitted/unverified at this checkpoint and must pass on both architectures before quota can be marked complete.

Run #158: [full workflow](https://github.com/khanhkit/CodeLearn/actions/runs/48475094839). E2E x64 `16366773609`, ARM64 `16367948162`; GCC `16367233701`; Isolate x64 `16367014276`, ARM64 `16366358908`.

## Run #159 — standard workflow PASS; quota harness shell defect

Run #159 completed the full CodeLearn workflow successfully. Both native Isolate jobs failed in the quota test invocation, before either quota program ran: two command lines ended in two literal backslashes, so Bash passed a backslash as an argument and then attempted to execute `--time=5` as a separate command. This was a harness defect, not an Isolate quota result. The current source fixes those continuations and adds a Python source check that rejects any line with more than one trailing backslash. The separate block/inode quota tests now use metadata `exitcode:42` for EDQUOT and redirect Isolate CLI output to host-side evidence files, avoiding the quota-limited sandbox stdout path. Run #160 must verify these changes on x64 and ARM64.

Run #159 [full workflow](https://github.com/khanhkit/CodeLearn/actions/runs/48475664524) SUCCESS. E2E x64 `16368650002`, ARM64 `16368291330`; GCC `16368081561`; Isolate x64 `16367474969`, ARM64 `16368176455` (quota command did not execute).

## Run #160 — tmpfs block quota proven; CLI assertion corrected

Run #160 passed the full CodeLearn workflow. The Isolate jobs reached the block-quota test on both architectures. The filesystem evidence confirms `usrquota` on `/var/local/lib/isolate` (`rw,relatime,size=65536k,mode=755,inode64,usrquota`). The x64 metadata artifact records `exitcode:42`, `status:RE`, `message:Exited with error status 42`; the test program returns 42 only when its write receives `EDQUOT`. ARM64 reached the same failure/assertion point. This proves block quota enforcement is active on tmpfs.

The harness then failed because it expected the Isolate CLI itself to return 0. Isolate returns 1 when the sandboxed command exits non-zero; the meta file is the authoritative source for the child exit code. The current source now requires CLI `run_rc == 1` plus metadata `exitcode:42` and `status:RE`. This should allow the block test to pass and proceed to the separate inode quota test (`1024,16`). Run #161 must verify both quota types on x64 and ARM64.

Evidence: x64 Isolate artifact `16367392821` (sha256 `7ce2f03e6277333d5ae63fb04d43921516eced91a85b82aa41b3f6cf71fd65c1`), ARM64 `16368955478` (sha256 `3b931297b863c43c24db43a0b0deae3816a98e316a3799c8d37d6e0fb98f8010`). Full workflow [run #160](https://github.com/khanhkit/CodeLearn/actions/runs/48476174775) SUCCESS; E2E x64 `16368034456`, ARM64 `16367298270`; GCC `16369105697`; ARM64 backup `16368092599`.

## Run #161 — complete hardening suite PASS (18/18, zero skips)

Both native x64 and ARM64 Isolate 2.7 jobs completed with `result: PASS`, `passed_checks:18`, `skipped_checks:0`. In addition to the existing C17, network/filesystem, PID, CPU, memory, file-size, `/dev`, seccomp, concurrency and crash cleanup tests, both quota checks passed independently on tmpfs mounted with `usrquota`:

- Block quota: `--quota=16,1024`; the program returned 42 only after a write failed with `EDQUOT`; Isolate metadata recorded `exitcode:42`, `status:RE`.
- Inode quota: `--quota=1024,16`; the program returned 42 only after file creation failed with `EDQUOT`; metadata recorded the same expected exit/status.

Artifacts: x64 `16367253779` (sha256 `cbd9a3660b287490900cd952774db5dc641a9a93df2b82ea381d4606aa7896a6`), ARM64 `16368207580` (sha256 `74027c8b39f69b7ecbd0d9a199821d0da0163d1cbd2b3151441084e88232a58f`). Full workflow [run #161](https://github.com/khanhkit/CodeLearn/actions/runs/48476772689) SUCCESS; E2E x64 `16368741386`, ARM64 `16369500389`; GCC `16368752258`; ARM64 backup `16368632687`.

## CI-only Judge0-compatible Isolate adapter (new, not yet verified)

A minimal Python standard-library adapter now emulates the subset used by CodeLearn: `POST /submissions`, `POST /submissions/batch`, `GET /submissions/batch`, and `/health`. It compiles/runs C17 in a fresh Isolate box, pins compiler flags and environment, enforces CPU/memory/process/file-size/quota limits, maps Isolate metadata to Judge0 status IDs, and always attempts cgroup/box cleanup. Requests are token-authenticated; the HTTP server binds loopback; an in-memory bounded queue accepts at most four active batches and processes each batch in order. A local mocked HTTP-layer test passed auth, single/batch token handling and async polling.

The new native x64/ARM64 CI contract step will verify real Isolate execution, compile/runtime/TLE/output-limit mapping and cleanup. This is **not** app-container E2E and not production-ready: job state is in-memory, the server runs as root in this CI prototype, and independent privilege-boundary review, durable queue/state, app integration and service deployment design remain open.

## Run #162 — Isolate HTTP adapter first submission failure; numeric IDs required

The new CI-only adapter server started, `/health` returned 200, missing auth was rejected with 401, and authenticated `POST /submissions` returned a token. The first submission did not reach Accepted. Inspection of the Isolate 2.7 manual (`isolate.1.txt`, BASIC OPTIONS) shows `--box-id` accepts a numeric ID (default 0); `auto` is not a supported allocator. The adapter's first version incorrectly used `--box-id=auto`, so box initialization failed and the job returned an internal error.

The current source now allocates numeric IDs from the configured `uid_start`/`uid_end` range (starting at 100 to avoid the smoke suite's 0–14 IDs), reserves them under a lock for concurrent batches, and releases them after `--cleanup`. It preserves compile/run metadata and logs stage results for the next CI attempt. Run #163 must validate the real Isolate contract on x64 and ARM64: single accepted submission, ordered batch, compile error, runtime error, CPU timeout, output limit, auth and box/cgroup cleanup.

Run #162 [full workflow](https://github.com/khanhkit/CodeLearn/actions/runs/48477452593) SUCCESS; E2E x64 `16368308497`, ARM64 `16369317125`; GCC `16369077572`; ARM64 backup `16369476911`. Isolate artifacts x64 `16368378076`, ARM64 `16369461446` (18/18 functional checks PASS; adapter contract failed at box-ID allocation).

## Run #163 — real Isolate Judge0 HTTP contract PASS (8/8 each)

The numeric box-ID allocator resolved the Isolate 2.7 initialization issue. Both x64 and ARM64 adapter contract artifacts report `result: PASS`, `count:8`: health, authentication required, single accepted C17 submission with stdin/stdout, ordered two-item batch, compile-error mapping, runtime-error mapping, CPU timeout mapping, and output-limit mapping. The server runs on loopback with an auth token; it accepts asynchronous tokens and polls them through `GET /submissions/batch`; the worker queue is bounded to four active batches. The adapter cleans each Isolate box/cgroup and the smoke script verifies the quota-enabled box root is empty at shutdown.

Evidence: x64 artifact `16368717582` (sha256 `422934aed758e682e9ba0db747a03242020975e3dcff6440dca79e238bd1eec3`), ARM64 artifact `16368834011` (sha256 `e0d3ed49f54911b9dec3be51b742b7c318de30312da0aa83023dfde4bf25a8fa`). Full workflow [run #163](https://github.com/khanhkit/CodeLearn/actions/runs/48477987744) SUCCESS; E2E x64 `16367339668`, ARM64 `16368543108`; GCC `16368098334`; ARM64 backup `16369246373`. This is still **adapter contract E2E only**, not CodeLearn app-container E2E; the app E2E lane still uses the Room adapter. The server runs as root in CI and stores job state in memory; production requires an independent privilege-boundary review, durable job state/queue, mTLS or equivalent service authentication, and an app-to-host-adapter integration lane.

## Run #170 — host-level Isolate integrated into the real app E2E

[Run #170](https://github.com/khanhkit/CodeLearn/actions/runs/48487037442) passed the complete workflow on native x64 and ARM64. Both live app/browser jobs passed **25/25** checks using the supported CodeLearn Docker image and a host-level Isolate 2.7 adapter. Both Isolate jobs passed **18/18 sandbox hardening checks + 8/8 Judge0 HTTP contract checks**. The app reaches the host adapter only through the ephemeral private Docker bridge and sends `X-Auth-Token`. The adapter is a non-root systemd service running as the runner UID with primary group `isolate`, bounded by CPU/memory/task limits. Only the root-owned setuid Isolate executable is privileged. The app container remains non-root, read-only, capability-free and has no host mounts or Docker socket.

The live E2E verifies C17 compile/Run/Submit, weighted grading, compile/runtime errors, CPU timeout, cgroup OOM at 128 MiB, output/file-size and PID caps, filesystem/network isolation, Chromium learner flow, PostgreSQL persistence across app-container restart, and fail-closed behavior after the host adapter service is stopped. The standalone adapter contract also passes health/auth, single accepted submission, ordered batch, compile/runtime/TLE/output-limit mappings, and cleanup. Evidence artifacts: E2E x64 `16373460276`, ARM64 `16372034544`; Isolate x64 `16372382633`, ARM64 `16371454644`; official GCC 9.2.0 `16372934872`; ARM64 backup `16373213318`; ARM64 SBOM `16373360591`.

This is CI-only evidence, not production approval. The adapter's job/token state is in memory and the HTTP service is not production mTLS/TLS hardened. Independent setuid/cgroup/mount/seccomp review, durable queue/recovery, production authentication/transport, target-host operations and disaster recovery remain open. No Docker host, tunnel, DNS, registry or production setting was changed. The former Room runner was removed from the active workflow and its unused adapter/Dockerfile have been deleted.


## Run #175 — dedicated account, private service root and cgroup cleanup verified

[Run #175](https://github.com/khanhkit/CodeLearn/actions/runs/48491758871) completed the full workflow successfully. On both x64 and ARM64, the live app/browser E2E passed 25/25; the Isolate sandbox suite passed 18/18; the Judge0 HTTP contract passed 8/8; and five adapter lifecycle unit tests passed. The standalone adapter now runs under a transient systemd unit and cleanup stops the entire service cgroup, avoiding the `sudo setpriv` wrapper wait that hung after all assertions passed in run #174. Evidence: E2E x64 `16375451445`, ARM64 `16375665396`; Isolate x64 `16374882337`, ARM64 `16375700741`.

## Adapter job-state durability — run #177 verified

The previous adapter stored Judge0 tokens and results only in the process-local `JOBS` dictionary. A systemd restart therefore made a completed token disappear, even though CodeLearn's PostgreSQL `execution_jobs` row retained the provider token. The follow-up adds a Python-standard-library SQLite journal at `/var/lib/codelearn-isolate/state/jobs.sqlite3`, separate from disposable Isolate metadata. The state directory is created as `codelearn-isolate:isolate` mode 0700; the database is mode 0600, rejects symlink paths and shared/wrong-owner directories/files, and commits with `synchronous=FULL` / rollback on failure.

Completed token/status/result records are restored when the adapter starts. A persisted `QUEUED` or `RUNNING` record is converted to `SYSTEM_ERROR`-class Judge0 status 13 with `RUNNER_RESTARTED_OUTCOME_UNKNOWN`; it is never automatically replayed, avoiding duplicate code execution when the previous outcome is ambiguous. Expired completed records are pruned from memory and disk. If state persistence fails during a batch, the adapter fails that token closed and releases its concurrency slot. Source code is not duplicated into the adapter journal; immutable source snapshots remain in CodeLearn PostgreSQL.

Twelve stdlib unit tests were added for completed-result restoration, interrupted-job conversion, path/permission checks, retention and disk-failure slot release. Run #177 then passed the transient-systemd stop/relaunch smoke on native x64 and ARM64: a completed C17 result remained fetchable by its original token after a fresh process opened the same SQLite journal. This is durable result recovery, not yet a durable distributed queue, worker lease, heartbeat or automatic retry system.

The latest verified baseline is [run #178](https://github.com/khanhkit/CodeLearn/actions/runs/48554596267): full workflow SUCCESS, app/browser 25/25, sandbox 18/18, HTTP adapter contract 8/8 and eighteen adapter state/reconciliation tests on both architectures. Run #177 verified process-restart recovery. Artifacts: E2E x64 `16410331582`, ARM64 `16409386988`; Isolate x64 `16410985195`, ARM64 `16408699760`.

## Startup reconciliation of stale Isolate box directories — run #178 verified

A service can be stopped after an execution process is interrupted. The adapter's durable journal already marks queued/running tokens `RUNNER_RESTARTED_OUTCOME_UNKNOWN`, but a stale Isolate box directory could remain in the tmpfs box root and its numeric ID would be forgotten when the process-local reservation set resets. The new startup path scans only the dedicated Isolate box root before accepting requests. Numeric IDs within the configured adapter range are cleaned with `isolate --cleanup --cg`; a failed cleanup, a remaining box directory, an out-of-range ID, symlink or unexpected non-numeric entry aborts startup. `cleanup_box` now verifies that the box directory is actually gone before releasing the ID.

Run #178 passed the stale-directory reconciliation path and eighteen unit tests on native x64 and ARM64. The host smoke still proves completed token recovery after adapter restart.

## Cgroup-only orphan recovery from Isolate lock records — pending run #179

Isolate's cleanup order removes the box directory before removing its cgroup and truncating the per-box lock record. If cleanup is interrupted in that window, the directory is absent but the non-empty lock file remains; scanning only the box root would miss the orphan cgroup. The adapter now parses `lock_root` from the pinned Isolate config, requires the box/lock roots to be root-owned and not group/world-writable, validates lock files with `lstat`, ignores already-truncated lock files (including old IDs used by low-level Isolate tests), and runs `isolate --cleanup --cg` for non-empty in-range records. Successful cleanup requires both the box directory to be absent and the lock record to be truncated.

The host smoke now creates a sandbox as `codelearn-isolate`, removes only its box directory to simulate interrupted cleanup, confirms its cgroup and lock record remain, restarts the adapter, and asserts that startup removes the cgroup and truncates the lock file while preserving a previously completed token. Twenty-five local stdlib tests pass, including cgroup-only orphan simulation, empty out-of-range lock handling, symlink rejection and root-directory permission checks. This additional integration is pending native x64/ARM64 run #179.

## Earlier least-privilege findings — resolved in runs #174–#176

Run #170's non-root adapter still used the GitHub `runner` account, which has passwordless sudo. Non-root alone was therefore insufficient against adapter-process compromise. The next hardening change creates a dedicated `codelearn-isolate` system user with no home, nologin shell, no sudoers rule, primary group `isolate`, and no supplementary groups. The systemd unit explicitly clears supplementary groups, sets `NoNewPrivileges=no` only because the Isolate executable is setuid, and uses a restrictive umask. The adapter checks its UID/GID/group list at startup. Run #172 found that the dedicated account correctly cannot traverse `/home/runner`; the current follow-up moves the adapter executable, minimal device directory, working directory and private metadata under `/var/lib/codelearn-isolate`. CI evidence remains under `RUNNER_TEMP` and is copied out only after the service stops. Run #174 verified the dedicated account and `/var/lib` layout on both architectures: app E2E 25/25, sandbox 18/18 and standalone adapter contract 8/8. The workflow was cancelled because the old smoke cleanup waited indefinitely on a `sudo setpriv` launcher after all assertions passed. Runs #175–#178 subsequently verified the transient systemd service cleanup, host-level app integration, durable result recovery and stale box-directory reconciliation on native x64/ARM64. The earlier cancellation was a cleanup-harness issue, not a failed sandbox assertion.

The adapter also derives box-ID bounds from configured `num_boxes`, keeps an ID reserved if Isolate cleanup fails, catches unexpected errors per submission so a batch is not stranded, treats metadata-directory errors as system failures, and caps completed tokens at 1,000 with a 10-minute retention window. The new SQLite journal and restart recovery are documented above; a production worker still needs durable queue/lease orchestration and independent operational/security review.

Runs #174–#176 subsequently verified the dedicated service account, `/var/lib` service layout, standalone contract, app-container integration and cleanup on native x64/ARM64. This resolved the CI integration/identity findings only; it did not constitute independent production security approval.

## Prototype plan (GitHub Actions only)

Run on native `ubuntu-24.04` and `ubuntu-24.04-arm` hosted VMs. Do not run the experiment inside the CodeLearn Docker container and do not install anything on the user's OCI host.

1. Fetch Isolate tag `v2.7` and assert the exact commit above.
2. Build from source on each native architecture. This avoids relying on the upstream README's still-experimental ARM64 package note; upstream NEWS records Debian Trixie packages for amd64 and arm64, but source-build verification is more direct for this experiment.
3. Install the binary, config and systemd units on the ephemeral runner; configure an isolated UID/GID range, start `isolate.service`, and verify cgroup v2 delegation and swap state.
4. Set `MemorySwapMax=0` on the Isolate systemd slice and prove the sandbox subtree inherits the no-swap boundary without changing host swap; then compile and run a deterministic C17 program inside Isolate; record architecture, compiler, image/host, limits and metadata.
5. Exercise wall/CPU timeout, memory cgroup OOM, process cap, output/file-size cap, read-only filesystem boundaries, no-network behavior, abnormal-exit cleanup and two concurrent unique box IDs.
6. Verify that every run cleans its box and cgroup, and test the 2.7 repeated-run memory-accounting caveat explicitly.
7. Only if the low-level tests pass, implement a minimal Judge0-compatible HTTP adapter around Isolate and run the existing CodeLearn API/browser E2E suite against it.
8. Obtain an independent security review before considering it a production provider. Keep Run/Submit fail-closed until then.

## Alternative: separate x86_64 OCI worker for official Judge0

If Isolate fails its native ARM64 prototype, the fallback is a dedicated x86_64 VM running the upstream-supported Judge0 CE/cgroup-v1 stack, isolated from the ARM64 app host over a private network (WireGuard or equivalent). Do not expose the worker publicly.

OCI's published E4 Flex compute rates are `$0.032765` per OCPU-hour and `$0.0019659` per GB-hour. A not-yet-validated 2 OCPU / 4 GB shape would be approximately `$0.0733936/hour`, or `$53.58/month` at 730 hours, before boot volume, IP and network charges. A third-party region catalog lists VM.Standard.E4.Flex in Singapore, but actual capacity and availability must be checked in the user's tenancy at provisioning time.

Sources:
- Oracle APAC pricing: https://www.oracle.com/apac/cloud/iaas-paas/
- Singapore shape availability (third-party catalog; tenancy availability can differ): https://northflank.com/cloud/oci/instances/VM.Standard.E4.Flex

## Decision

Isolate 2.7 now passes the native x64/ARM64 CI app-integration path and is the preferred production-boundary candidate. It remains unapproved until independent privilege-boundary review, durable queue/authentication design and target-host validation pass. Keep official Judge0 CE on a separate x86_64/cgroup-v1 VM as a fallback if Isolate review fails. Neither option is deployed; the CI adapter remains test-only.
