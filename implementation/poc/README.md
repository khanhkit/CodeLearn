# Code Practice Platform — POC 0.6.0

This is the active implementation copy under the KitControl CodePracticePlatform research project. It is a local POC, not a public-service security certification.

## Implemented

- React 19 + TypeScript + Vite frontend and Fastify 5 API.
- Embedded PostgreSQL 18.6 for local POC persistence.
- Email/password learner registration and login; passwords use Node.js scrypt, sessions use random HttpOnly cookies, CSRF and same-origin checks.
- Owner-admin bootstrap from environment variables. Existing owner account passwords are never silently reset on restart.
- Public catalogue returns published records only. Admin import creates immutable unpublished drafts; publication requires source, rights, statement, reference, tests and reviewer evidence plus a non-empty private test suite.
- Attempt ownership, draft revision/CAS, monotonic help events and durable independent/guided progress only after an accepted Submit. Each Run/Submit also stores an owner-scoped immutable source snapshot and SHA-256 digest.
- Reusable Markdown renderer for headings, paragraphs, lists, blockquotes, links, tables, inline code and fenced code blocks with copy action. Raw HTML is not rendered.
- Run/submit API boundary integrated with a server-configured Judge0 CE HTTP endpoint. Job tokens and hidden expected outputs remain server-side; clients can poll normalized results. Submission returns only aggregate test counts/verdict.
- Server-owned C17 resource profile: `-std=c17 -O0 -Wall -Wextra`, CPU 2s, wall 5s, memory 128 MiB aggregate, stack 32 MiB, process/thread cap 16, stdout/stderr/runner file cap 256 KiB, bounded source/stdin. Network is explicitly disabled per submission; the Judge0 deployment and host firewall must also enforce no egress.

## Local run

Requirements: Node 24+, Linux x64/ARM64 supported by the pinned embedded PostgreSQL package, non-root account.

Set these variables before starting:

```sh
export CLAB_MODE=local-poc
export CLAB_ADMIN_EMAIL=owner@example.invalid
export CLAB_ADMIN_PASSWORD='replace-with-a-unique-secret-at-least-14-characters'
npm ci
npm run build
npm run local
```

Open `http://127.0.0.1:8788`. The application applies explicit migrations on first launch. Keep the owner password outside source control. Local mode binds to loopback by default.

## Docker Compose

Copy `.env.example` to `.env`, set a unique owner email/password, then:

```sh
docker compose -f compose.yaml build
docker compose -f compose.yaml up -d
docker compose -f compose.yaml logs -f app
```

Open `http://127.0.0.1:8788`. Data persists in the named `code-practice-poc-data` volume. `down -v` deletes it and should only be used for an intentional reset.

The application container is non-root, read-only except `/data` and bounded `/tmp`, drops capabilities, sets `no-new-privileges`, and is CPU-limited. No compiler or learner-code process runs inside the application container.

## Judge0 CE configuration

Execution is disabled unless `JUDGE0_URL` is configured. Set `JUDGE0_TOKEN` server-side if the private Judge0 deployment requires it; the adapter sends it in Judge0's default `X-Auth-Token` header. Default C language ID is 50 (C, GCC 9.2.0 in the current Judge0 CE language list); override only after verifying the configured instance’s `/languages` list.

**Do not point this at a public/shared judge service.** Use a dedicated isolated Judge0 host/VM or worker environment, restrict ingress to the CodeLearn backend, disable network egress in Judge0 configuration and at infrastructure level. Set `ALLOW_ENABLE_NETWORK=false`, `ENABLE_NETWORK=false`, `MAX_FILE_SIZE=256`, `MAX_MAX_FILE_SIZE=256`, and align `MAX_CPU_TIME_LIMIT=2`, `MAX_WALL_TIME_LIMIT=5`, `MAX_MEMORY_LIMIT=131072`, `MAX_STACK_LIMIT=32768`, `MAX_MAX_PROCESSES_AND_OR_THREADS=16`, `ENABLE_PER_PROCESS_AND_THREAD_TIME_LIMIT=false`, `ALLOW_ENABLE_PER_PROCESS_AND_THREAD_TIME_LIMIT=false`, `ENABLE_PER_PROCESS_AND_THREAD_MEMORY_LIMIT=false`, and `ALLOW_ENABLE_PER_PROCESS_AND_THREAD_MEMORY_LIMIT=false`. This ensures Judge0 rejects a submission that asks for more than the platform profile; the 256 KiB Isolate file-size limit also bounds stdout/stderr and compile-output files. Test timeout, process/memory/output exhaustion, worker cleanup, cross-job isolation and queue behavior. Judge0's privileged worker model must not share the application host or its PostgreSQL data. The backend adapter has not yet been validated against a live Judge0 deployment; no live compile/run is claimed.

Run is asynchronous: POST returns a platform job ID; poll `GET /api/execution-jobs/:id`. Submit runs the private test suite and returns only aggregate results (compile/runtime diagnostics are shown when relevant). Idempotency keys are required. A missing/invalid test suite blocks Submit; imports permit at most 20 cases, with each stdin/stdout value bounded to 8 KiB. The API admits at most four global active jobs and one active job per learner; jobs not polled for ten minutes are marked system-failed on the next admission attempt.

## Content publication

Admin import JSON records have this shape:

```json
[
  {
    "public": {
      "id": "bt-0001",
      "version": "1",
      "title": "Example",
      "statement": "Problem statement in Markdown"
    },
    "private": {
      "tests": [{"input": "1 2\n", "output": "3\n"}],
      "referenceSolution": "private review material",
      "reviewNotes": "private reviewer note"
    },
    "evidence": {
      "source": {"status": "passed", "evidence": ["source hash and page"]},
      "rights": {"status": "passed", "evidence": ["documented permission"]},
      "statement": {"status": "passed", "evidence": ["human review"]},
      "reference": {"status": "passed", "evidence": ["reviewed reference revision"]},
      "tests": {"status": "passed", "evidence": ["test report"]},
      "reviewer": {"status": "passed", "evidence": ["reviewer approval"]}
    }
  }
]
```

Import never publishes. Publish requires all six evidence groups and a non-empty hidden test suite. Source-derived exercises whose attribution/rights remain unverified must stay unpublished.

## Current limitations

- No live Judge0 instance is connected or deployed; sandbox calls fail closed with `JUDGE0_NOT_CONFIGURED` until configured.
- Judge0 response mapping and hidden-test grading are implemented but not yet exercised against a live provider.
- Registration does not yet include email verification, password reset, MFA, guardian consent or a public child-safety/privacy/jurisdiction workflow. Do not expose this POC to the public internet.
- No automated queue worker, cancellation, provider callback or background cleanup is implemented; job polling reconciles provider state on demand. Stale platform records are expired on the next job admission, not by a background process. Provider-side run limits still govern process termination.
- Markdown rendering intentionally does not support raw HTML or TeX math; it covers common ChatGPT-style Markdown reading needs without adding an unverified package dependency.
- No source PDF-derived content is preloaded. The catalogue remains empty until reviewed content is imported and published.

## Verification

```sh
npm test
npm run build
npm run test:postgres
npm run test:launcher
npm run test:browser
```

CI provides build/test evidence. QEMU ARM64 is not native ARM64 hardware verification. Production readiness, legal review, security review and live sandbox isolation remain separate gates.
