# CodeLearn autopilot checkpoint 0039

**Date:** 2026-12-10 ICT  
**Project:** CodePracticePlatform / CodeLearn  
**GitHub:** khanhkit/CodeLearn  
**PR:** https://github.com/khanhkit/CodeLearn/pull/1 — Draft/Open, not merged  
**Branch:** poc/initial-implementation  
**Head:** 75395da80198e41e0afc6e8b215aa9372954404f

## User direction

Do not deploy to the user's Docker host before CodeLearn is ready. Prove the complete product flow on GitHub Actions first. This checkpoint records CI-only work; no target-host deployment, tunnel, DNS or persistent target-host resource was created.

## Full CI evidence

GitHub Actions run #128: https://github.com/khanhkit/CodeLearn/actions/runs/48374826995 — full workflow SUCCESS.

Run #129: https://github.com/khanhkit/CodeLearn/actions/runs/48451875345 — full workflow SUCCESS after the readiness and Judge0 feasibility documentation update; live E2E remains 25/25.

Run #131: https://github.com/khanhkit/CodeLearn/actions/runs/48452790495 — both native live E2E jobs passed **25/25**:
- x64 artifact 16357329574
- ARM64 artifact 16358360463

The full run #131 conclusion was FAILURE only because the ARM64 image-smoke shell step in the workflow file had been truncated during a prior source sync at line 700 of an 861-line file, leaving an unterminated quote. The complete canonical 861-line workflow was restored and run #133 passed the full workflow; do not report run #131 as a full workflow pass.

Run #133: https://github.com/khanhkit/CodeLearn/actions/runs/48453493952 — **full workflow SUCCESS** after restoring the complete 861-line workflow file.
- x64 live E2E artifact 16357502535, 25/25 PASS, ZIP SHA-256 44c09d11688c8a483f4072fe1adf10f4c6d58a2ffdefee86f5519ca28d59a148.
- ARM64 live E2E artifact 16358057774, 25/25 PASS, ZIP SHA-256 2f94e8516ea37115b6deee72ff4a7b254eb7e6fb727af23c871b6a4978a25d22.
- x64 and ARM64 app verification, CodeQL, ARM64 Docker build/scan/smoke and backup/restore all passed.

Run #135: https://github.com/khanhkit/CodeLearn/actions/runs/48454234769 — **full workflow SUCCESS** with the GCC draft-reference verification added.

Run #136: https://github.com/khanhkit/CodeLearn/actions/runs/48454897943 — **full workflow SUCCESS** after recording the GCC evidence in the draft records and updating readiness/research docs.

Run #138: https://github.com/khanhkit/CodeLearn/actions/runs/48455493521 — **full workflow SUCCESS** after syncing the root README and POC README.

Run #140: https://github.com/khanhkit/CodeLearn/actions/runs/48456060210 — **full workflow SUCCESS** after the manual Judge0 GCC 9.2 job was prepared locally.
- x64 live E2E artifact 16357899691: 25/25 PASS.
- ARM64 live E2E artifact 16358971632: 25/25 PASS.
- x64 GCC/test evidence artifact 16359645199; ARM64 GCC/test evidence artifact 16359401831.
- ARM64 image security evidence 16359880608, SBOM 16360110159, backup/restore evidence 16359156509.
- Run #145 passed the official GCC 9.2.0 compatibility job: both `bt-0085` and `bt-0089` passed 12/12 tests with strict C17 flags inside `judge0/compilers:1.4.0`, linux/amd64, digest `sha256:c671c01c15fc125adb7d1634986a7e862767687bede532de85c3751fe7668c31`; artifact `16360575453`. Run #144 first exposed noexec on /tmp; the isolated tmpfs exec fix resolved it.
- x64 live E2E artifact 16358609287: 25/25 PASS.
- ARM64 live E2E artifact 16359180803: 25/25 PASS.
- GCC/test evidence artifacts: x64 16357414579 and ARM64 16358971105.
- Native ARM64 image security evidence 16357359964 and SBOM 16359365293.

- x64 live E2E artifact 16358900890: 25/25 PASS.
- ARM64 live E2E artifact 16357478910: 25/25 PASS.
- x64 GCC/test evidence artifact 16358885637; ARM64 GCC/test evidence artifact 16358731237.
- Native ARM64 image security evidence 16359245718 and SBOM 16358845862.

- x64 live E2E artifact 16358027363: 25/25 PASS.
- ARM64 live E2E artifact 16356824898: 25/25 PASS.
- x64 GCC evidence artifact 16357917685: GCC 15.2.0, both candidates 12/12 PASS.
- ARM64 GCC evidence artifact 16357622795: GCC 13.3.0, both candidates 12/12 PASS.
- GCC evidence contains candidate IDs/counts only; testcase IO is not included. Independent review and rights approval remain pending.

All required jobs passed: x64 Node/PostgreSQL/launcher/browser; native ARM64 Node/PostgreSQL/launcher/browser; CodeQL; container + browser E2E using the actual supported CodeLearn runtime image; backup/restore under ARM64 3 GiB no-swap cgroup; native ARM64 Docker build, Trivy scan and smoke test. Optional Distroless experiment skipped by default.

## Run #145 — GCC compatibility pass, ARM64 fixture regression

Run: https://github.com/khanhkit/CodeLearn/actions/runs/48457703671. The official GCC job passed; the ARM64 live container/browser E2E job failed while remaining jobs were completing.
- Official Judge0 GCC 9.2.0 compatibility: PASS, both draft candidates 12/12, artifact `16360575453`.
- Native ARM64 application verification, PostgreSQL integration, backup security, build and unit tests passed.
- ARM64 live E2E failed at the PID-limit fixture: `usleep()` was implicitly declared under strict C17 on ARM64 and treated as a compile error. This is a test-fixture portability defect, not a product/reference-solution defect.
- Replaced the fixture with POSIX `nanosleep()` and `_POSIX_C_SOURCE=200809L`; the correction is queued for the next full PR run.

### Live container/browser E2E — 25/25 PASS

Run #135 artifacts:
- x64: codelearn-live-container-browser-e2e-x64, ID 16358027363, 25/25 PASS.
- ARM64: codelearn-live-container-browser-e2e-arm64, ID 16356824898, 25/25 PASS.
- GCC evidence: x64 ID 16357917685 and ARM64 ID 16357622795. These include compiler version and counts, not testcase IO.
- Run #133 E2E artifact hashes are retained in the preceding checkpoint evidence.

The evidence JSON records 25 checks:
1. HTTP health reports PostgreSQL and configured runner.
2. Owner admin login and session cookie.
3. Synthetic exercise publication through the real gate.
4. Hidden testcase privacy in public catalogue.
5. Learner registration and persisted session.
6. Learner identity and role.
7. Draft revision CAS in PostgreSQL.
8. Real C17 compile/execute against all hidden cases.
9. Weighted 100-point grading.
10. Accepted progress persistence.
11. Wrong Answer partial score.
12. Compile Error.
13. Host-file and external-network isolation.
14. CPU/wall timeout.
15. cgroup memory OOM for a 256 MiB process under 128 MiB cap.
16. RLIMIT_FSIZE output cap at 256 KiB.
17. pids.max process cap.
18. Cross-account attempt denial.
19. Owner-only source snapshot and SHA-256.
20. Private testcase redaction from learner result.
21. Chromium login/catalogue/Run/Submit/progress/reload/resume.
22. Session and draft survive app-container restart.
23. Accepted progress survives app-container restart.
24. Runner outage returns HTTP 503 RUNNER_SUBMISSION_UNCONFIRMED, not a fabricated verdict.
25. Runner outage persists SYSTEM_FAILED with no provider result.

The initial Run #124 failure was real: the CI adapter base64-encoded the OOM/output diagnostic twice, causing an adapter exception and SYSTEM_FAILED. Follow-up commits 27cd092, 3304eaa, and aef27d3 corrected byte handling and made the PID fixture portable. Run #128 then passed 25/25. Keep this regression test.

## Production Judge0 CE feasibility finding

Official upstream source reviewed: judge0/judge0 README, releases, CHANGELOG deployment procedure, docker-compose.yml, judge0.conf, SECURITY.md and configuration docs.

Key constraints:
- Latest published CE release observed: v1.13.1 (2024-04-18); master is newer but must not be deployed as floating latest.
- Upstream deployment procedure explicitly instructs Ubuntu 22.04 and systemd.unified_cgroup_hierarchy=0 (cgroup v1).
- Docker Hub lists official judge0/judge0:1.13.1 as linux/amd64 only (about 3.07 GB; digest sha256:6b5d6a66aa19a8e878a52ea3c6a560afc1086734d96e2885b561fd5c6018f082). Its judge0/compilers:1.4.0 base is also linux/amd64 only and about 3 GB. Do not assume the user's ARM64 OCI host can run official CE natively.
- Upstream reference Compose runs both server and worker with privileged=true, and publishes port 2358 to all interfaces by default.
- Reference configuration supports API auth, IP allowlists, queue/worker and resource limits. Network enablement must be explicitly denied for untrusted submissions.

A production worker therefore needs a separate, compatible Linux boundary and independent security review. If the target app host remains the user's ARM64 OCI A1 instance, official CE needs a separate x86_64/cgroup-v1 worker VM unless a native ARM64 port is built and independently tested. Do not assume the user's existing Docker host or the CI cgroup-v2 Room runner is a compatible Judge0 CE host. Research note: docs/research/2026-12-10-judge0-ce-production-feasibility.md.

## Next CI expansion

The live Docker/browser job is now parallel native x64 and ARM64 jobs. Run #135 passed 25/25 on both and the complete workflow is green. The dependency-free GCC verification script compiled both draft references with -std=c17 -Wall -Wextra -Werror -pedantic -O2 and ran all 24 authored tests on both architectures. Run #136 and #138 revalidated the updated draft evidence records. GCC evidence omits testcase IO. The existing workflow includes the exact GCC 9.2.0 compiler image check. It now runs on pull_request as well as workflow_dispatch; the first PR-triggered result is pending. This checks compiler compatibility only, not the privileged Judge0 CE worker boundary. Room supports AArch64 and the combined app + Room cgroup-v2 sandbox + Chromium flow is now proven in CI on ARM64. It remains CI-only and does not certify Room for production.

## Current readiness

**NOT READY for first deployment.**
- Production Judge0 CE has not passed an official-provider E2E/security test.
- No dedicated worker VM/kernel/cgroup mode has been selected or verified.
- No independent privileged-worker security review.
- Two complete task candidates remain unpublished pending rights/attribution and independent content/reference/test review. Their hidden test IO and reference solutions remain in plaintext in the public repository by the current data-as-code decision. API redaction hides them from learners, not GitHub readers; this is an accepted tradeoff, not repository-level confidentiality.
- Off-host backup/key custody/retention/restore drill, privacy/safeguarding and Access/origin-bypass controls remain open.
- Last observed KitControl ext4 free space was 6.41%, below the user's 10% SafeDiskCleanup threshold. No local Docker build/pull or volume creation.
- KitMCP Docker MCP was last observed disconnected.

## First-deploy estimate

For a private one-learner graded pilot, assuming compatible Linux worker infrastructure and timely approval of one exercise:
- 7–12 working days active project estimate if a compatible x86_64/cgroup-v1 worker VM is available and content review is timely.
- 2–3 weeks if the worker VM must be provisioned, network/security controls need extra iterations, or rights/reviewer approval is delayed.
- This excludes public launch, minors/school-data approval, and full production operational maturity.

No deploy, merge or public exposure is authorized by this checkpoint. Initial deployment, once all gates pass, should be private and loopback-only; add Cloudflare Access only after origin-bypass verification.

## State integrity

- PR #1 Draft/Open, not merged.
- main unchanged.
- No target-host Docker deployment, local volume mutation, Cloudflare tunnel or DNS changes.
- Ephemeral GitHub Actions containers, network and named volume cleaned up.
