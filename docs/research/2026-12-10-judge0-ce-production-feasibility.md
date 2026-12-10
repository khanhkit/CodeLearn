# Judge0 CE production feasibility for CodeLearn

**Date:** 2026-12-10  
**Decision status:** NOT APPROVED FOR DEPLOYMENT

## Current CodeLearn evidence

GitHub Actions run #175 completed the full workflow successfully. Its live Docker/browser E2E artifacts are x64 `16375451445` and ARM64 `16375665396`, each reporting 25/25 checks against the dedicated host-level Isolate 2.7 adapter. It exercises the supported CodeLearn runtime image, PostgreSQL, Chromium, real C17 compilation/execution, weighted grading, memory/output/PID limits, app restart persistence and fail-closed runner outage.

This proves the CodeLearn app contract with a CI-only host-level Isolate adapter. It does not prove official Judge0 CE worker compatibility, independent production security approval, durable queue/recovery or production deployment readiness.

## Upstream facts verified on 2026-12-10

- Official repository: https://github.com/judge0/judge0
- Latest published CE release visible in GitHub Releases: v1.13.1, published 2024-04-18. The master branch is newer, but do not deploy an untagged latest image as a release artifact.
- The upstream deployment procedure in CHANGELOG.md recommends Ubuntu 22.04 and explicitly asks operators to set systemd.unified_cgroup_hierarchy=0 in GRUB, apply GRUB and reboot. This is a cgroup-v1 prerequisite in the published procedure, so cgroup-v2 compatibility must not be assumed.
- Docker Hub tags inspected on 2026-12-10 show the official judge0/judge0:1.13.1 image is linux/amd64 only, approximately 3.07 GB, digest sha256:6b5d6a66aa19a8e878a52ea3c6a560afc1086734d96e2885b561fd5c6018f082. Its base judge0/compilers:1.4.0 is also linux/amd64 only and approximately 3 GB. Do not assume an ARM64 OCI host can run the official images natively.
- The published Judge0 image tags were last pushed over two years ago. The official compiler image contains legacy compiler/runtime versions; the production security review must include this age and package provenance.
- The upstream reference docker-compose.yml grants privileged=true to both server and worker; it publishes TCP 2358 on all interfaces by default. Do not expose this reference stack directly to the Internet or place its privileged worker beside the learner-facing app without a separate threat review.
- The reference stack includes server, worker, PostgreSQL and Redis. Postgres and Redis are not published to host ports in the reference compose.
- judge0.conf supports API authentication (AUTHN_HEADER / AUTHN_TOKEN), authorization (AUTHZ_HEADER / AUTHZ_TOKEN), IP/origin allowlists, telemetry control, queue and worker limits, CPU/wall/memory/process/file limits, and network enablement controls.
- The reference config permits users to choose network enablement unless ALLOW_ENABLE_NETWORK is disabled. Production must explicitly deny network enablement and set network disabled by default.
- Upstream configuration: https://github.com/judge0/judge0/blob/master/judge0.conf and https://ce.judge0.com/#configuration-info
- Upstream security policy: https://github.com/judge0/judge0/blob/master/SECURITY.md

## Exact Judge0 compiler compatibility and image age

Judge0 CE v1.13.1 uses the official base image judge0/compilers:1.4.0. The standard compiler set includes C/GCC 9.2.0; the upstream Dockerfile builds GCC 7.4.0, 8.3.0 and 9.2.0 from source on a buildpack-deps Debian Buster snapshot dated 2019-12-28. Docker Hub reports tag 1.4.0 as linux/amd64 and about 3 GB, last pushed over five years ago. The 1.4.0-slim image is much smaller but does not include the full GCC/Python compiler set required for this exact compatibility check.

This creates two distinct gates:
- Compiler compatibility: verify both draft references and all 24 cases with the exact GCC 9.2.0 binary from judge0/compilers:1.4.0. The existing Code Practice POC workflow runs this on pull requests and supports workflow_dispatch after the workflow is available on the default branch; it uses a no-network, read-only, resource-limited container and records the image digest. Run #144 first exposed a noexec /tmp test-container mount. After adding the explicit exec option, run #163 passed both references and all 24 authored tests using GCC 9.2.0 in the official linux/amd64 image; artifact `16368098334`, digest `sha256:c671c01c15fc125adb7d1634986a7e862767687bede532de85c3751fe7668c31`. The workflow now pins this verified digest rather than trusting a mutable tag. This validates compiler compatibility only, not Judge0 CE worker isolation or production security.
- Production security: the old Buster-based compiler image and privileged Judge0 server/worker still require a dedicated VM boundary, vulnerability review and explicit acceptance. Passing the compiler test does not make this old image safe or prove the full Judge0 sandbox.

## ARM64/cgroup-v2 alternative reviewed: Room

Room is a plausible technical fit for ARM64 and cgroup v2, but it is not yet a production recommendation:
- Repository README says it supports x86_64 and little-endian AArch64, cgroup v2, kernel 5.14+ (cg-mem requires 5.19), and needs root plus SYS_ADMIN/AppArmor adjustment inside Docker.
- Its README says the tested environments were GitHub Ubuntu 24.04 runners on kernel 7.0 and Docker 29.9.3 on kernel 7.0.14. It explicitly lists as untested: a machine/VM outside a container, kernels other than 7.0, other systemd/init versions, SELinux, rootless Docker, Podman and Kubernetes.
- The repository was created 2026-11-17, has one star and zero open issues in the observed GitHub metadata; the latest release observed is v0.1.0 (2026-11-17). It is MIT-licensed and publishes x86_64 and arm64 artifacts.
- This is a very new, low-adoption sandbox. Our current CI integration is useful evidence that the Room binary can execute the CodeLearn fixtures inside a disposable GitHub-hosted cgroup-v2 container; it is not an independent security review or proof on the target VM.
- Before any production use, test the exact kernel and Docker/AppArmor setup on a disposable target-equivalent VM, review the Room source and threat model independently, and harden the HTTP adapter with bounded concurrency/queue, authentication, crash recovery, cleanup and resource monitoring.

Sources: https://github.com/shaiq-dev/room and https://github.com/shaiq-dev/room/releases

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

## Content confidentiality finding

The CodeLearn GitHub repository is public. The current draft candidate JSON includes a private object with hidden testcase inputs/outputs and reference solutions in plaintext. The application API correctly redacts those fields from learner responses, but that does not protect them from anyone who can read the public repository. This is an accepted data-as-code tradeoff under the current project direction, not a repository-confidentiality guarantee. The app API redacts tests from learners, but GitHub readers can inspect them. If true secrecy from repository readers becomes a requirement, move hidden test assets to private storage or encrypt them with a deployment-only key.

## Current blockers

- No candidate Judge0 worker VM has been confirmed for cgroup mode and architecture.
- Official CE v1.13.1 and compiler base images are published as linux/amd64 only; an ARM64 target requires a separate x86_64 worker VM or a separately engineered ARM64 port.
- The official stack is large (about 3 GB for both the CE image and compiler base) and old; ensure the dedicated worker has sufficient disk and include stale toolchain packages in the security review.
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

**Planning estimate:** 7–12 working days to a first private one-learner deployment if a compatible x86_64/cgroup-v1 worker VM can be used and content review is available under the current accepted public test-data tradeoff. Allow 2–3 weeks if that worker VM must be provisioned, if network isolation/security review requires another iteration, or if source rights/review takes longer. A Room-based ARM64 alternative may shorten provisioning but must first pass independent source/security review and target-equivalent kernel tests; do not count it as a shortcut until those gates are satisfied. These are estimates, not a commitment or a readiness claim.

The first deployment should be private and loopback-only until Access/origin-bypass checks pass. Public launch is a separate, materially larger legal/privacy/operations project.


## Alternative candidate: IOI Isolate 2.7 on cgroup v2

The exact compiler compatibility check passes on the official Judge0 GCC 9.2.0 image. The preferred production-boundary candidate is IOI Isolate 2.7, which requires cgroup v2 and runs directly on the host with systemd delegation; it is not recommended inside Docker. Its CI app integration now passes on x64 and ARM64, but independent security review and target-host validation remain mandatory. See [the Isolate 2.7 research and GitHub Actions prototype plan](2026-12-10-isolate-v2-production-sandbox-research.md). No target deployment has occurred.
