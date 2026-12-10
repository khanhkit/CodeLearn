# CodeLearn autopilot checkpoint 0041 — host Isolate app integration

Date: 2026-12-10 (ICT)

## Verified baseline

- Repository: `khanhkit/CodeLearn`, branch `poc/initial-implementation`.
- Latest verified remote head before this change: `ba43c38c3507a3c92d66e535e75a26243f6ae448`.
- PR #1 remains Draft/Open; latest full workflow run #166 succeeded: https://github.com/khanhkit/CodeLearn/actions/runs/48478449811.
- Run #166 passed native x64 + ARM64 application and browser/container checks, official GCC 9.2.0 compatibility, CodeQL, backup/restore, ARM64 image build/scan, Isolate hardening and standalone Isolate Judge0 HTTP adapter contract.
- The verified live app E2E in run #166 still used the Room runner container. The Isolate adapter had only a separate host-level contract test; app-to-host adapter integration was not yet proven.
- Isolate hardening run #161 had 18/18 checks and zero skips on each architecture, including separate block and inode EDQUOT enforcement. Run #163 had 8/8 HTTP contract checks on each architecture.

## Current uncommitted change

Replace the Room container in both live Docker E2E jobs with the host-level Isolate 2.7 adapter. Isolate is installed on the ephemeral GitHub runner VM; the app remains in the existing non-root/read-only/capability-free Docker container. The adapter runs as the runner user with primary group `isolate`, and only the root-owned setuid Isolate executable is privileged. The adapter binds to the private Docker bridge gateway and requires a CI-only `JUDGE0_TOKEN`.

Files changed:
- `.github/workflows/code-practice-poc.yml`
- `implementation/poc/tools/ci/isolate-host-runner.sh` (new setup/start/stop helper)
- `implementation/poc/tools/ci/judge0-isolate-adapter.py` (reject root, require isolate group/setuid binary, token and private bind address)
- `implementation/poc/tools/test-live-e2e.ts` (stop systemd host adapter for fail-closed outage test)
- `implementation/poc/apps/api/src/app.ts` and `implementation/poc/tests/rate-limit.test.ts` (fixed-window request accounting; prevent the 2-poll limiter from extending itself on every poll)
- `implementation/poc/tools/ci/isolate-adapter-smoke.sh` (launch standalone adapter as runner user with primary group `isolate`)
- `implementation/poc/tools/ci/README.md`
- `implementation/poc/README.md`
- `docs/2026-12-09-private-beta-readiness.md`
- `docs/research/2026-12-10-isolate-v2-production-sandbox-research.md`

## Local validation

- `bash -n tools/ci/isolate-host-runner.sh`: PASS.
- Python compile for `judge0-isolate-adapter.py`: PASS.
- TypeScript `tsc --noEmit`: PASS.
- Production frontend/API build: PASS.
- `npm test`: 34/34 PASS after adding the fixed-window poll-rate regression test.
- `npm run content:validate`: PASS (2 draft records, 24 testcases, all weighted rubrics valid; still unpublished).
- `actionlint .github/workflows/code-practice-poc.yml`: PASS.
- `git diff --check`: PASS.
- Local draft GCC verifier was not run successfully because GCC is not available in the KitMCP workspace; the pinned native CI compiler lane remains authoritative.

## Run #167 first-attempt finding

GitHub Actions run #167 started on commit `0f4c61691012550b2c9f9d9d3b1cc121c61cc638`. The native ARM64 E2E setup failed before Docker image build: `sudo install -d` created the parent workspace under root ownership, then the runner user could not create its evidence directory. This is a bootstrap ownership bug, not an Isolate, app or adapter runtime failure. The x64 job was still running when this checkpoint was updated.

Correction: commit `f486fa4` explicitly creates/chowns the workspace and evidence directory to the runner account before creating the root-owned minimal device directory.

Run #168 then exercised the host adapter successfully on x64: it bound to `172.18.0.1:2358` as non-root `runner`, and real C compilation/execution plus initial E2E cases ran. The x64 live E2E then hit `RATE_LIMIT` while polling the longer Isolate timeout case. The separate ARM64 Isolate contract job also failed because its smoke script still launched the adapter as root after the new non-root guard. Both x64 and ARM64 app E2E jobs in run #168 failed at the same poll-limit defect. The standalone Isolate smoke failed before adapter startup because `sudo -u runner -g isolate` prompted for a password; GitHub's runner sudo policy allows root commands but not arbitrary target-user switches.

Correction now in the follow-up worktree: use root-authorized `setpriv` to drop to the current runner UID and the `isolate` primary GID without requiring a sudo target-user rule. The adapter process itself remains non-root and verifies its UID/GID and the Isolate setuid file.

Corrections now in the follow-up worktree: run the standalone adapter smoke as the runner account with primary group `isolate`; fix the API rate limiter so a request increments the count inside the original fixed window instead of extending the window on every request; add a regression test for a two-poll fixed window. These fixes require a fresh native x64/ARM64 workflow before the app integration is considered verified.

## Required next proof

1. Inspect final diff and ensure both x64/ARM64 E2E jobs set the bridge gateway, start the non-root systemd adapter, pass token to app, stop service for outage test, and always unmount/cleanup.
2. Push to `poc/initial-implementation`; run full GitHub Actions.
3. Require 25/25 live app/browser checks on both architectures with the report identifying `Isolate 2.7 host-level cgroup-v2 sandbox`; verify compile/run/submit, OOM/output/PID, network/filesystem, browser flow, app restart and fail-closed outage.
4. If setup or live E2E fails, fix the host service/bridge/setuid boundary and rerun. Do not fall back silently to Room or claim Isolate integration.
5. Keep production execution disabled and do not deploy to the user's Docker host. Independent privilege-boundary review, durable job queue, production operations, privacy/safeguarding, content rights/review and backup/restore remain open.

No Docker host, volume, Cloudflare tunnel, DNS, registry or production setting was changed.
