# CodeLearn autopilot checkpoint 0044 — durable adapter result journal

Date: 2026-12-10 (ICT)

## Verified baseline

- Repository: `khanhkit/CodeLearn`, branch `poc/initial-implementation`.
- Baseline code head: `2bd824addebd43a2e513d46daefb66b342f1076f`.
- PR #1 remains Draft/Open; `main` unchanged; no deployment.
- GitHub Actions [run #176](https://github.com/khanhkit/CodeLearn/actions/runs/48492647970) completed SUCCESS.
- Native x64 + ARM64 app/browser E2E: 25/25 each. Artifacts `16374813300` / `16375921070`.
- Native x64 + ARM64 Isolate hardening: 18/18 each; adapter HTTP contract 8/8 each. Artifacts `16374513561` / `16374194760`.
- Run #176 also passed app suites, strict C17/GCC compatibility, CodeQL, encrypted backup/restore, native ARM64 Docker build/scan/smoke.

## Implemented locally; pending CI #177

- Added SQLite token/status/result journal to the CI-only host adapter, using stdlib only.
- Journal path: `/var/lib/codelearn-isolate/state/jobs.sqlite3`, separate from disposable sandbox metadata.
- State directory owner/mode: `codelearn-isolate:isolate`, 0700. Database file: 0600. Symlink, non-regular, wrong-owner and group/world-accessible paths fail closed.
- SQLite uses DELETE journal mode, `synchronous=FULL`, bounded connection timeout and explicit commit/rollback.
- Completed results survive adapter process restart. Persisted QUEUED/RUNNING jobs become status 13 `RUNNER_RESTARTED_OUTCOME_UNKNOWN`; they are not automatically replayed.
- Persistence failure maps to `JOB_STATE_PERSISTENCE_FAILED` and does not strand a concurrency slot.
- Host setup and smoke scripts create a separate persistent state directory. Smoke now runs a C17 submission, stops the transient systemd service, starts a new process against the same SQLite file, and fetches the original token/result.
- Local verification: 12/12 Python stdlib unit tests PASS; Python compile, shell syntax and `git diff --check` PASS.

## Remaining verification

- The systemd process-restart smoke is not yet run on native x64/ARM64. Do not claim durable restart recovery verified until CI #177 passes.
- This is a durable adapter result journal, not a complete persistent worker queue: no durable lease, heartbeat, distributed dispatch, safe retry policy or automatic requeue exists.
- Independent review of Isolate setuid/cgroup/mount/seccomp boundary remains mandatory.
- Production transport/authentication, firewall/egress, monitoring/audit, off-host DR, source rights/content review and privacy/safeguarding remain open.
- Production `JUDGE0_EXECUTION_ENABLED=false`; no target Docker deployment, tunnel, DNS or registry action.
- Do not run local Docker build/pull/volume creation until a fresh KitControl SafeDiskCleanup audit clears the user's 10% ext4 threshold.

## Next action

Run the changed adapter smoke on native x64 and ARM64 through GitHub Actions. If the restart proof passes, add explicit interrupted-job restart verification (status 13, no replay), update readiness gates, then continue independent privilege-boundary review and design the production worker lease/queue boundary.
