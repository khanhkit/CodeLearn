# CodeLearn autopilot checkpoint 0040

Date: 2026-12-10
Repository: `khanhkit/CodeLearn`
PR: #1, `poc/initial-implementation` → `main`, Draft/Open
Latest verified PR/code head: `3d84955c83ef580b68d9ddde9171392756c55029` (run #163 full workflow SUCCESS; Isolate 18/18 + adapter 8/8 PASS on x64 + ARM64).

## Latest verified state

GitHub Actions [run #162](https://github.com/khanhkit/CodeLearn/actions/runs/48477452593) completed **SUCCESS** on PR/code head `2cb2131`. Standard workflow jobs all passed. Isolate full hardening suite passed 18/18 with zero skips on both architectures. The new adapter passed health/auth but failed its first submission because `--box-id=auto` is unsupported; the local fix allocates numeric IDs from the configured range.

- Native x64 and ARM64 application suites: PASS.
- Native x64 live Docker/browser E2E: **25/25 PASS**; artifact `16368308497`.
- Native ARM64 live Docker/browser E2E: **25/25 PASS**; artifact `16369317125`.
- Official Judge0 GCC 9.2.0 compiler compatibility: both draft candidates 12/12 PASS; artifact `16369077572`.
- Compiler image: `linux/amd64`, digest `sha256:c671c01c15fc125adb7d1634986a7e862767687bede532de85c3751fe7668c31`.
- CodeQL: PASS.
- Native ARM64 Docker build, SBOM, Trivy scan, Compose validation, runtime smoke and fixed HIGH/CRITICAL vulnerability policy: PASS.
- Encrypted database backup/restore under a 3 GiB no-swap ARM64 cgroup: PASS.
- Optional Distroless candidate: skipped by design.

Run #145 had failed only in the ARM64 PID E2E fixture because `usleep()` was not declared under strict C17. The fixture now uses `_POSIX_C_SOURCE=200809L` and `nanosleep()`; run #146 proves the fix on native ARM64. Run #144's earlier official compiler test failure was caused by the test container's `/tmp` tmpfs lacking `exec`; the workflow now explicitly enables it.

## Current changes in progress

Run #162 completed the full workflow successfully. Isolate reported 18/18 checks, zero skips on x64 and ARM64, including block and inode quota EDQUOT. The new CI-only Judge0 adapter contract now passes on x64 + ARM64 (8/8 each): single accepted C17, batch order, compile/runtime error mapping, CPU timeout, output limit, auth and cleanup. Numeric box IDs are allocated from the configured UID range. Full run #163 still has standard ARM64/browser and image jobs completing; the adapter is not yet integrated with the CodeLearn app container.

## Run #149 — per-slice swap and Isolate CLI correction

- Native x64 and ARM64 both passed Isolate 2.7 build/install, `isolate.service`, cgroup-v2 controllers and `MemorySwapMax=0` on `isolate.slice`; host-wide swap was not disabled.
- Functional smoke did not start because the harness used `isolate --cg ... --init`; Isolate requires the action first (`isolate --init --cg ...`). Corrected all init/run/cleanup invocations in the working tree.
- Run #149 standard application, browser, Docker E2E, CodeQL, backup/restore, ARM64 image scan and official GCC 9.2.0 jobs all passed; overall workflow conclusion SUCCESS. Live E2E artifacts: x64 `16361720464`, ARM64 `16360554284`.
- Isolate remains non-blocking and not production-approved. Run #151 completed the corrected file-size evidence, cleanup and full functional suite on both architectures (see run #151 section below).

## Run #150 — Isolate functional boundary evidence

- Both x64 and ARM64 passed C17 compilation inside Isolate, program execution, no outbound network, unreadable `/etc/shadow`, process cap, CPU timeout (`status:TO`) and cgroup memory OOM (`cg-oom-killed:1`). Per-slice `MemorySwapMax=0` also passed; host swap remained enabled.
- File-size limit generated `SIGXFSZ` (`exitsig:25`, `status:SG`) on both architectures. The harness marked it failed because the unprivileged runner could not test/stat the root-owned sandbox output file; this is an evidence-collection bug, not a limit failure. The collector now uses `sudo test` and `sudo stat`, and asserts the expected signal plus a file size no greater than 64 KiB.
- Evidence artifacts: x64 `16361606282`, ARM64 `16361137543`. Run #151 must verify the corrected file-size evidence and full Isolate job success.

## Run #151 — Isolate 2.7 full functional suite PASS

- Both x64 and ARM64 Isolate jobs completed successfully; artifacts `16361598796` and `16361239946`.
- All checks passed on both: cgroup-v2/systemd, per-slice no-swap, C17 compile/run, network egress blocked, `/etc/shadow` unreadable, PID cap, CPU timeout, cgroup OOM, exact 65,536-byte file-size cap (`SIGXFSZ`) and cleanup.
- The application host's swap was not globally disabled; `MemorySwapMax=0` is scoped to `isolate.slice`.
- Isolate is now a viable experimental host-level sandbox candidate, not production-approved. Remaining: default `/dev` device policy, concurrency, abnormal cleanup, disk quotas/output caps, independent setuid/seccomp/mount/namespace review, and adapter integration. Do not deploy to the user's Docker host.

## Run #157 — Isolate adversarial hardening PASS

- Native x64 and ARM64 both passed minimal `/dev` allowlist, sensitive device denial, two concurrent boxes, SIGTERM process-tree termination, empty `cgroup.procs` and box/cgroup cleanup.
- Artifacts: x64 `16367063361` (sha256 `358afe6ab6963c0dc1db1efee98ccb5093cfccb35c34c48c62082c8c434f9be2`), ARM64 `16366269424` (sha256 `b98ffb6cd0b77b35786d807c44e9d46b55ae94618e0ae9c47446489b7c340481`).
- Disk quota was SKIP on both because the hosted runner filesystem has no quota enabled. The current uncommitted script adds tmpfs `usrquota` and seccomp tests; it still needs CI verification.

## Run #158 — full workflow SUCCESS; quota harness requires correction

- Full workflow: [run #158](https://github.com/khanhkit/CodeLearn/actions/runs/48475094839) SUCCESS. The non-blocking Isolate jobs failed only at the quota marker assertion; all standard app/E2E/compiler/CodeQL/backup/ARM64 image jobs passed.
- Isolate seccomp probes passed on x64 + ARM64: keyctl/io_uring `ENOSYS`, AF_VSOCK `EAFNOSUPPORT`, flock `ENOSYS`, fcntl file lock `EPERM`.
- tmpfs mount showed `usrquota`, and `isolate --init --quota=16,16` succeeded. The test's metadata exitcode was 0 (its EDQUOT branch), but stdout marker was not persisted because stdout was on the quota-limited box. Do not count quota as verified.
- Current uncommitted follow-up separates block quota `16,1024` and inode quota `1024,16`, and asserts metadata `exitcode:42` on EDQUOT instead of reading stdout. It needs native x64 + ARM64 CI verification.
- Artifacts: E2E x64 `16366773609`, ARM64 `16367948162`; GCC `16367233701`; ARM64 backup `16367499305`; Isolate x64 `16367014276`, ARM64 `16366358908`.

## Run #159 — full workflow SUCCESS; Isolate quota command did not execute

- Full workflow [run #159](https://github.com/khanhkit/CodeLearn/actions/runs/48475664524) completed SUCCESS. All standard app, browser, Docker E2E, GCC, CodeQL, backup/restore and ARM64 image jobs passed.
- Isolate x64/ARM64 jobs failed at the quota command invocation because two lines ended in doubled backslashes; the shell executed `--time=5` as a separate command. No block/inode quota result was obtained.
- The current local source fixes the two continuations and adds a Python guard that rejects multiple trailing backslashes. The new tests check block and inode quotas independently via `exitcode:42` on EDQUOT. Run #160 must verify this on both architectures.
- Artifacts: E2E x64 `16368650002`, ARM64 `16368291330`; GCC `16368081561`; ARM64 backup `16367926786`; Isolate x64 `16367474969`, ARM64 `16368176455`.

## Run #160 — block quota proof on both architectures

- Full workflow [run #160](https://github.com/khanhkit/CodeLearn/actions/runs/48476174775) completed SUCCESS. All standard app/E2E/compiler/CodeQL/backup/ARM64 image jobs passed.
- The tmpfs mount has `usrquota`; both x64 and ARM64 reached the block-quota `EDQUOT` branch. x64 metadata: `exitcode:42`, `status:RE`, `message:Exited with error status 42` (artifact `16367392821`, sha256 `7ce2f03e6277333d5ae63fb04d43921516eced91a85b82aa41b3f6cf71fd65c1`). ARM64 artifact `16368955478`.
- The harness incorrectly expected Isolate CLI exit 0. Isolate returns 1 for non-zero sandbox exits. Current uncommitted fix requires `run_rc == 1`, `exitcode:42`, and `status:RE`, then proceeds to the inode quota test. Run #161 must verify block + inode quotas.
- E2E x64 `16368034456`, ARM64 `16367298270`; GCC `16369105697`; ARM64 backup `16368092599`.

## Production readiness — still NOT READY

The successful CI run proves the CodeLearn app, CI-only Room cgroup-v2 adapter, and GCC 9.2.0 compiler compatibility. It does **not** prove a production Judge0 CE worker is safe or deployed.

Outstanding gates:

1. No dedicated production Judge0 CE worker. Official CE v1.13.1 is linux/amd64 and its upstream deployment expects cgroup v1; the user's ARM64/cgroup-v2 app host needs a separate compatible x86_64 worker or a different independently reviewed sandbox.
2. Room remains CI-only; do not expose it as a production service.
3. The two complete tasks remain unpublished pending source rights/attribution, language/content review and independent reference/testcase review.
4. No off-host backup/key-custody/retention drill on target storage.
5. No Cloudflare Tunnel/DNS/Access policy configured or validated.
6. Privacy/consent/deletion and child-safeguarding controls are incomplete; synthetic accounts only.
7. No target-host Docker deployment, persistent target volume, DNS or tunnel was created. Run/Submit remains fail-closed unless a dedicated production provider is independently validated and explicitly enabled.

The KitControl ext4 filesystem was below the user's 10% SafeDiskCleanup threshold at the last observation. Do not run local Docker builds/pulls or create volumes until a fresh safe audit clears the threshold.

## Estimate and next work

- First private graded pilot: approximately **7–12 working days** if a compatible x86_64/cgroup-v1 worker is available and content review is timely.
- If a worker must be provisioned or the sandbox design changes: approximately **2–3 weeks**.
## Run #148 — Isolate 2.7 native setup

- Both native x64 and ARM64 GitHub-hosted VMs built pinned Isolate 2.7 commit `8f185bb37f3f23e29b33b0c7727c91c13429abe3` and installed the setuid binary.
- `isolate.service` started; cgroup v2 root, cpuset, CPU, pids and memory controllers passed setup checks.
- `isolate-check-environment` returned nonzero only for shared-runner tuning (SMT, CPU governor/turbo, ASLR, THP and core-dump handling). These are informational for this prototype; no kernel/security setting was changed. The next workflow revision records these warnings and continues to functional tests.
- The Isolate job is explicitly non-blocking and is not a production provider.

- Next immediate task: commit and run the corrected tmpfs quota assertion on native x64/ARM64, verifying both block and inode EDQUOT. If both pass, continue independent setuid/seccomp/mount review and design the dedicated host-level worker adapter. The research and test plan is `docs/research/2026-12-10-isolate-v2-production-sandbox-research.md`. Do not deploy to the user's Docker host before all gates are closed.
