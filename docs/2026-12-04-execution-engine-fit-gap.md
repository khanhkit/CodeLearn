# Execution Engine Fit-Gap — Judge0 CE vs Piston

- Research date: 2026-12-04 ICT
- Status: RESEARCH ONLY; no engine selected, installed or deployed
- Scope: Isolated C compile/run/test service for a classroom Code Practice Platform
- Evidence: Official documentation and repository deployment files. No benchmark, penetration test or live execution performed.

## 1. Executive decision

**First decision: do not operate a separate execution engine until the PrairieLearn pilot decides whether its C/C++ grader is sufficient.** PrairieLearn already has a C/C++ autograder with GCC/G++, tests, multi-file support and memory-safety instrumentation. Introducing another judge before platform selection creates an unnecessary second operations surface.

If a separate judge is needed:

- **Judge0 CE is the stronger API/work-queue candidate**: async submission tokens, status polling, batch submission/retrieval, webhooks, configurable compiler/runtime limits, detailed result fields and multi-file jobs. Its public documentation explicitly discourages synchronous `wait=true` for scalability.
- **Piston is the simpler, permissively licensed execution API**: one execute request, explicit runtime/version selection, files/stdin/args, per-stage limits and stdout/stderr/exit/signal outputs. Its MIT license is attractive, and outbound network is disabled by default in the documented security design.
- **Neither should run on the application host or be exposed directly to browsers.** Both depend on privileged execution/container capabilities and Isolate. A dedicated isolated host/VM or disposable worker pool is the appropriate starting threat boundary.
- Piston's public API is not a viable default service for this product: since 15 February 2026, its published authorization policy excludes high-school, college and university assignments. Self-hosting Piston remains possible.
- Judge0 CE is GPL-3.0, not AGPL-3.0. Review distribution and modification obligations before packaging or distributing a modified version. Do not confuse it with PrairieLearn's AGPL licensing.

**Provisional preference if forced to choose a stand-alone engine for a classroom MVP:** Judge0 CE for its async queue and richer API, but only after network hardening, privileged-container threat review, isolated hosting, license review and a small controlled load/security trial. Piston remains an attractive self-hosted alternative when MIT licensing and a simple execution API matter more than built-in queue/batch/webhook features.

## 2. Feature comparison

| Dimension | Judge0 CE | Piston | Implication |
|---|---|---|---|
| API execution model | Create submission, receive token, poll status; batch create/get; webhooks | Synchronous execute request returns compile/run result | Judge0 fits bursty classroom submissions more naturally |
| Language selection | Numeric language ID, list/status endpoints | Runtime name, version and aliases | Both need a pinned language/toolchain version |
| Files | Single and multi-file programs, additional files | Array of files with names and encoding | Both can handle C project files |
| Input | stdin, args, expected output | stdin, args | Both cover beginner C console exercises |
| Compile diagnostics | compile_output and result attributes | compile stdout/stderr/output/code/signal | Both can surface diagnostics; normalize behind adapter |
| Execution result | status, stdout/stderr, time/memory, message, exit code, signals, etc. | stdout/stderr/output, exit code or signal | Judge0 supplies richer persisted job/status semantics |
| Resource limits | CPU, extra CPU, wall, memory, stack, processes/threads, file size, run count; admin maximums | compile/run timeout and memory limits, bounded by configured maxima | Backend must choose policies; never accept arbitrary client overrides |
| Performance measurement | number_of_runs repeats and averages time/memory | No equivalent repeat/benchmark workflow identified in reviewed API docs | Neither is a robust benchmark lab by default |
| Async queue | Native queue/token and worker model | Not shown in public execute API; request returns result directly | Queue orchestration can be added in an adapter if Piston selected |
| Callbacks | Webhooks / HTTP callbacks | No equivalent callback flow identified in reviewed API docs | Judge0 simplifies async completion notification |
| Security defaults | Isolate sandbox; API config sample has allow_enable_network=true and enable_network=true | Isolate with outbound network disabled by default, process/file/output/time/memory limits | Judge0 must be hardened explicitly; Piston documents more restrictive defaults |
| Container deployment | Official Compose includes server, worker, Postgres and Redis; server and worker are privileged | Docker/cgroup v2 requirements; documented standalone container example uses --privileged | Both require serious host isolation; no simple unprivileged Docker assumption |
| License | GPL-3.0 | MIT | Legal review before adoption; MIT is more permissive |
| Public hosted API | Judge0 hosted/RapidAPI options exist; terms/price/limits must be verified | Public API no longer freely available; published exclusions include school/university assignments | Do not design the product around an unauthorised Piston API key |
| Operational maturity | Richer API and queue architecture; more components to operate | Smaller API surface but runtime package installation/management is explicit | Test actual throughput and operations; docs alone do not determine cost |

## 3. Judge0 CE details

### 3.1 Queue and API semantics

The API supports creating a submission, receiving a token, then polling for final status. It also supports batch create/get, selected result fields, and webhooks/HTTP callbacks. The documented `wait=true` option returns the final result in the same HTTP request, but the documentation warns it does not scale well and is not enabled on the official public instance.

For classroom use, model it as an asynchronous job:
1. Platform validates identity, course, assignment, attempt and quota.
2. Platform stores an immutable source snapshot and execution policy version.
3. Backend creates one or more judge submissions and stores the returned tokens.
4. Worker/webhook or polling reconciles the result into platform-owned execution records.
5. Platform evaluates test outcomes and grade rules; the judge itself does not own assignment/grade policy.

This allows the UI to show queued/running/completed states without holding an HTTP request open. Treat a webhook as an untrusted callback: authenticate/verify it, make processing idempotent and reconcile token status with the judge.

### 3.2 Resource control

The public configuration documentation shows defaults such as CPU time, extra CPU time, wall time, memory, stack, maximum process/thread count and maximum file size. It also supports administrator maximums for per-submission configuration. Example defaults in the public config include 2 seconds CPU, 0.5 seconds extra, 5 seconds wall, 128000 KB memory, 64000 KB stack, 60 processes/threads and 1024 KB file size; actual deployments can override these values.

Crucially, the sample configuration reports both `allow_enable_network=true` and `enable_network=true`. Since students submit untrusted code, this must not be left at sample defaults. Disable network access at configuration and infrastructure levels, and do not expose a client-controlled way to re-enable it. The platform backend should map a small set of approved assignment profiles to server-side resource limits.

The API documentation states that submissions can configure runtime variables only within administrator-enforced maximums. Still, product policy should not permit user-supplied compiler flags, command arguments, file names or resource overrides to bypass a restricted assignment profile.

### 3.3 Security and deployment

The official Docker Compose has server, worker, Postgres and Redis services. Both server and worker containers are configured as `privileged: true`. This is a material risk boundary, not a configuration detail to ignore. Do not colocate these containers with databases holding student PII, application secrets, or unrelated workloads. Evaluate whether a dedicated VM/host, stronger hypervisor boundary, and strict inbound/outbound network policy are required by the threat model.

The existence of Isolate and resource caps is not proof of immunity to kernel/container escapes. The docs/repo are not a penetration-test report. Before real student submissions, test fork/process exhaustion, memory exhaustion, disk/output flooding, malformed files, network egress, timeout/cancel, worker crash cleanup and cross-job isolation.

### 3.4 Performance grading warning

Judge0's `number_of_runs` repeats a program and averages time/memory. That is useful as a basic measurement facility, but an arithmetic average from a small uncontrolled sample is not a defensible optimization score. CPU contention, cold start, compiler flags, input sizes, cache state, CPU frequency and noisy neighbors can swamp small algorithmic differences.

If optimization is later grade-bearing:
- pin compiler version, flags, CPU architecture and worker image;
- separate compilation time from program runtime;
- use fixed, versioned workload/input sets;
- warm up before measurements;
- run multiple independent batches;
- retain median and spread/percentiles, not only the mean;
- compare against an approved baseline under the same environment;
- score algorithmic complexity using test growth/analysis, not one runtime sample;
- never make a student's academic grade depend on noisy microsecond differences.

## 4. Piston details

### 4.1 API

Piston exposes `GET /api/v2/runtimes` and `POST /api/v2/execute`. A request selects language and semantic version, supplies named files, stdin and args, and can specify compile/run timeouts and memory limits no greater than configured maxima. The response returns the selected language/version and run fields (stdout, stderr, combined output, exit code or signal), with analogous compile fields where the runtime has a compile stage.

The execute API is intentionally simple, but no built-in asynchronous job/token/webhook interface was identified in the reviewed API reference. For a classroom burst, the calling platform should place a queue/concurrency controller in front of Piston and avoid letting an unbounded number of long-running HTTP calls compete for resources.

Piston also exposes runtime/package endpoints, and the API can install/uninstall language package versions. The documented initial deployment starts with no language runtimes installed; an operator must install and maintain the required runtime packages. Pin C compiler/runtime packages rather than using floating latest versions.

### 4.2 Security model

Piston documents Isolate with Linux namespaces, chroot, separate unprivileged users and cgroups. Its README says outbound network is disabled by default; default limits include 256 processes, 2048 files, 3 seconds CPU and wall time, 1024 characters of stdout, plus memory caps and job cleanup.

This is a sensible default posture for student code, but default caps need to be aligned with C exercises, and the sandbox should be tested rather than trusted solely on claims in a README.

### 4.3 Deployment and public API restriction

The official all-in-one host setup documents Docker, Docker Compose, Node.js 15+ and cgroup v2 enabled with cgroup v1 disabled. The standalone Docker example runs the container with `--privileged`. Like Judge0, this is not a safe reason to run it on the application host. Evaluate the host kernel/cgroup environment and dedicated worker placement before adopting.

Piston's public API note says it is no longer freely available from 2026-02-15 and lists high-school, college and university assignments among projects for which authorization keys are not issued. The author explicitly invites users to run their own open-source instance instead. Therefore the project should not count on the public API as its classroom execution backend. Self-hosting remains possible under the MIT-licensed code.

## 5. Fit against the proposed product

| Need | Engine role | Decision |
|---|---|---|
| Interactive "Run" during practice | Fast compile/run, stdin and diagnostics | Both can support; prototype latency, concurrency and error UX |
| Deterministic assignment grading | Execute a versioned test suite and return results | Both can execute; assignment/test orchestration belongs to platform |
| Hidden tests | Execute privately controlled test payloads | Keep tests server-side; use backend-created jobs and restricted outputs |
| Multi-file C exercises | Compile files together | Both support multiple files; validate include paths and project layout |
| C warnings / clean-code signals | Compiler diagnostics or static analysis | Neither engine should be the AI/style grader; separate static analysis and AI rubric |
| Memory safety exercises | Sanitizers/instrumented compiler profiles | Validate compiler/runtime image support; PrairieLearn's native C grader already documents AddressSanitizer |
| AI hints | No execution responsibility except test/compile context | Separate tutor service; send minimal relevant diagnostics only |
| Execution trace visualization | Instrumented execution / debugger | Not provided by either API as a teaching trace; separate subsystem |
| Optimization score | Reproducible benchmarking harness | Separate controlled benchmark design, not default judge metrics |
| Learning analytics | Platform aggregates events and assessment outcomes | Do not treat judge logs as full learner telemetry |

## 6. Recommended integration boundary

Do not let application code depend directly on Judge0 or Piston request/response shapes. If a separate engine is needed, introduce a small internal adapter boundary (conceptual only; no code created):

- `ExecutionRequest`: language/toolchain profile, file snapshot, stdin/args, execution profile ID, test context, attempt/source identifiers.
- `ExecutionJob`: platform job ID, provider job/token, queued/running/finished/failed/cancelled state, timestamps, policy version.
- `ExecutionResult`: compile result, run result, stdout/stderr (bounded), exit/signal, CPU/wall time, peak memory where available, provider version and diagnostics.
- `ExecutionPolicy`: server-owned timeout, memory, process, file, output, network and concurrency controls.
- `ExecutionProvider`: provider integration only; provider results are normalized and never directly publish grades.

Provider-specific configurations remain private to backend. Persist exact compiler image/version and policy with every execution. Make submissions immutable and idempotent; regrade creates a new result instead of overwriting historical evidence.

This boundary also allows a PrairieLearn pilot to use its C grader now and a separate provider later, without deciding too early which engine is permanent.

## 7. Recommended selection path

1. **Pilot PrairieLearn's native C grader first.** If it covers compile, I/O, unit/function tests, multi-file, hidden tests and acceptable student diagnostics, do not add a second judge.
2. If an external engine remains necessary, conduct a disposable isolated comparison of Judge0 CE and Piston on a dedicated host (not the nearly full KitControl host).
3. Use the same C test corpus, GCC/Clang versions, compiler flags and resource profiles for both.
4. Measure p50/p95 queue wait, compile/run latency, burst throughput, failure recovery, worker CPU/RAM, idle overhead, disk I/O and operating cost.
5. Test isolation and abuse cases before any student traffic.
6. Compare license obligations and release/distribution strategy with legal counsel.
7. Select based on observed classroom-sized results, not feature counts alone.

### Provisional decision matrix

| Criterion | Weight | Judge0 CE | Piston |
|---|---:|---|---|
| Queue and asynchronous submissions | High | Strong documented support | Not identified in core execute API |
| API expressiveness / status | High | Strong | Simple |
| Resource-policy controls | Critical | Strong controls; network sample must be hardened | Strong documented controls; network off by default |
| Deployment isolation | Critical | Privileged server/worker in official Compose | Privileged standalone container example; cgroup v2 requirement |
| License permissiveness | Medium | GPL-3.0 obligations | MIT |
| Operations footprint | High | More components (server, worker, Postgres, Redis) | Smaller API surface, but packages and cgroup environment to operate |
| Public API suitability for school assignments | High | Hosted route exists; terms/limits require validation | Public API keys explicitly exclude school/college/university assignments |
| Overall provisional fit | — | Preferred if standalone async judge is required, subject to security gate | Good self-hosted alternative if simple API / MIT preference dominates |

No numeric score is assigned because no local benchmark or security trial has been run.

## 8. Pilot test corpus

A controlled comparison should use the same small set of C workloads:
- hello/input/output and scanf boundary cases;
- invalid syntax, missing symbols and compile failure;
- infinite loop and wall/CPU timeout;
- memory exhaustion and large allocation;
- excessive output and file creation;
- process creation/fork stress;
- multiple source files and header includes;
- nonzero exit code and signal termination;
- stdin with large but bounded input;
- sanitizer build for memory errors (if supported by both profiles);
- concurrent submissions at expected classroom burst.

For every run, verify job cleanup, output truncation, policy enforcement, and that one student's files/results cannot be read by another job. Include worker shutdown/restart while jobs are queued or running.

## 9. Sources reviewed

### Judge0
- [Judge0 CE API docs](https://ce.judge0.com/docs) — features, v1.13.1, license, authentication, submissions, batch, status/configuration, network and number_of_runs.
- [Official Judge0 Docker Compose](https://github.com/judge0/judge0/blob/master/docker-compose.yml) — server/worker/Postgres/Redis topology and privileged flags.
- [Judge0 source repository](https://github.com/judge0/judge0) — source and license.

### Piston
- [Piston API v2 documentation](https://piston.readthedocs.io/en/latest/api-v2/) — runtimes, execute, file inputs, stdin/args, compile/run outputs and limits.
- [Piston README](https://github.com/engineer-man/piston/blob/master/readme.md) — security posture, public API policy, requirements and deployment.
- [Piston source repository](https://github.com/engineer-man/piston) — implementation and MIT license.

---
This report records research observations only. No engine was installed, executed, benchmarked or deployed. No product code, runtime, project board, worker claim or lease was changed.

---

## Scope note — 2026-12-04

This report was written for a classroom product. The current product is a public self-learning platform with one administrator. The technical sandbox, queue, resource-limit, network isolation, output bounding, and cost findings remain applicable; classroom burst assumptions should be replaced by public-user concurrency, abuse and quota scenarios. No platform adoption decision is implied.

---

