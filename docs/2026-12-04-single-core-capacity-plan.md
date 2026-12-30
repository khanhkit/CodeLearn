# Single-Core Capacity & Load-Test Plan

- Date: 2026-12-04
- Status: RESEARCH / TEST PLAN ONLY; no container created or changed
- Deployment hypothesis: one app container, CPU ceiling 1 core, RAM cap TBD, initial one learner

## 1. Capacity model

The first deployment is a single-instance service. A load balancer is not useful when there is only one instance and one CPU budget. The correct first control is admission and queueing:

- HTTP/API concurrency remains small and non-blocking.
- Execution queue has one active slot.
- Each learner can have at most one active compile/run job initially.
- Guest jobs have a smaller quota and lower priority than authenticated work.
- A queue limit prevents unlimited backlog; when full, return a clear retry response.
- Cancelled, timed-out and disconnected jobs must still be terminated and cleaned.

A single CPU limit is shared by all processes in the container. Compilation, execution, API, database and background tasks compete for that budget. Never run compile/run synchronously inside a web request handler.

## 2. Candidate process layout

Keep the first release minimal:
- one application process (or a small, measured process count);
- one persistent data store appropriate to the measured write pattern;
- one execution scheduler/worker slot;
- no Redis, Kubernetes, Swarm, autoscaling, service mesh or multi-node load balancer until measured need exists.

The application and untrusted execution still need a privilege boundary. A single outer container does not mean untrusted C can safely share the app's UID, filesystem, secrets or network. A same-container runner is acceptable only if per-job namespaces, seccomp, cgroups, unprivileged UID, no network, no secrets and cleanup are demonstrably enforced. Otherwise use a separate isolated execution worker boundary or disable public execution. Never solve this by mounting the host Docker socket into the app.

## 3. Resource controls

Per job:
- hard wall-clock timeout;
- CPU quota/time budget;
- memory cap;
- PID/process cap;
- file-size and temporary-storage cap;
- source-size and stdin-size cap;
- stdout/stderr byte cap;
- no network egress;
- no host or app secrets/mounts;
- guaranteed process-tree termination and workspace cleanup.

Container:
- explicit CPU ceiling and hard RAM cap;
- memory-swap behavior deliberately configured and measured;
- OOM behavior understood; do not disable OOM killer;
- persistent data separated from disposable workspaces;
- host headroom preserved for KitMCP and other existing containers.

Exact RAM and per-job limits are TBD. Do not choose them before baseline measurement and confirmation of the user's intended RAM budget.

## 4. Workload suite

Use benign deterministic test programs to establish behavior:
1. Hello-world compile/run: baseline latency and memory.
2. Small input/output exercise: stdin/stdout correctness.
3. Moderate loop/array exercise: ordinary CPU usage.
4. Deliberately long loop: wall/CPU timeout and cancellation.
5. Bounded memory allocation: memory cap and clean failure.
6. Large stdout: output truncation and UI responsiveness.
7. Multiple queued jobs: FIFO, cancellation and fairness.
8. Repeated guest requests: anonymous quota and queue admission.
9. App health during compile: UI/API latency while worker consumes CPU.
10. Worker crash/kill: job recovery and cleanup.

Do not run destructive fork bombs, kernel exploits or hostile escape payloads on the live KitMCP host. Security tests must run in a disposable isolated environment with explicit authorization.

## 5. Measurement protocol

Record:
- idle app CPU/RSS and idle host headroom;
- compile wall time, execution wall time and queue wait separately;
- peak worker RSS and container memory;
- API p50/p95 latency during an active job;
- timeout and cancellation completion time;
- queue depth and rejected-job count;
- OOM events, worker restarts and leaked processes/files;
- successful jobs per minute for representative small tasks;
- user-perceived time-to-feedback.

Run a single-user baseline first, then 2 and 3 concurrent synthetic submissions to observe queueing (not to promise support for that concurrency). Test with the final compiler image and C standard. Repeat after any compiler, kernel or resource-policy change.

## 6. Runner isolation candidates — not selected

- **Isolate:** purpose-built sandbox for untrusted executables using Linux namespaces and control groups; used in programming-contest infrastructure. Candidate to benchmark for C compile/run.
- **Piston:** execution API that uses Isolate, separate unprivileged users, namespaces, cgroups, no outgoing network by default, runtime/memory/process/file/output caps and cleanup. Its documented one-container Docker deployment uses `--privileged`; do not copy that deployment onto shared KitMCP without a separate host-security review. The public API is not a dependable free option for this individual project; self-hosting would still require a safe host boundary.
- **nsjail:** process-isolation tool using namespaces, cgroups, rlimits and seccomp-bpf. It can support one-shot jobs, but requires kernel/user-namespace/cgroup support and a carefully maintained syscall/filesystem policy. Its own Docker quick-start also shows privileged execution; do not infer it is automatically safe or usable unprivileged in the current container.

Decision rule: benchmark the exact runner in a disposable environment with the same host kernel/cgroup mode and Docker capability profile. Do not add `--privileged`, `CAP_SYS_ADMIN`, host mounts or Docker socket access merely to make a sandbox start. If required isolation features are unavailable, stop and defer public execution.

## 7. Scaling trigger

Do not add load balancing based on a hypothetical future audience. Revisit architecture when observed queue wait, UI latency, worker saturation or availability consistently violates an agreed service objective. The next step may be an isolated second execution worker, not a second web app instance. Keep state and execution boundaries separate so later worker expansion does not require a rewrite.

## 8. Docker semantics reference

Docker's `--cpus=1` is a CPU-time ceiling (one CPU-equivalent under the CFS quota), not a reserved physical core and not a concurrency guarantee. Docker memory limits can be hard or soft; OOM behavior can kill processes, and the Docker documentation warns against disabling OOM protection without a memory limit. Confirm host kernel support for the relevant cgroup limits.

Source: https://docs.docker.com/engine/containers/resource_constraints/
