# CI-only container and live execution harness

This harness validates the CodeLearn production Node/Trixie Docker image in an ephemeral GitHub Actions runner. It does not deploy to the user's Docker host.

- `room-runner.Dockerfile` builds Room from pinned upstream commit `f33d00704c48774e88d1da9a9112f3b36938d846` and provides GCC/libc headers for a disposable cgroup-v2 sandbox.
- `judge0-room-adapter.py` implements only the Judge0 HTTP endpoints CodeLearn currently calls.
- The workflow builds the supported `runtime` target from `Dockerfile`, starts the app with a temporary named `/data` volume, starts the runner on a private Docker network, and publishes the app only on `127.0.0.1` of the GitHub runner.
- `npm run test:live-e2e` imports and publishes a synthetic fixture through the real admin API, registers a learner, saves a draft, executes C through the sandbox, checks grading and privacy, then restarts the app container and verifies session/draft/progress persistence.
- `tests/live-browser.py` drives Chromium against the same running app with no API route mocks: login, catalogue, Run, Submit/Accepted, progress, reload and resume.

## Security and scope

- Runs only on an ephemeral GitHub-hosted Ubuntu 24.04 runner and only for the repository owner's own workflow run.
- The app container runs as the image's non-root `node` user with read-only root, a temporary named data volume, bounded CPU/RAM/PIDs, dropped capabilities, no-new-privileges and loopback-only host publishing.
- The Room runner container is separate, has no Docker socket, is not privileged, and receives only the `SYS_ADMIN` capability plus the AppArmor exception Room requires. It has cgroup-v2 resource limits; each C submission gets a fresh Room box with namespaces, seccomp, private network namespace, memory/process/CPU/wall-time/stack/file limits and quota-backed filesystem.
- The Docker network is ephemeral. The app and runner are removed and the volume/network are deleted after the job. Only synthetic test accounts and task data are used.
- The adapter is a CI harness, **not Judge0 CE**, not a production service and not proof that Judge0 CE has passed. The production Judge0 CE worker, independent isolation/security review and backend-only ingress remain separate readiness gates.
- Never expose the adapter outside the ephemeral job or enable it in a deployment. Do not use the Room adapter as a substitute for production Judge0 CE without a separate architecture/security decision.
- Room is MIT-licensed and built from the pinned source commit rather than an unpinned `latest` binary.

Evidence is written to `evidence/live-e2e.json` and uploaded as a GitHub Actions artifact.