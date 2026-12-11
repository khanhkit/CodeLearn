# Code Practice Platform — POC 0.7.0

This is the active implementation copy under the KitControl CodePracticePlatform research project. It is a local POC, not a public-service security certification.

## Implemented

**Current data architecture:** one PostgreSQL 18.7 cluster, one set of versioned migrations, separate least-privilege API/runner roles. `embedded-postgres` exists only in devDependencies for disposable PostgreSQL test fixtures; no production runtime module starts it. The previous SQLite adapter journal and single-container database topology are superseded.

- React 19 + TypeScript + Vite frontend and Fastify 5 API.
- One PostgreSQL 18.7 cluster is the sole data store. Compose runs it as a separate service; the app and Isolate worker use independent least-privilege roles against that same cluster. No SQLite, Redis or embedded database is used by runtime code.
- Email/password learner registration and login; passwords use Node.js scrypt, sessions use random HttpOnly cookies, CSRF and same-origin checks.
- Owner-admin bootstrap from environment variables. An existing owner-admin without a password is provisioned once; an existing password is never silently reset on restart.
- Public catalogue returns published records only. Admin import creates immutable unpublished drafts; publication requires source/provenance, rights, statement, explicit input/output contracts, a non-empty reference solution, tests and reviewer evidence.
- Owner-admin catalogue view includes per-group review evidence for draft inspection; malformed evidence payloads and empty/whitespace-only evidence strings are rejected on import and publication revalidates non-empty evidence. Import remains draft-only. A separate owner-admin-only review endpoint and UI show private hidden-test inputs/expected outputs, reference solution and reviewer notes; learner/public routes never return these fields.
- Draft review also shows a five-part publication-readiness checklist for the six evidence groups, provenance, I/O contract, reference solution and hidden tests. This is a UI mirror only; the API publication gate remains authoritative and owner-entered evidence is not independent legal/rights clearance.
- Attempt ownership, draft revision/CAS, visible unsaved-state warning and automatic draft save before navigation, Run, Submit or logout; a private reviewed five-stage hint ladder with sequential unlock and owner-only QA; any revealed hint classifies an accepted completion as guided, and revisiting earlier hints never reduces the unlocked level; a learner progress view showing accepted independent/guided completions only after an accepted Submit; a later independent completion promotes an earlier guided record, and progress never downgrades. Each Run/Submit also stores an owner-scoped immutable source snapshot and SHA-256 digest; migration 006 rejects snapshot updates, and migration 007 enforces owner/attempt consistency with composite foreign keys; migration 008 enforces that execution jobs and completion evidence retain the exact exercise/version selected by their attempt; deletion remains available for explicit retention/erasure after dependent execution jobs are removed.
- Reusable Markdown renderer for headings, paragraphs, lists, blockquotes, links, tables, inline code and fenced code blocks with copy action. Raw HTML is not rendered.
- Run/submit API boundary integrated with the Judge0-compatible HTTP contract; no official Judge0 CE provider is connected in this POC. Job tokens and hidden expected outputs remain server-side; clients can poll normalized results. Submission returns only aggregate test counts/verdict. The learner UI classifies compile/runtime/timeout/wrong-answer/accepted/system states in plain Vietnamese and never invents diagnostics or treats sandbox failure as learner failure.
- Health is deliberately conservative: `execution` remains `false` in this POC; `executionConfigured` reports whether a URL is set, `executionOptIn` reports the separate operator switch, and `executionProviderHealth` remains `not-probed` because health checks do not call Judge0 or assert live isolation.
- Server-owned C17 resource profile: `-std=c17 -O0 -Wall -Wextra`, CPU 2s, wall 5s, memory 128 MiB aggregate, stack 32 MiB, process/thread cap 16, stdout/stderr/runner file cap 256 KiB, bounded source/stdin. Network is explicitly disabled per submission; the Judge0 deployment and host firewall must also enforce no egress.

## Data-as-Code content bank

The canonical repo now carries the user-provided Version B source PDF and raw extraction, the historical C Learning Catalog v3 archive (101 safe-field previews plus available schema/evidence), and two complete importable draft records. The two drafts include every testcase input/expected output, reference solution, hints, six evidence groups and weighted scoring rubrics. The historical 101-preview archive does not contain its original private reference/test assets and is not importable; 899 source exercises remain semantic drafts. The earlier encrypted Version A mirror is intentionally not redistributed.

PostgreSQL content is reconstructed from committed migrations plus `content/drafts/2026-12-07-seed-candidates.json`. Import always creates drafts. For Docker Compose, use the owner-admin JSON import area; the CLI importer is local-loopback-only. Do not mark rights/reviewer evidence passed to populate the public catalogue. See [`content/README.md`](content/README.md) and [`docs/deployment/private-poc-runbook.md`](docs/deployment/private-poc-runbook.md).

Only runtime credentials and a future LLM API key belong in untracked .env / deployment secret storage. The public Git repository includes hidden testcase IO and reference solutions by the current data-as-code decision. The app API hides them from learners, but they are visible to GitHub readers; do not describe them as repository-confidential.

## Local run

Requirements: Node 24+, a reachable PostgreSQL 18.7 service, and a non-root app account. The app runtime does not start PostgreSQL or need access to its data directory.

Set these variables before starting:

```sh
export CLAB_MODE=local-poc
export DATABASE_URL='postgresql://clab_app:<hex-password>@127.0.0.1:55439/codelearn'
export CLAB_ADMIN_EMAIL=owner@example.invalid
export CLAB_ADMIN_PASSWORD='replace-with-a-unique-secret-at-least-14-characters'
npm ci
npm run build
npm run local
```

Open `http://127.0.0.1:8788`. The application applies versioned migrations to the configured PostgreSQL database before listening. Keep the owner password and database credentials outside source control. Local mode requires a loopback PostgreSQL URL and binds the app to loopback by default.

## Docker Compose

Copy `.env.example` to `.env`, generate independent hex PostgreSQL superuser/app/runner passwords, set a unique owner email/password, then:

```sh
docker compose -f compose.yaml build
docker compose -f compose.yaml up -d
docker compose -f compose.yaml logs -f app
```

Open `http://127.0.0.1:8788`. PostgreSQL data persists in the `clab_pg_data` volume; `down -v` deletes that database and should be used only for an intentional reset. PostgreSQL is a separate service from the app and is the only database. The app uses `clab_app`; the host Isolate worker uses `codelearn_runner`. The PostgreSQL superuser password is not passed to the app container. After a restore, switch the app `DATABASE_URL` to the validated database while retaining the original database until the rollback window closes.

`APP_ORIGIN` defaults to `http://127.0.0.1:8788`. For a private HTTPS reverse proxy, set it to the exact external origin in `.env` (for example, `https://codelearn.example.com`); the host port remains bound to loopback and TLS terminates outside the app container. Do not create a public DNS route or enable a tunnel until a mandatory Cloudflare Access allowlist is active and the browser, persistence, backup/restore and rollback gates have passed. A tunnel by itself is not authentication.

See [`docs/deployment/private-poc-runbook.md`](docs/deployment/private-poc-runbook.md) for the local Docker verification, rollback and private Cloudflare preview sequence.

With an HTTPS `APP_ORIGIN`, the API emits `Strict-Transport-Security: max-age=31536000` and marks session cookies `Secure`; local HTTP mode does not emit HSTS. The app container is non-root, read-only except bounded `/tmp`, drops capabilities, sets `no-new-privileges`, and is CPU-limited. It has no database files, PostgreSQL password file, embedded database process or persistent DB mount. PostgreSQL runs separately with the only durable data volume `clab_pg_data`; its host port is loopback-only for the host Isolate worker. `local-poc` refuses remote DB URLs, non-loopback binds/origins and mismatched ports. `docker-poc` may use an external HTTPS reverse-proxy origin while the app serves HTTP behind the proxy; TLS termination is outside the app container. No compiler or learner-code process runs inside the application container.

Authenticated learners and the owner-admin can view their own completion totals, the six most recent completed problem versions, and the five most recently active attempts, ordered by draft saves, hint exposure and Run/Submit activity. A recent attempt resumes its exact attempt ID, draft revision, latest public execution state/result and up to ten recent Run/Submit results and owner-only download of each immutable source snapshot with SHA-256 metadata (never provider tokens); learners can also start a fresh independent attempt without overwriting earlier work. The editor inserts four spaces for Tab and supports Ctrl/Cmd+S. Unsaved source changes are saved through revision CAS before navigation, Run, Submit or logout; a failed/conflicting save blocks that action and a browser close warns while changes remain unsaved. Progress is sourced from accepted Submit records only; Run, retries and hint usage do not count as completion. Reviewed hints are private to the problem version, sequentially unlocked, and visible to learners only after they request the corresponding level.

## Judge0 CE configuration

Execution is disabled by default. Setting `JUDGE0_URL` and `JUDGE0_TOKEN` only configures the provider; it does not enable dispatch. Set `JUDGE0_EXECUTION_ENABLED=true` only after independently validating a dedicated isolated Judge0 CE deployment. Without that explicit opt-in, new Run/Submit requests fail with `EXECUTION_DISABLED`. Set `JUDGE0_TOKEN` server-side if the private Judge0 deployment requires it; the adapter sends it in Judge0's default `X-Auth-Token` header and rejects provider JSON responses above 16 MiB before buffering the complete body. Default C language ID is 50 (C, GCC 9.2.0 in the current Judge0 CE language list); override only after verifying the configured instance’s `/languages` list.

**Do not point this at a public/shared judge service.** Use a dedicated isolated Judge0 host/VM or worker environment, restrict ingress to the CodeLearn backend, disable network egress in Judge0 configuration and at infrastructure level. Set `ALLOW_ENABLE_NETWORK=false`, `ENABLE_NETWORK=false`, `MAX_FILE_SIZE=256`, `MAX_MAX_FILE_SIZE=256`, and align `MAX_CPU_TIME_LIMIT=2`, `MAX_WALL_TIME_LIMIT=5`, `MAX_MEMORY_LIMIT=131072`, `MAX_STACK_LIMIT=32768`, `MAX_MAX_PROCESSES_AND_OR_THREADS=16`, `ENABLE_PER_PROCESS_AND_THREAD_TIME_LIMIT=false`, `ALLOW_ENABLE_PER_PROCESS_AND_THREAD_TIME_LIMIT=false`, `ENABLE_PER_PROCESS_AND_THREAD_MEMORY_LIMIT=false`, and `ALLOW_ENABLE_PER_PROCESS_AND_THREAD_MEMORY_LIMIT=false`. This ensures Judge0 rejects a submission that asks for more than the platform profile; the 256 KiB Isolate file-size limit also bounds stdout/stderr and compile-output files. Test timeout, process/memory/output exhaustion, worker cleanup, cross-job isolation and queue behavior. Judge0's privileged worker model must not share the application host or its PostgreSQL data. No live Judge0 CE instance is connected or validated. The earlier Run #163 app-container E2E used the CI-only Room adapter, which has now been retired. Run #179 verifies the host-level Isolate 2.7 adapter end-to-end: Isolate runs directly on the ephemeral GitHub VM while the ordinary CodeLearn app container reaches it over a private Docker bridge with per-run token authentication. The adapter runs as the dedicated non-root `codelearn-isolate` systemd account outside `/home/runner`; only the root-owned setuid Isolate binary is privileged. Both native x64 and ARM64 passed 25/25 app/browser checks, 18/18 sandbox hardening checks and 8/8 adapter contract checks; run #179 also verifies cgroup-only orphan cleanup after restart. This remains CI-only, is not Judge0 CE, is not production-approved, and must never be exposed outside ephemeral CI. Official Judge0 CE v1.13.1 uses judge0/compilers:1.4.0, a linux/amd64 image of about 3 GB built on a Debian Buster 2019 snapshot, and the upstream deployment procedure specifies cgroup v1. The exact C compiler is GCC 9.2.0. Official Judge0 CE remains a separate x86_64/cgroup-v1 worker option; the native ARM64 Isolate path now passes CI app integration, but still needs independent target-host security review. The existing `code-practice-poc.yml` workflow runs the exact GCC 9.2.0 compiler compatibility job on PR updates and supports manual `workflow_dispatch` after the workflow is available on the default branch. Run #179 passed both draft references and all 24 authored tests with GCC 9.2.0 in the official `linux/amd64` image (artifact `16409548384`, digest `sha256:c671c01c15fc125adb7d1634986a7e862767687bede532de85c3751fe7668c31`). The earlier #144 noexec `/tmp` issue and #145 ARM64 `usleep()` fixture issue are both fixed and covered by the full-green #146 run. The workflow now pins the verified digest for reproducibility. This proves compiler compatibility only, not production sandbox certification. See the Judge0 feasibility note.

Run is asynchronous: POST commits the learner job, immutable source snapshot, stdin and PostgreSQL `execution_outbox` intent in one transaction, then returns the platform job ID without making a provider call in the request. When execution is explicitly enabled, an API background dispatcher claims rows with `FOR UPDATE SKIP LOCKED`, commits `SUBMITTING` and a 30-second lease before external I/O, and records provider tokens plus outbox delivery atomically. Two app instances use the same PostgreSQL queue; local integration tests verify exactly one provider submission. Expired submission leases become `AMBIGUOUS` / `RUNNER_SUBMISSION_UNCONFIRMED` and are never automatically replayed. Migration 011 adds a background provider-result poll worker using `FOR UPDATE SKIP LOCKED`, 15-second leases, two-second pending cadence and bounded exponential retry backoff. Authenticated GET can opportunistically claim a due poll but is no longer required for progress. Two-instance poll leases, transient 503 retry and completion without client polling are covered by the PostgreSQL integration suite (207/207 in CI #197 on x64 and ARM64). Current local WIP passes 208/208, including a guard against passing role passwords as psql command-line arguments. Cancellation and terminal-job retention cleanup remain outstanding. Submit runs the private test suite and returns only aggregate results (compile/runtime diagnostics are shown when relevant). Operators can run [`docs/operations/postgresql-runtime-report.sql`](./docs/operations/postgresql-runtime-report.sql) with psql for a read-only snapshot of queue ages, due polls, expired leases, runner-ledger age, relation sizes and PostgreSQL temp-file/transaction statistics. It avoids source, hidden tests, learner identifiers, tokens and results; it is not alerting or a storage quota. Idempotency keys are required; the browser reuses a payload-hash-scoped key for up to ten minutes across page reloads after an ambiguous response, then rotates it for a deliberate new run. Imports permit at most 20 cases, with each stdin/stdout value bounded to 8 KiB. The API admits at most four global active jobs and one active job per learner. Active jobs older than ten minutes fail closed; legacy tokenless jobs without a dispatch intent fail after 15 seconds. There is no periodic terminal-job/retention cleanup worker yet.


## Experimental Isolate 2.7 prototype

A non-blocking GitHub Actions experiment builds pinned Isolate 2.7 directly on native x64 and ARM64 hosted VMs (not inside Docker). Runs #157–#161 verified source build, setuid installation, cgroup-v2 resource controls, seccomp, minimal `/dev` allowlist, filesystem/network isolation, CPU/memory/PID/output limits, block/inode quota enforcement, concurrent boxes and process-tree/cgroup cleanup. Run #163 verified the Judge0-compatible HTTP contract (8/8 each architecture). Runs #175–#179 integrated this host adapter into the real CodeLearn app-container/browser E2E: 25/25 app checks, 18/18 sandbox checks and 8/8 adapter contract checks on both native architectures. The adapter runs as dedicated non-root `codelearn-isolate`, outside `/home/runner`, and is reachable from the app only through the private Docker bridge with a per-run token. This is CI-only evidence, not Judge0 CE and not production approval.

The adapter stores submission tokens/status/results in `clab_recreated.runner_submissions` in the same PostgreSQL cluster as learner data and execution jobs. Migration 009 creates that table and grants the narrow `codelearn_runner` role access. Migration 010 adds durable execution dispatch outbox, state transitions and lease fields; migration 011 adds background result-poll scheduling, lease fencing and retry counters. Completed token/results survive adapter restart; interrupted queued/running rows become `RUNNER_RESTARTED_OUTCOME_UNKNOWN` and are never automatically replayed. Retention is bounded to 10 minutes/1,000 submissions and result JSON to 1 MiB. This supersedes the earlier experimental SQLite journal. The PostgreSQL adapter state path has 27/27 CI smoke tests; execution outbox, background poll worker, two-instance dispatch/poll lease and transient 503 retry tests are included in the 207-check PostgreSQL/Fastify CI suite (the local suite now passes 208/208 with runtime diagnostics, runner privilege and bootstrap credential-argv guards). Native x64/ARM64 [run #197](https://github.com/khanhkit/CodeLearn/actions/runs/48817139458) passed the PostgreSQL-only app, dispatch and background poll path (207/207 checks per architecture), including verified TLS/GSS preflight, live PostgreSQL TLS negative tests and the 25-field runner-role privilege matrix. CI #197 passed 207/207 on x64 and ARM64 with runner TEMP/public-schema denial tests. CI #198 passed 208/208 on x64 and ARM64, including the bootstrap credential-argv guard. Its ARM64 Compose/TLS smoke validates the psql `\getenv` bootstrap. The overall workflow is red only because x64 browser E2E setup received HTTP 403 from the optional Microsoft APT feed before tests ran; CI #199 disables that unused feed and reruns the lane. Both remain CI evidence, not production security approval. Background result polling now runs from the API worker with PostgreSQL `SKIP LOCKED` leases, 15-second per-claim poll leases, two-second pending cadence, bounded exponential retry backoff and a ten-minute job-age ceiling. Authenticated GET can opportunistically claim a due poll but is no longer required for progress. Two API instances share one poll lease; transient 503 retry and no-client-poll completion are covered by the 207-check suite. Independent setuid/cgroup/mount/security review and production operations gates remain open.

Research and security caveats: [`Isolate 2.7 cgroup-v2 sandbox research`](../../docs/research/2026-12-10-isolate-v2-production-sandbox-research.md), [preliminary setuid boundary review](../../docs/research/2026-12-10-isolate-setuid-boundary-review.md) and [execution outbox/worker lease design](../../docs/architecture/2026-12-10-execution-outbox-worker-design.md).

## GitHub Actions live end-to-end verification

Historical [run #179](https://github.com/khanhkit/CodeLearn/actions/runs/48556225150) validated the earlier SQLite-backed adapter only. The PostgreSQL-only topology, migration 011 background poll worker, GSS-disabled verified libpq TLS preflight and live Compose/PostgreSQL TLS test are validated by [run #193](https://github.com/khanhkit/CodeLearn/actions/runs/48779000389). Run #193: native x64/ARM64 PostgreSQL/Fastify 202/202 each, Docker/browser E2E 25/25 each, Isolate sandbox 18/18 + HTTP contract 8/8 each, official GCC 9.2.0, CodeQL, encrypted backup/restore, native ARM64 image build/SBOM/Trivy/Compose smoke and live TLS CA/hostname/role tests all PASS. Artifacts: E2E x64 `16519174507`, ARM64 `16519354492`; app x64 `16518229981`, ARM64 `16519534290`; Isolate x64 `16519443992`, ARM64 `16519049478`; GCC `16518684283`; backup `16520074771`; SBOM `16518939894`; security `16518694779`. `npm run check:postgres-only` runs in both native verification jobs and the Docker build. The local PostgreSQL suite is 204/204 after adding the read-only runtime diagnostics tests; CI run #193 contains the previous 202 checks, and the two diagnostics assertions are queued for CI #194. This validates CI integration only, not production security approval, target-host operations or Judge0 CE deployment.

## Content publication

Admin import JSON records have this shape:

```json
[
  {
    "public": {
      "id": "bt-0001",
      "version": "1",
      "title": "Example",
      "statement": "Problem statement in Markdown",
      "origin": "Source title, item/page and source hash",
      "input": "Input format and constraints",
      "output": "Required output format",
      "examples": [{"input": "1 2\\n", "output": "3\\n"}],
      "tags": ["loops", "input-output"],
      "difficulty": "beginner"
    },
    "private": {
      "tests": [{"input": "1 2\n", "output": "3\n"}],
      "referenceSolution": "private review material",
      "reviewNotes": "private reviewer note",
      "hints": ["Restate the goal and concept.", "Ask a guiding question about changing state.", "Name the subgoal or invariant.", "Write pseudocode for one iteration.", "Complete a partial code structure."]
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

The explicit local-only importer accepts either the array above or a `{ "records": [...] }` wrapper. Optional public `examples` are limited to five input/output pairs (8 KiB per value); they appear in the published problem view, never while a draft is unpublished. Optional private `hints` are limited to five non-empty reviewed strings (4 KiB each); the learner API reveals them one level at a time and returns only previously unlocked hints when an owned attempt is reopened.

```sh
CLAB_MODE=local-poc DATABASE_URL='postgres://…' node_modules/.bin/tsx tools/import-content.ts reviewed-records.json
```

The direct `local-poc` API entry and both explicit CLI tools reject non-loopback database hosts and any URL query/fragment; they are not remote migration/import clients.

It uses the same reviewed-record validation as the admin API and creates drafts only. Import never publishes. Publish requires all six evidence groups, non-empty provenance/input/output contracts, a non-empty reference solution and a non-empty hidden test suite. Evidence is owner-admin-entered metadata, not an independent reviewer identity, legal opinion or automated rights verification; a `passed` flag is not legal clearance. Source-derived exercises whose attribution/rights remain unverified must stay unpublished.

## Current limitations

- No live Judge0 instance is connected or deployed; new sandbox dispatch fails closed with `JUDGE0_NOT_CONFIGURED` or `EXECUTION_DISABLED` unless a provider is configured and explicitly opted in.
- APP_ORIGIN is validated as a bare HTTP(S) origin and normalized before Host/Origin checks and Secure-cookie selection. A configured Judge0 endpoint is validated at startup: HTTP(S) only, no URL credentials/query/fragment, positive integer language ID and a bounded auth token without HTTP header control characters. Invalid configuration prevents startup; a valid URL is still not a health or isolation probe.
- Judge0 response mapping and hidden-test grading are implemented but not yet exercised against a live provider.
- AI tutor is a Markdown preview only; no model provider is connected. Algorithm-diagram rendering and all diagram-library integrations are out of scope; keep explanations in readable Markdown.
- Registration does not yet include email verification, password reset, MFA, guardian consent or a public child-safety/privacy/jurisdiction workflow. Per-process rate-limit buckets are bounded (registration 5/min, login 10/min, execution admission/replay 30/min, job polling 2/sec, historical source downloads 10/min per user, reviewed hints 8/min per attempt). Expired buckets are reclaimed before admitting new keys; when the bucket cap is saturated, new keys fail closed instead of evicting active clients. Limits remain process-local, not durable/distributed, and are not sufficient production abuse controls. Unknown-account login performs a dummy scrypt verification to reduce account-enumeration timing differences. Do not expose this POC to the public internet.
- The PostgreSQL dispatch outbox and background dispatcher are implemented when execution opt-in is enabled. The background provider-result polling worker is implemented in migration 011; cancellation, callbacks and terminal-job cleanup are not implemented. A QUEUED job with no persisted provider token fails closed as SYSTEM_FAILED when polled more than 15 seconds after dispatch began; a token-backed job older than ten minutes also fails closed when polled, and stale active records are expired by the background worker every five seconds. Malformed JSON, malformed batch items, unknown provider status responses and permanent provider 4xx responses (excluding transient 408/409/429) are terminal SYSTEM_FAILED results rather than indefinite RUNNING polls. During polling, transient 5xx/408/409/429 responses remain retryable; submission-time transient or malformed-response failures are terminal `RUNNER_SUBMISSION_UNCONFIRMED` results because provider acceptance may be ambiguous and duplicate dispatch is unsafe; permanent provider 4xx responses are `RUNNER_REJECTED`. Concurrent poll responses use conditional state transitions so a delayed pending response cannot revert a terminal result. Admin catalogue import maps invalid record/evidence payloads to HTTP 400 and immutable-version conflicts to HTTP 409 instead of misreporting them as generic server errors. This recovers the learner-visible state after an API interruption, but cannot discover or cancel an unrecorded provider token. Provider-side run limits still govern process termination.
- Markdown rendering intentionally does not support raw HTML or TeX math; it covers common ChatGPT-style Markdown reading needs without adding an unverified package dependency.
- No source PDF-derived content is preloaded. The catalogue remains empty until reviewed content is imported and published.

## Latest CI verification — 2026-12-08

The isolated CI branch run [#23](https://github.com/khanhkit/KitControl/actions/runs/48100773785) completed successfully on commit `923f5e8cf7b02c469c845a56e323f7633864c46c`: backup/restore security 15/15, unit 25/25, PostgreSQL/Fastify 182/182, launcher smoke, browser E2E 39/39, `npm audit` 0 vulnerabilities, and ARM64 QEMU image build/Compose/API/PostgreSQL/persistent-session smoke. The restore suite now injects a later-table constraint failure and proves earlier inserts roll back atomically. ARM64 image digest: `sha256:11a9db5c18c12d2f9413fa24f7bf40bf7c6cc70fdca9948f5e9b454fcb16550b` (not pushed to a registry). This is CI evidence only; it does not certify production readiness or native ARM64 deployment.

## Latest CI verification — 2026-12-09

Run [#25](https://github.com/khanhkit/KitControl/actions/runs/48206542508) completed SUCCESS on isolated CI commit `b945471be91b17579ded777db0252a7fe15a7d94`: npm audit 0 vulnerabilities, backup security 15/15, unit 25/25, PostgreSQL/Fastify 183/183, launcher, browser 39/39, production build, and ARM64 QEMU image/Compose/API/PostgreSQL/session-restart smoke. The synthetic ~69.4 MiB encrypted backup recorded Node RSS baseline/peak of 366,104,576 / 820,719,616 B; restore baseline/peak 747,601,920 / 820,490,240 B. These are same-process samples without a production cgroup limit and are not a deployment sizing certification. Run #27 [48207773212](https://github.com/khanhkit/KitControl/actions/runs/48207773212) also measured isolated CLI child processes with GNU `time`: backup max RSS 669,048,832 B (~638 MiB), restore 860,860,416 B (~821 MiB), excluding PostgreSQL server memory. No production cgroup limit was applied; this is not a production sizing certification. Run #27 ARM64 QEMU image/Compose/API/PostgreSQL/session-restart smoke also passed; digest `sha256:e2d7199d2e0aec74ad467ac6f2bb58ad10b8e417138cfad94ca6ebf47e471fed` (not pushed to registry). ARM64 digest: `sha256:797265c9801c95f138281f5afa14ddecdabb0a301063bf4c04e5fba5034df97c` (not pushed to a registry).

Run [#80](https://github.com/khanhkit/CodeLearn/actions/runs/48218014658) on public CodeLearn PR #1 completed SUCCESS: backup security 15/15, unit 25/25, PostgreSQL/Fastify 185/185, launcher, browser 39/39, npm audit 0 vulnerabilities, production build and ARM64 QEMU image/Compose/API/PostgreSQL/restart smoke. The restore suite now injects a later-table constraint failure and verifies earlier inserts roll back atomically. The ~72.7 MB synthetic encrypted backup measured isolated CLI max RSS of ~604 MB for backup and ~713 MB for restore (GNU time; excludes PostgreSQL server RSS and no production cgroup limit). These measurements are a capacity warning, not a production sizing certification. Evidence artifact [16242854429](https://github.com/khanhkit/CodeLearn/actions/runs/48218014658/artifacts/16242854429), expires 2026-12-16. PR #1 remains Draft/Open; no merge, registry push or deployment.

Run [#81](https://github.com/khanhkit/CodeLearn/actions/runs/48219184187) also completed SUCCESS after hardening rate-limit bucket saturation. The limiter now reclaims expired buckets and fails closed for new keys when the bounded map remains full, rather than evicting active clients. Both regression tests passed; unit suite is now 27/27, PostgreSQL/Fastify 185/185, backup security 15/15, launcher, browser 39/39, npm audit 0 vulnerabilities, production build and ARM64 QEMU runtime smoke all passed. PR #1 remains Draft/Open; no merge or deployment.

Run [#87](https://github.com/khanhkit/CodeLearn/actions/runs/48221073304) completed SUCCESS after adding defensive validation for stored password hashes. The verifier now accepts only the generated scrypt format/parameters and exact salt/digest lengths; malformed or extreme stored parameters return the same 401 invalid-credentials response rather than throwing. Regression passed. Full suite: unit 27/27, PostgreSQL/Fastify 186/186, backup security 15/15, launcher, browser 39/39, npm audit 0 vulnerabilities, production build and ARM64 QEMU runtime smoke. PR #1 remains Draft/Open; no merge/deployment.

Run [#91](https://github.com/khanhkit/CodeLearn/actions/runs/48224412201) completed SUCCESS with CodeQL v4: no new alerts in changed code. CodeQL's `js/missing-rate-limiting` query is narrowly excluded because it does not model the custom shared Fastify preHandler limiter; all other default CodeQL queries remain enabled. The API now applies a 6,000/min global per-route cap and 120/min per authenticated identity per route, while sensitive routes keep stricter caps. Email validation no longer uses the flagged backtracking regex, and static assets are resolved only after basename/extension validation. Functional suite: backup security 15/15, unit 27/27, PostgreSQL/Fastify 188/188, launcher, browser 39/39, npm audit 0 vulnerabilities, production build and ARM64 QEMU smoke all passed. Rate limits remain process-local, not production distributed controls.

## PostgreSQL learner-data backup / restore

Create a 32-byte random encryption key offline and store it separately from the backup, with owner-only permissions. The key is never generated or stored by the application. The CLI requires `DATABASE_URL` for the app database and, for restore only, a distinct `DATABASE_ADMIN_URL` for the same PostgreSQL cluster. The admin URL is never placed in the app service configuration.

```sh
umask 077
openssl rand -hex 32 > /safe/external/key/codelearn-backup.key
chmod 600 /safe/external/key/codelearn-backup.key
```

Run backup from a one-shot container using the same app image, mounting only the key and external backup directory:

```sh
docker compose -f compose.yaml run --rm --no-deps -T \
  -v /safe/external/key:/backup-key:ro \
  -v /safe/external/backups:/backup:rw \
  --entrypoint node app build/tools/data-backup-cli.js \
  --key-file /backup-key/codelearn-backup.key \
  --output /backup/codelearn-$(date -u +%Y%m%dT%H%M%SZ).clabdb
```

Backups use one PostgreSQL `REPEATABLE READ READ ONLY` snapshot, AES-256-GCM authenticated encryption, a versioned envelope, descriptor-relative path traversal with `O_DIRECTORY`/`O_NOFOLLOW`, atomic no-replace file creation and mode `0600`. The logical snapshot includes all eleven migration hashes, users/password hashes, exercise public/private data, attempts, drafts, hint events, execution jobs, source snapshots, completion records and the adapter `runner_submissions` ledger. Login sessions are deliberately omitted; users must sign in again after restore. Keep the encryption key in a separate protected location and verify a restore drill before relying on the backup.

Restore only into a new database name. `DATABASE_ADMIN_URL` must identify the same cluster as `DATABASE_URL` but use a different PostgreSQL role with permission to create databases (normally the operator-only `postgres` role). Supply that variable only to the one-shot command, never to the app service:

```sh
read -rsp 'PostgreSQL admin URL: ' DATABASE_ADMIN_URL; echo
export DATABASE_ADMIN_URL
docker compose -f compose.yaml run --rm --no-deps -T \
  -v /safe/external/key:/backup-key:ro \
  -v /safe/external/backups:/backup:ro \
  --entrypoint node app build/tools/data-backup-cli.js \
  --key-file /backup-key/codelearn-backup.key \
  --input /backup/codelearn.clabdb \
  --database clab_restore_20261210
unset DATABASE_ADMIN_URL
```

The command creates the target database owned by `clab_app`, grants the `codelearn_runner` role access, applies the exact migrations, checks migration hashes and an empty target, then restores rows in foreign-key order. It drops the newly created target if restore fails; it never overwrites the active database. After independently inspecting the restored database, change `CLAB_PG_DATABASE=clab_restore_20261210` in the untracked `.env` and recreate the app service. Retain the old database until the restored app is verified and the operator approves cutover. This is a tested POC logical backup/restore path, not yet production retention, key-rotation or disaster-recovery certification.

## Source backup / restore

```sh
python3 tools/backup.py --output /safe/external/path/codelearn-source.zip
python3 tools/restore_zip.py /safe/external/path/codelearn-source.zip /safe/new/restore-directory
python3 /safe/new/restore-directory/tools/verify_workspace.py
```

The backup output must be a new path outside the workspace; restore destination must not exist. Archives exclude `.local-data`, `.git`, secret `.env*` files (except `.env.example`), `node_modules`, caches, coverage and build outputs. Safe limits are 19,999 entries, 64 MiB per file and 500 MiB total; restore validates the archive fully before creating the destination. This is a source/workspace snapshot, not a PostgreSQL learner-data backup or proof of production recoverability. Verify the restored manifest before executing restored code.

## Verification

```sh
npm test
npm run build
npm run test:postgres
npm run test:launcher
npm run test:backup
npm run test:browser
```

`npm test` covers pure domain and learner-feedback helpers; it is not proof of the current Fastify/PostgreSQL behavior. The dependency-free backup/restore security suite checks relative symlinks, secret env exclusion, traversal, duplicate members, path collisions, hash validation and optimized-Python guard behavior. The PostgreSQL integration-test source covers the current API and mocked Judge0 contract; the launcher-test source covers native local startup, HttpOnly login, graceful shutdown and session persistence across a process restart; and the browser-test source covers the current UI. Execute all three before accepting the POC. The browser suite additionally requires Python Playwright 1.65.3 and a matching Chromium binary; `npm ci` alone does not install them. CI installs both into the runner temporary directory, runs the browser suite, and uploads browser screenshots/results and launcher evidence as a seven-day workflow artifact. For local runs, create and activate a temporary Python virtualenv, install `tools/requirements-browser.txt`, set `PLAYWRIGHT_BROWSERS_PATH` to a writable browser cache, install Chromium with `python -m playwright install chromium`, then run `npm run test:browser` from that activated environment. Chromium also requires its Linux shared libraries: on Debian/Ubuntu, provision them with `python -m playwright install-deps chromium` as root, or use a pre-provisioned runner image. If Chromium exits because a shared library is missing, record the browser suite as blocked rather than passed. See the [Playwright browser dependencies guide](https://playwright.dev/python/docs/browsers#installing-dependencies).

CI run [47876867396](https://github.com/khanhkit/KitControl/actions/runs/47876867396) on isolated branch `ci/codelearn-autopilot-20261207-2300` (commit `564284f1878f720876edf474fa3e2be10a51b413`) passed: `npm audit` (zero vulnerabilities), 25/25 unit tests, production build, 179/179 PostgreSQL/Fastify checks, launcher restart/session persistence, 15/15 workspace backup/restore security checks and 39/39 browser E2E checks. The PostgreSQL suite now verifies a ~69 MiB encrypted backup remains below the 128 MiB limit and restores the large JSONB value byte-for-byte (SHA-256). The ARM64 job built `linux/arm64` with QEMU, validated Compose loopback defaults and passed container API/PostgreSQL smoke tests, security-posture assertions and session persistence across container restart. Backup/restore tests include descriptor-relative path handling, symlink-parent and writable-output-directory rejection, private restore-input permissions, key/password permissions, oversized-input rejection and failed-restore cleanup. Browser and Docker build evidence were uploaded as workflow artifacts. The run is a private isolated CI branch: it did not modify `main`, open a PR, push an image, connect Judge0 or use real learner data. QEMU image execution is not native ARM64 deployment-host verification. Run #19 [47902606482](https://github.com/khanhkit/KitControl/actions/runs/47902606482) then passed 181/181 PostgreSQL/Fastify checks, retaining 25/25 unit, 39/39 browser, launcher, build and zero-vulnerability results. It adds an adversarial concurrent destination-directory replacement test: the backup CLI either fails closed or writes through its pinned directory descriptor; the attacker-controlled symlink target remains empty. ARM64 QEMU build and container smoke also passed. The image was not pushed. Production readiness, legal review, independent security review, native volume recovery and live sandbox isolation remain separate gates.

## Public CodeLearn PR verification — 2026-12-09

The current KitControl filesystem implementation was mirrored to the public repository [khanhkit/CodeLearn](https://github.com/khanhkit/CodeLearn), PR [#1](https://github.com/khanhkit/CodeLearn/pull/1), on branch `poc/initial-implementation`, commit `8aeb8ff641a9e7af114e478706d1282d8a098ec7`. GitHub Actions run [#75](https://github.com/khanhkit/CodeLearn/actions/runs/48214844533) completed SUCCESS: npm audit (0 vulnerabilities), backup security 15/15, unit 25/25, build, PostgreSQL/Fastify 185/185, launcher, browser 39/39, and ARM64 QEMU image/Compose/API/PostgreSQL/session-restart smoke. Image digest `sha256:ba837313dfa5f8d718567d9379ab21fa1e1f25fad822272f3717f4b1707148ac`; not pushed to a registry. Evidence artifact [16241808812](https://github.com/khanhkit/CodeLearn/actions/runs/48214844533/artifacts/16241808812), expires 2026-12-16.

The public branch now includes source-derived candidate drafts and their private tests/reference material, plus readiness and handoff evidence. These tasks remain unpublished in the application. The test IO is visible to GitHub readers; this is an accepted data-as-code tradeoff, not repository-level confidentiality. If the requirement changes, move/encrypt the assets before real learner grading. The older 101-preview archive still omits its original private assets and is not importable. No real learner data, live Judge0 or deployment is included.

### Follow-up backup allocation optimization — public CodeLearn run #77

Run [#77](https://github.com/khanhkit/CodeLearn/actions/runs/48216396975) passed on commit `414b1aa073e546cff38e53a3b7fd4ee85e6798cb`. The backup builder no longer creates a temporary `JSON.stringify(rows)` string for every table; PostgreSQL row-size estimates are used only for early rejection and `seal()` remains the exact serialized-envelope cap. All CI suites remained green (backup 15/15, unit 25/25, PostgreSQL/Fastify 185/185, browser 39/39, launcher/build/audit and ARM64 QEMU smoke). On the same 72,748,553-byte payload, isolated CLI max RSS was 604,680,192 B (backup) and 715,177,984 B (restore). This is only ~0.14% / ~0.75% below run #75, not a material measured memory reduction; the optimization removes one redundant temporary allocation but full object/payload/cipher buffers remain. PostgreSQL server memory is excluded and no cgroup cap was applied. ARM64 image digest `sha256:fb5b6471b5f5b5c6e160ca1c0344c29f465cf20deed7a1c8e7eeae7d34c2a273`; not pushed. Artifact `16242403883`. PR #1 remains Draft/Open; `main` unchanged.


## Latest CI update — native ARM64 and route throttling (2026-12-09)

Public PR [#1](https://github.com/khanhkit/CodeLearn/pull/1): runs [#93](https://github.com/khanhkit/CodeLearn/actions/runs/48246567570) and [#94](https://github.com/khanhkit/CodeLearn/actions/runs/48246876513) passed. GitHub Actions now executes the full PostgreSQL/Fastify, launcher and browser suites on `ubuntu-24.04-arm` (native `aarch64`, Node `arm64`) as well as x64. PostgreSQL/Fastify passed 189/189 on both architectures; the new integration test sends 121 concurrent requests to a single authenticated route and proves request 121 receives HTTP 429. Native ARM64 Docker build/load and constrained runtime smoke also passed (1 vCPU, 1 GiB RAM, 128 PIDs, non-root, read-only root, drop capabilities, no-new-privileges and restart health). CodeQL v4 passed.

Run [#96](https://github.com/khanhkit/CodeLearn/actions/runs/48247840747) passed the complete 189-check PostgreSQL/Fastify suite inside a native ARM64 2 GiB no-swap Docker cgroup. Whole-container peak was 1,992,855,552 B (~1.86 GiB, 92.8% of cap); pre-test peak 84,967,424 B. The measurement includes setup, PostgreSQL service, integration harness and backup/restore CLI child processes, so it is combined-stack evidence rather than isolated backup RSS. Run #95 failed before workload start because the cgroup mount is read-only; it was a measurement-harness issue, not an OOM/application failure. Run #97, later superseded before completion, attempted a 3 GiB sampled measurement. Run #98 includes the corrected 3 GiB cgroup measurement and new Trivy image SBOM/CVE checks; results are pending. The ~72.7 MB synthetic backup still measured isolated CLI RSS around 604 MB backup / 713 MB restore, excluding PostgreSQL; streaming/bounded-memory verification and production recovery controls remain open.

PR #1 remains Draft/Open; `main` is unchanged. No merge, registry push, deployment, public service exposure, live Judge0 or real learner data.


## Container hardening and capacity update — 2026-12-09

Public PR run [#100](https://github.com/khanhkit/CodeLearn/actions/runs/48249504567): CodeQL, x64 full suite and native ARM64 full suite passed; PostgreSQL/Fastify 189/189 on both architectures. The 3 GiB/no-swap ARM64 cgroup test also passed 189/189. Sampling every 20 ms recorded 1,995,251,712 B workload peak and cgroup `memory.peak` 2,001,653,760 B; `oom`, `oom_kill` and `oom_group_kill` remained 0. This is the combined PostgreSQL + API/integration + backup/restore workload, not isolated backup memory.

The same run produced a CycloneDX SBOM and Trivy v0.77.0 report for the native ARM64 container. It found 45 HIGH/CRITICAL package findings across 32 unique CVEs: 28 affected-package entries had an upstream fixed version and 17 did not. The report includes multiple findings in the bundled npm CLI `tar@7.5.22` plus Debian Bookworm OS packages. This is a real image gate failure; it is not waived. Evidence artifact [16258725420](https://github.com/khanhkit/CodeLearn/actions/runs/48249504567/artifacts/16258725420); SBOM artifact [16258597136](https://github.com/khanhkit/CodeLearn/actions/runs/48249504567/artifacts/16258597136).

The container was changed on the PR branch to Node 24.23.0 / Debian Trixie, with current OS packages, and the app image contains no PostgreSQL server and invokes `node build/apps/api/src/start.js` directly. Public CI run [#101](https://github.com/khanhkit/CodeLearn/actions/runs/48250377670) was in progress after this change; no vulnerability reduction or Docker smoke pass is claimed until it completes.

PR #1 remains Draft/Open; `main` is unchanged. No merge, image push, service deployment, public exposure, live Judge0 or real learner data.


## Autopilot update — run #101 and immutable CI pinning (2026-12-09)

Public PR [#1](https://github.com/khanhkit/CodeLearn/pull/1), head `eede65a4ca794b2c8d9debb07adbc5e0bb2e88a7` (not merged). GitHub Actions [run #101](https://github.com/khanhkit/CodeLearn/actions/runs/48250377670) completed SUCCESS: x64 + native ARM64 suites, CodeQL v4, 3 GiB/no-swap native ARM64 cgroup backup/restore integration, native ARM64 Docker build and constrained runtime smoke all passed. Both architectures: backup security 15/15, unit/domain 27/27, PostgreSQL/Fastify 189/189, browser 39/39, launcher/build/audit passed.

### Container supply-chain outcome

The runtime image moved to `node:24.23.0-trixie-slim` (Debian 13.8), upgrades OS packages, removes npm/npx/Corepack/Yarn and invokes `node build/apps/api/src/start.js` directly. Native ARM64 Trivy v0.77.0 generated CycloneDX, JSON and SARIF. The report contains 46 HIGH/CRITICAL affected-package findings across 11 unique CVEs; **none has a fixed version according to the Trivy DB at scan time**. The gate therefore passes the explicit policy that blocks fixed HIGH/CRITICAL findings, while retaining all 46 unfixed records in SARIF and the JSON/SBOM evidence. This is not a zero-CVE image and not an exception/suppression. Security artifact [16257209605](https://github.com/khanhkit/CodeLearn/actions/runs/48250377670/artifacts/16257209605); SBOM [16257718560](https://github.com/khanhkit/CodeLearn/actions/runs/48250377670/artifacts/16257718560).

### Native ARM64 memory measurement

Under a 3 GiB no-swap cgroup, run #101 passed 189/189 checks. 20 ms sampled peak: 1,984,614,400 B; `memory.peak`: 1,991,073,792 B; `oom=0`, `oom_kill=0`, `oom_group_kill=0`. This measures the combined PostgreSQL + API/integration + backup/restore child-process workload, not isolated backup memory. 3 GiB is only the observed CI bound for this fixture, not production capacity certification.

### CI workflow supply-chain hardening

The workflow now pins direct Actions dependencies to immutable 40-character commit SHAs (checkout, setup-node, setup-python, upload-artifact, Buildx, build-push, CodeQL), with the Trivy Action already pinned to a verified release commit. Native ARM64 build now also asserts Node 24.23.0 / Debian 13 and absence of npm, npx, Yarn and Corepack in the final image; it records image size. Run [#102](https://github.com/khanhkit/CodeLearn/actions/runs/48251361630) verifies these workflow-only changes and was in progress when this note was written.

PR remains Draft/Open, `main` is unchanged at `dac4a0a8d95834ada47e632c3da4c2ad4a0a4524`. No merge, registry push, deployment, public service exposure, live Judge0 or real learner data.


## Workflow pinning and Distroless evaluation — 2026-12-09

Run [#102](https://github.com/khanhkit/CodeLearn/actions/runs/48251361630) completed SUCCESS for commit `3e9e1eef4410d84d00fe09670eb45628e6f42138`. Direct third-party Actions used by the workflow are pinned to immutable commit SHAs; CI asserts the final runtime has Node 24.23.0 / Debian 13, contains no npm/npx/Yarn/Corepack, and records a native ARM64 image size of 368,228,356 bytes (~351 MiB). x64 + native ARM64, CodeQL, 3 GiB cgroup and locked-down native Docker runtime smoke all passed.

An experimental `runtime-distroless` stage now uses Google's official Node 24 / Debian 13 nonroot image. It is not the default Dockerfile target and Compose still builds the regular Trixie runtime. The experiment runs on native ARM64 and independently scans its SBOM/CVEs and verifies the app, PostgreSQL service, `/data` named volume, health and restart. Run [#103](https://github.com/khanhkit/CodeLearn/actions/runs/48252038782) was superseded by the newer workflow. Run [#104](https://github.com/khanhkit/CodeLearn/actions/runs/48252148394) is the current evaluation; do not select the Distroless target unless the full native ARM64 job and its artifact prove it works.


### Distroless evaluation correction — run #104 / retry #105 (2026-12-09)

Run #104 passed both functional suites, CodeQL, the regular Trixie image/Trivy/Compose/runtime smoke and the native ARM64 3 GiB cgroup test. The experimental Distroless image built successfully for ARM64, but its package-content probe failed before application startup: the test explicitly overrode the image entrypoint with the bare command `node`, which is not on the minimal image PATH. This is a harness invocation error, not evidence of a PostgreSQL/application runtime failure or a Distroless pass. The candidate check now invokes the image's inherited Node entrypoint; its healthcheck calls `/nodejs/bin/node`. Run #105 is the corrected rerun. Regular Trixie remains the default; do not adopt Distroless until the corrected app/DB/volume/health/restart and scan evidence all pass.


## Distroless native ARM64 result — run #105 / run #106 retry (2026-12-09)

Run [#105](https://github.com/khanhkit/CodeLearn/actions/runs/48252822100) passed x64 + native ARM64 app suites, CodeQL, regular Trixie image/scan/runtime smoke and the 3 GiB cgroup suite. The separate Distroless target built on native ARM64; runtime-content checks passed (Node `v24.23.0`, UID 65532, no tested shell/package-manager paths). Its Trivy v0.77.0 report contained **0 HIGH/CRITICAL findings** and its image size was **237,617,692 bytes**, compared with **368,228,356 bytes** for the regular Trixie runtime (~35.5% smaller). Artifact: [16259568103](https://github.com/khanhkit/CodeLearn/actions/runs/48252822100/artifacts/16259568103).

The Distroless candidate startup failure in historical run #106 concerned the previous embedded-PostgreSQL image design. The entire candidate and its workflow job have since been retired; it is not part of the current Dockerfile or deployment path.


## Run #106 final candidate result — 2026-12-09

[Run #106](https://github.com/khanhkit/CodeLearn/actions/runs/48253730606) completed with every baseline job green: x64 suite, native ARM64 suite, CodeQL v4, regular Trixie Docker build/Trivy/security smoke and 3 GiB/no-swap cgroup benchmark. The Distroless target also built; Node `v24.23.0`, UID `65532`, no tested package manager/shell paths, zero HIGH/CRITICAL Trivy findings, image size `237,617,692 B` and named-volume preflight `uid=65532 gid=65532 mode=0700` all passed. It nevertheless failed at PostgreSQL initialization: `initdb` could not execute `/app/node_modules/@embedded-postgres/linux-arm64/native/bin/postgres` (`No such file or directory`). The mode fix worked; the remaining issue is missing/broken Postgres binary layout in the Distroless runtime. Candidate is not deployable and was not selected. Keep regular Node Trixie runtime as default. Do not claim Distroless app/health/restart success.
