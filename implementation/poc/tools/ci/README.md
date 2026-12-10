# CI execution and container harnesses

The owner-only GitHub Actions workflow exercises the supported CodeLearn runtime image against a disposable, host-level IOI Isolate 2.7 runner. The Isolate runner is installed directly on the ephemeral Ubuntu VM, not inside Docker. The CodeLearn application remains in its normal non-root, read-only Docker container.

- `isolate-host-runner.sh setup|start|stop` installs the pinned Isolate commit, configures cgroup v2 and the `isolate.slice` no-swap boundary, creates a minimal `/dev` allowlist, mounts a disposable tmpfs `usrquota` box root, and manages the adapter as an unprivileged systemd service.
- `test-isolate-adapter-unit.py` checks cleanup-ID quarantine, completed-job retention, queue-capacity release and per-item exception handling using only the Python standard library.
- `judge0-isolate-adapter.py` implements only the Judge0 HTTP endpoints used by CodeLearn. It accepts C17 only, uses fixed compiler and resource policy, allocates numeric Isolate box IDs, enforces a four-batch concurrency limit, and cleans each box after execution.
- The adapter is being hardened to run as the dedicated `codelearn-isolate` system account, with primary group `isolate`, no home, no sudo rule and no supplementary groups (in particular, no inherited `docker` group); this identity change is pending run #172 CI verification. The only privileged executable is the root-owned, setuid Isolate binary. The adapter requires a non-empty token and binds only to loopback or a private address; the Docker E2E binds it to the private bridge gateway and sends `X-Auth-Token` from the app container.
- The app container receives no Docker socket, host filesystem mounts, capabilities or privilege escalation. It reaches the host adapter only through the ephemeral private bridge; no public port is published for the adapter.
- The live E2E covers C17 compile/run/submit, hidden-case grading, timeout, memory/output/PID limits, filesystem/network isolation, Chromium learner flow, PostgreSQL persistence, app restart, and fail-closed behavior when the host adapter is stopped.
- The independent Isolate prototype job separately verifies setuid installation, cgroup-v2 resource controls, seccomp, `/dev` allowlist, block/inode quota enforcement, concurrent boxes, crash cleanup and the Judge0 HTTP contract on native x64 and ARM64.

This is CI-only evidence, not a production service or production security approval. Run #170 passed the host-adapter app-container integration on native x64 and ARM64: 25/25 live app/browser checks, 18/18 sandbox checks and 8/8 adapter contract checks per architecture. Keep `JUDGE0_EXECUTION_ENABLED=false` in every non-CI deployment. No target-host deployment is performed by these workflows.

The former Room runner adapter and Dockerfile have been retired; the workflow has a single host-level Isolate path.
