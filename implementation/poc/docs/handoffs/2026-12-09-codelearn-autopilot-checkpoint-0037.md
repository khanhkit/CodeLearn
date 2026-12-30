# CodeLearn autopilot checkpoint 0037

**Date:** 2026-12-09  
**Project:** CodePracticePlatform / CodeLearn  
**GitHub:** `khanhkit/CodeLearn`  
**PR:** [#1](https://github.com/khanhkit/CodeLearn/pull/1) — Draft/Open, not merged  
**Branch:** `poc/initial-implementation`  
**Head:** `64c6936e17b713dee21351768684b9dd3ada774f`

## User direction

Do not deploy to the user's Docker host until CodeLearn is ready to use. First prove the end-to-end flow on GitHub Actions. This checkpoint follows that direction: all Docker work below runs on disposable GitHub-hosted runners only. No target-host deployment, tunnel, DNS or persistent target-host resource was created.

## Verified CI results

### Run #119 — API E2E

- [GitHub Actions run #119](https://github.com/khanhkit/CodeLearn/actions/runs/48358424888): **SUCCESS**.
- Live HTTP API E2E: 19/19 checks passed.
- Real Fastify process + temporary embedded PostgreSQL + Room cgroup-v2 sandbox adapter.
- Verified C17 accepted/wrong/compile-error/timeout, weighted scoring, hidden-test privacy, file/network isolation, cross-account denial and process restart persistence.

### Run #121 — production Docker image + browser E2E

- [GitHub Actions run #121](https://github.com/khanhkit/CodeLearn/actions/runs/48360081639).
- `Container + browser E2E`: **SUCCESS**.
- Evidence artifact: `codelearn-live-container-browser-e2e`, SHA-256 `b5000d12b46341ed2ffe535cfbffb3d8dbcf692c4ae5efdec20ca98be36cff27`.
- **20/20 checks passed** against the supported CodeLearn production Docker runtime image running inside GitHub Actions:
  1. App health, PostgreSQL and execution opt-in.
  2. Owner admin authentication.
  3. Synthetic fixture import and publication through the real publication gate.
  4. Public catalogue does not expose hidden test data.
  5. Learner registration and persisted session.
  6. Learner role/session resolution.
  7. Draft persistence with revision CAS.
  8. C17 compilation and execution against all hidden synthetic testcases.
  9. Weighted 100/100 score.
  10. Accepted progress persistence.
  11. Wrong Answer with partial score.
  12. Compile Error classification.
  13. Sandbox cannot read host `/etc/passwd` or access an external network address.
  14. Infinite loop stopped by CPU/wall-time limit.
  15. Cross-account attempt access denied.
  16. Owner-only hash-addressed source snapshot.
  17. No private testcase identifiers/expected outputs in learner result.
  18. Real Chromium login → catalogue → Run → Submit/Accepted → progress → reload/resume.
  19. Session and draft survive an actual Docker app-container restart.
  20. Accepted progress survives the app-container restart.
- App container: non-root `node`, read-only root filesystem, dropped capabilities, no-new-privileges, bounded resources, temporary named `/data` volume.
- Runner container: separate internal Docker network, no Docker socket, not privileged; Room gets `SYS_ADMIN` and the AppArmor exception required for cgroup-v2 sandboxing. Host port for the app is loopback-only.
- CI cleanup removed app/runner containers, network and volume after the job.

**The entire Run #121 workflow completed SUCCESS**, including CodeQL, x64, native ARM64 and browser, backup/restore, and ARM64 image scan/smoke.

## Important boundary

The runner is built from Room commit `f33d00704c48774e88d1da9a9112f3b36938d846` and implements only the Judge0 HTTP subset used by CodeLearn. It executes real C inside a cgroup-v2 sandbox; it is **not Judge0 CE** and does not prove the production Judge0 CE worker or its security configuration.

The synthetic CI exercise and accounts exist only in the disposable CI database. No production exercise was published. The Room adapter must never be exposed outside ephemeral CI or enabled in a deployment.

## Changes in the CodeLearn branch

- `.github/workflows/code-practice-poc.yml`: owner-only live container/browser E2E job, builds the supported app runtime image and disposable Room runner, runs Chromium and restart/persistence checks, uploads evidence and cleans resources.
- `implementation/poc/tools/ci/judge0-room-adapter.py`: CI-only Judge0-compatible adapter backed by Room.
- `implementation/poc/tools/ci/room-runner.Dockerfile`: Room source pinned to a commit; GCC, libc headers and Python included.
- `implementation/poc/tools/ci/README.md`: threat boundary and usage.
- `implementation/poc/.dockerignore`: excludes the source content bank, docs and README from Docker build context; keeps them in Git but out of build layers/runtime image.
- `implementation/poc/tools/test-live-e2e.ts`: local-process and external-container modes; full HTTP E2E and restart check.
- `implementation/poc/tests/live-browser.py`: real browser journey; no API route mocks.
- `implementation/poc/package.json`: `test:live-e2e` command.
- `docs/2026-12-09-private-beta-readiness.md`: readiness gates and CI E2E track.

## Still not ready for private beta

- Dedicated production Judge0 CE worker and independent isolation/security review are absent.
- CI Room adapter is test-only and is not a production provider.
- Two complete candidate exercises remain unpublished pending rights/attribution and independent content/reference/test review.
- The 101-entry archive remains research-only; original private testcase assets are incomplete.
- Off-host backup, key custody, retention and target-storage restore drill remain outstanding.
- Email verification/MFA/recovery and privacy/safeguarding requirements remain outstanding.
- Cloudflare Access/tunnel and origin-bypass checks remain outstanding.
- LLM tutor/provider integration remains deferred; no real LLM key is committed.

## Next actions

1. Optionally add explicit memory/output/process-limit and runner-outage fail-closed tests to the CI harness.
3. Validate a dedicated production Judge0 CE implementation separately; do not treat the Room adapter as a substitute.
4. Complete content rights and independent review for one pilot exercise.
5. Complete backup/restore, access-control and privacy gates.
6. Only after all gates pass, plan a separate target-host Docker deployment. No deployment before then.

## State integrity

- PR #1 remains Draft/Open.
- No merge to `main`.
- No deployment to the user's Docker host.
- No local Docker build/pull or target-host volume mutation.
- No Cloudflare tunnel or DNS changes.
- KitControl filesystem remains the local project source of truth; this checkpoint is the latest handoff.