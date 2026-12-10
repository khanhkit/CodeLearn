# Judge0 CE production feasibility for CodeLearn

**Date:** 2026-12-10  
**Decision status:** NOT APPROVED FOR DEPLOYMENT

## Current CodeLearn evidence

GitHub Actions run #128 completed the full workflow successfully. Its live Docker/browser E2E artifact is 16321785221 and reports 25/25 checks. It exercises the supported CodeLearn runtime image, PostgreSQL, Chromium, a separate Room cgroup-v2 sandbox, real C17 compilation/execution, weighted grading, memory/output/PID limits, app restart persistence and fail-closed runner outage.

This proves the CodeLearn app contract and its CI Room adapter. It does not prove Judge0 CE compatibility, Judge0 worker isolation, or production deployment readiness.

## Upstream facts verified on 2026-12-10

- Official repository: https://github.com/judge0/judge0
- Latest published CE release visible in GitHub Releases: v1.13.1, published 2024-04-18. The master branch is newer, but do not deploy an untagged latest image as a release artifact.
- The upstream deployment procedure in CHANGELOG.md recommends Ubuntu 22.04 and explicitly asks operators to set systemd.unified_cgroup_hierarchy=0 in GRUB, apply GRUB and reboot. This is a cgroup-v1 prerequisite in the published procedure, so cgroup-v2 compatibility must not be assumed.
- The upstream reference docker-compose.yml grants privileged=true to both server and worker; it publishes TCP 2358 on all interfaces by default. Do not expose this reference stack directly to the Internet or place its privileged worker beside the learner-facing app without a separate threat review.
- The reference stack includes server, worker, PostgreSQL and Redis. Postgres and Redis are not published to host ports in the reference compose.
- judge0.conf supports API authentication (AUTHN_HEADER / AUTHN_TOKEN), authorization (AUTHZ_HEADER / AUTHZ_TOKEN), IP/origin allowlists, telemetry control, queue and worker limits, CPU/wall/memory/process/file limits, and network enablement controls.
- The reference config permits users to choose network enablement unless ALLOW_ENABLE_NETWORK is disabled. Production must explicitly deny network enablement and set network disabled by default.
- Upstream configuration: https://github.com/judge0/judge0/blob/master/judge0.conf and https://ce.judge0.com/#configuration-info
- Upstream security policy: https://github.com/judge0/judge0/blob/master/SECURITY.md

## Deployment constraints and recommended topology

1. Do not co-locate the privileged Judge0 worker with the CodeLearn web/API container. Prefer a dedicated Linux VM/worker boundary for compilation/execution. The app must never mount the Docker socket or execute user source itself.
2. Judge0 API/server, worker, Redis and PostgreSQL must use private service networks. Only CodeLearn's backend should be able to reach the Judge0 API; never expose the worker, Redis or Postgres publicly.
3. Pin an explicit tested release and image digest. Do not use latest in the deployment manifest.
4. Require an unpredictable API authentication token, store it only in deployment secrets, and use IP restrictions/backend-only routing. Never return provider tokens or submission tokens to the learner browser.
5. Disable telemetry unless explicitly accepted. Disable user-controlled compiler flags, command-line arguments, additional files, callbacks, submission deletion and network enablement unless the product has a reviewed need.
6. Set conservative CPU time, wall time, memory, stack, process/thread, file-size, output and queue limits. Confirm values against the actual host's CPU/RAM capacity and expected concurrency.
7. Test cross-job filesystem/process isolation, host-file access, network egress, fork/process exhaustion, memory exhaustion, output/file-size exhaustion, timeout, queue saturation, worker crash/restart and cleanup on the exact target kernel.
8. Keep the Judge0 API internal; if a private tunnel is needed, it must terminate at CodeLearn/Access and must not create a public route to Judge0.

## Mandatory compatibility spike before choosing the host

- Capture uname -a, CPU architecture, Docker version, stat -fc %T /sys/fs/cgroup, mounted cgroup controllers and relevant kernel config on the candidate worker VM.
- Verify the pinned official Judge0 image and its isolate binary support that architecture and kernel. The published upstream instructions specify cgroup v1; if the target host is cgroup v2, stop and choose a supported dedicated VM/kernel rather than attempting a permissive workaround.
- Start only in an isolated disposable environment. Verify server/worker/Redis/Postgres health and run a C17 canary through the official Judge0 HTTP API.
- Verify network is disabled from inside submitted code and that user-supplied request fields cannot override server-enforced resource limits.
- Verify app backend authentication to Judge0 and that no browser can reach Judge0 directly.
- Repeat the CodeLearn 25-check E2E suite against the official Judge0 CE endpoint. Keep the Room lane as an independent fast regression suite.

## Current blockers

- No candidate Judge0 worker VM has been confirmed for cgroup mode and architecture.
- No pinned official Judge0 CE release has passed CodeLearn's production-equivalent E2E/security suite.
- No independent security review of the privileged worker topology exists.
- No dedicated worker ingress/authentication/network policy has been deployed.
- No target-host deployment or persistent volume has been created (intentional).

## Estimate for first private deployment

Assuming the candidate Linux host supports the required Judge0 isolate/cgroup mode and one pilot exercise can be approved:

| Workstream | Estimated active effort |
|---|---:|
| Kernel/architecture compatibility spike and pinned CE canary | 0.5–1.5 days |
| Dedicated worker topology, auth, network and resource policy | 1–2 days |
| CI integration/E2E and failure/isolation tests against official CE | 1–2 days |
| Approve one exercise with rights + independent statement/reference/test review | 1–3 days, dependent on reviewer/source rights |
| Off-host backup/restore, secrets, rollback and private access decision | 0.5–1.5 days |
| First deployment smoke test and evidence handoff | 0.5 day |

**Planning estimate:** 5–10 working days to a first private one-learner deployment if the host is compatible and content review is available. Allow 2–3 weeks if a separate cgroup-v1 worker VM or kernel change is required, or if source rights/review takes longer. These are estimates, not a commitment or a readiness claim.

The first deployment should be private and loopback-only until Access/origin-bypass checks pass. Public launch is a separate, materially larger legal/privacy/operations project.
68