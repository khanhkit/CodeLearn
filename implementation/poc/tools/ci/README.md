# CI-only live execution harness

This harness tests the CodeLearn HTTP/API contract with a real PostgreSQL instance and actual C compilation/execution inside a disposable cgroup-v2 sandbox.

- `judge0-room-adapter.py` implements only the Judge0 HTTP endpoints CodeLearn currently calls.
- `room-runner.Dockerfile` builds Room from the pinned upstream commit `f33d00704c48774e88d1da9a9112f3b36938d846` and adds GCC/Python for the disposable runner.
- `npm run test:live-e2e` starts temporary embedded PostgreSQL, starts the real Fastify app over HTTP, imports and publishes a synthetic fixture only in that temporary database, then tests accepted/wrong/compile-error/time-limit outcomes, weighted grading, hidden-test privacy, account isolation, sandbox filesystem/network isolation and app restart persistence.

## Security and scope

- The job runs only on an ephemeral GitHub-hosted Ubuntu 24.04 runner.
- The runner container is loopback-published only, has no Docker socket, and receives `SYS_ADMIN` plus the AppArmor exception required by Room. It is not privileged.
- Each C submission gets a new Room box. Room applies namespaces, seccomp, a private network namespace, cgroup memory/process limits, CPU/wall-time limits, stack/file limits and a quota-backed filesystem.
- The only problem data is a synthetic CI fixture. No learner data, real secrets, original hidden testcase corpus or production content is used.
- The adapter is a CI test harness, **not Judge0 CE**, not a production service and not a claim that Judge0 CE has passed. The production Judge0 deployment/configuration and independent security review remain separate readiness gates.
- Do not expose this adapter outside the ephemeral job or enable it in the application image/Compose deployment.
- Room is MIT-licensed and built from the pinned source commit rather than pulling an unpinned `latest` binary. Review the upstream implementation and its limitations before considering any production use.

The E2E evidence is written to `evidence/live-e2e.json` and uploaded as a GitHub Actions artifact.