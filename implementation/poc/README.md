# Code Practice Platform — POC 0.6.0

This is the active implementation copy under the KitControl CodePracticePlatform research project. It is a local POC, not a public-service security certification.

## Implemented

- React 19 + TypeScript + Vite frontend and Fastify 5 API.
- Embedded PostgreSQL 18.6 for local POC persistence.
- Email/password learner registration and login; passwords use Node.js scrypt, sessions use random HttpOnly cookies, CSRF and same-origin checks.
- Owner-admin bootstrap from environment variables. An existing owner-admin without a password is provisioned once; an existing password is never silently reset on restart.
- Public catalogue returns published records only. Admin import creates immutable unpublished drafts; publication requires source/provenance, rights, statement, explicit input/output contracts, a non-empty reference solution, tests and reviewer evidence.
- Owner-admin catalogue view includes per-group review evidence for draft inspection; malformed evidence payloads and empty/whitespace-only evidence strings are rejected on import and publication revalidates non-empty evidence. Import remains draft-only. A separate owner-admin-only review endpoint and UI show private hidden-test inputs/expected outputs, reference solution and reviewer notes; learner/public routes never return these fields.
- Draft review also shows a five-part publication-readiness checklist for the six evidence groups, provenance, I/O contract, reference solution and hidden tests. This is a UI mirror only; the API publication gate remains authoritative and owner-entered evidence is not independent legal/rights clearance.
- Attempt ownership, draft revision/CAS, visible unsaved-state warning and automatic draft save before navigation, Run, Submit or logout; a private reviewed five-stage hint ladder with sequential unlock and owner-only QA; any revealed hint classifies an accepted completion as guided, and revisiting earlier hints never reduces the unlocked level; a learner progress view showing accepted independent/guided completions only after an accepted Submit; a later independent completion promotes an earlier guided record, and progress never downgrades. Each Run/Submit also stores an owner-scoped immutable source snapshot and SHA-256 digest; migration 006 rejects snapshot updates, and migration 007 enforces owner/attempt consistency with composite foreign keys; migration 008 enforces that execution jobs and completion evidence retain the exact exercise/version selected by their attempt; deletion remains available for explicit retention/erasure after dependent execution jobs are removed.
- Reusable Markdown renderer for headings, paragraphs, lists, blockquotes, links, tables, inline code and fenced code blocks with copy action. Raw HTML is not rendered.
- Run/submit API boundary integrated with a server-configured Judge0 CE HTTP endpoint. Job tokens and hidden expected outputs remain server-side; clients can poll normalized results. Submission returns only aggregate test counts/verdict. The learner UI classifies compile/runtime/timeout/wrong-answer/accepted/system states in plain Vietnamese and never invents diagnostics or treats sandbox failure as learner failure.
- Health is deliberately conservative: `execution` remains `false` in this POC; `executionConfigured` reports whether a URL is set, `executionOptIn` reports the separate operator switch, and `executionProviderHealth` remains `not-probed` because health checks do not call Judge0 or assert live isolation.
- Server-owned C17 resource profile: `-std=c17 -O0 -Wall -Wextra`, CPU 2s, wall 5s, memory 128 MiB aggregate, stack 32 MiB, process/thread cap 16, stdout/stderr/runner file cap 256 KiB, bounded source/stdin. Network is explicitly disabled per submission; the Judge0 deployment and host firewall must also enforce no egress.

## Data-as-Code content bank

The versioned question bank is in [`content/`](content/README.md), including the user-provided source PDF and raw extraction, the historical 101-record safe-field archive, and the two complete current draft records with problem statements, I/O contracts, constraints, public examples, every testcase input/expected output, C reference solutions, progressive hints, review evidence and per-version assessment rubrics. The 101-record archive lacks its omitted private test/reference assets and is not importable; the two current records remain unpublished. These records are the source used to rebuild the PostgreSQL `private_data` JSONB field through `tools/import-content.ts`; the database backup/restore includes that field. `npm run content:validate` checks the manifest, draft status, example/test consistency and weighted-rubric invariants. Use `npm run content:import -- <json-file>` after local migrations to rebuild the content rows.

The repo is public. The record's `private` section means admin-only inside the running app, not private from GitHub. The current two candidates remain unpublished with all six evidence groups pending. The exact learner score is calculated server-side from versioned testcase weights; learners receive aggregate score and criterion results, never hidden input/expected output. The checker and normalization contract are versioned.

Only future LLM credentials belong in deployment secrets / untracked `.env`. `LLM_API_KEY` is a reserved placeholder only; no LLM provider is connected or configured in this POC. Never commit a populated `.env` or key.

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

Open `http://127.0.0.1:8788`. The application applies explicit migrations on first launch. Keep the owner password outside source control. Local mode binds to loopback by default. To load the repository-owned question bank, leave this process running and follow the two-terminal import steps in [`content/README.md`](content/README.md).

## Docker Compose

Copy `.env.example` to `.env`, set a unique owner email/password, then:

```sh
docker compose -f compose.yaml build
docker compose -f compose.yaml up -d
docker compose -f compose.yaml logs -f app
```

Open `http://127.0.0.1:8788`. Data persists in the named `code-practice-poc-data` volume. `down -v` deletes it and should only be used for an intentional reset. `CLAB_PG_DATABASE` defaults to `postgres`; after an isolated restore, it can point the app at the newly restored database without overwriting the previous one.

`APP_ORIGIN` defaults to `http://127.0.0.1:8788`. For a private HTTPS reverse proxy, set it to the exact external origin in `.env` (for example, `https://codelearn.example.com`); the host port remains bound to loopback and TLS terminates outside the app container. Do not create a public DNS route or enable a tunnel until a mandatory Cloudflare Access allowlist is active and the browser, persistence, backup/restore and rollback gates have passed. A tunnel by itself is not authentication.

See [`docs/deployment/private-poc-runbook.md`](docs/deployment/private-poc-runbook.md) for the local Docker verification, rollback and private Cloudflare preview sequence. Docker Compose import uses the owner-admin JSON import screen; the direct CLI importer is intentionally local-loopback-only.

With an HTTPS `APP_ORIGIN`, the API emits `Strict-Transport-Security: max-age=31536000` and marks session cookies `Secure`; local HTTP mode does not emit HSTS. The application container is non-root, read-only except `/data` and bounded `/tmp`, drops capabilities, sets `no-new-privileges`, and is CPU-limited. The image creates `/data` as mode `0700` owned by `node`. The local launcher requires an owner-owned, non-symlink data directory with mode `0700`, an owner-only non-symlink PostgreSQL password file, and an owner-owned non-symlink `PG_VERSION` marker inside a private PostgreSQL directory. It rejects symlinks anywhere in the configured data path, refuses insecure existing database paths without chmod/chown, and validates distinct TCP ports before creating data files. In `local-poc` mode it also refuses non-loopback bind addresses/origins and an `APP_ORIGIN` port that differs from the listening port. `docker-poc` may use an external HTTPS reverse-proxy origin/port while the container serves HTTP behind the proxy; TLS termination is outside the container. No compiler or learner-code process runs inside the application container.

Authenticated learners and the owner-admin can view their own completion totals, the six most recent completed problem versions, and the five most recently active attempts, ordered by draft saves, hint exposure and Run/Submit activity. A recent attempt resumes its exact attempt ID, draft revision, latest public execution state/result and up to ten recent Run/Submit results and owner-only download of each immutable source snapshot with SHA-256 metadata (never provider tokens); learners can also start a fresh independent attempt without overwriting earlier work. The editor inserts four spaces for Tab and supports Ctrl/Cmd+S. Unsaved source changes are saved through revision CAS before navigation, Run, Submit or logout; a failed/conflicting save blocks that action and a browser close warns while changes remain unsaved. Progress is sourced from accepted Submit records only; Run, retries and hint usage do not count as completion. Reviewed hints are private to the problem version, sequentially unlocked, and visible to learners only after they request the corresponding level.

## Judge0 CE configuration

Execution is disabled by default. Setting `JUDGE0_URL` and `JUDGE0_TOKEN` only configures the provider; it does not enable dispatch. Set `JUDGE0_EXECUTION_ENABLED=true` only after independently validating a dedicated isolated Judge0 CE deployment. Without that explicit opt-in, new Run/Submit requests fail with `EXECUTION_DISABLED`. Set `JUDGE0_TOKEN` server-side if the private Judge0 deployment requires it; the adapter sends it in Judge0's default `X-Auth-Token` header and rejects provider JSON responses above 16 MiB before buffering the complete body. Default C language ID is 50 (C, GCC 9.2.0 in the current Judge0 CE language list); override only after verifying the configured instance’s `/languages` list.

**Do not point this at a public/shared judge service.** Use a dedicated isolated Judge0 host/VM or worker environment, restrict ingress to the CodeLearn backend, disable network egress in Judge0 configuration and at infrastructure level. Set `ALLOW_ENABLE_NETWORK=false`, `ENABLE_NETWORK=false`, `MAX_FILE_SIZE=256`, `MAX_MAX_FILE_SIZE=256`, and align `MAX_CPU_TIME_LIMIT=2`, `MAX_WALL_TIME_LIMIT=5`, `MAX_MEMORY_LIMIT=131072`, `MAX_STACK_LIMIT=32768`, `MAX_MAX_PROCESSES_AND_OR_THREADS=16`, `ENABLE_PER_PROCESS_AND_THREAD_TIME_LIMIT=false`, `ALLOW_ENABLE_PER_PROCESS_AND_THREAD_TIME_LIMIT=false`, `ENABLE_PER_PROCESS_AND_THREAD_MEMORY_LIMIT=false`, and `ALLOW_ENABLE_PER_PROCESS_AND_THREAD_MEMORY_LIMIT=false`. This ensures Judge0 rejects a submission that asks for more than the platform profile; the 256 KiB Isolate file-size limit also bounds stdout/stderr and compile-output files. Test timeout, process/memory/output exhaustion, worker cleanup, cross-job isolation and queue behavior. Judge0's privileged worker model must not share the application host or its PostgreSQL data. The backend adapter has not yet been validated against a live Judge0 deployment; no live compile/run is claimed.

Run is asynchronous: POST returns a platform job ID; poll `GET /api/execution-jobs/:id`. Submit runs the private test suite and returns only aggregate results (compile/runtime diagnostics are shown when relevant). Idempotency keys are required; the browser reuses a payload-hash-scoped key for up to ten minutes across page reloads after an ambiguous response, then rotates it for a deliberate new run. A missing/invalid test suite blocks Submit; imports permit at most 20 cases, with each stdin/stdout value bounded to 8 KiB. The API admits at most four global active jobs and one active job per learner. A QUEUED job without a persisted provider token fails after 15 seconds when polled; any provider-backed job older than ten minutes fails closed as SYSTEM_FAILED when polled. The next admission also expires tokenless QUEUED jobs older than 15 seconds and any active job older than ten minutes, so a closed browser cannot hold the learner queue indefinitely. There is no background cleanup worker.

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
      "constraints": "Documented input bounds",
      "examples": [{"input": "1 2\n", "output": "3\n"}],
      "tags": ["loops", "input-output"],
      "difficulty": "beginner"
    },
    "private": {
      "tests": [{"id":"sample-1","input": "1 2\n", "output": "3\n", "points":100,"criterionId":"correctness","visibility":"hidden"}],
      "assessment": {"version":"1.0.0","scoringMode":"weighted-testcases","totalPoints":100,"passingPoints":100,"checker":{"id":"exact-output","version":"1.0.0","normalization":"c17-stdout-v1"},"criteria":[{"id":"correctness","label":"Correctness","points":100}]},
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
CLAB_MODE=local-poc DATABASE_URL='postgres://…' npm run content:import -- reviewed-records.json
```

The direct `local-poc` API entry and both explicit CLI tools reject non-loopback database hosts and any URL query/fragment; they are not remote migration/import clients.

It uses the same reviewed-record validation as the admin API and creates drafts only. Import never publishes. Publish requires all six evidence groups, non-empty provenance/input/output contracts, a non-empty reference solution, a non-empty hidden test suite and a valid versioned scoring rubric. Evidence is owner-admin-entered metadata, not an independent reviewer identity, legal opinion or automated rights verification; a `passed` flag is not legal clearance. Source-derived exercises whose attribution/rights remain unverified must stay unpublished.

## Current limitations

- No live Judge0 instance is connected or deployed; new sandbox dispatch fails closed with `JUDGE0_NOT_CONFIGURED` or `EXECUTION_DISABLED` unless a provider is configured and explicitly opted in.
- APP_ORIGIN is validated as a bare HTTP(S) origin and normalized before Host/Origin checks and Secure-cookie selection. A configured Judge0 endpoint is validated at startup: HTTP(S) only, no URL credentials/query/fragment, positive integer language ID and a bounded auth token without HTTP header control characters. Invalid configuration prevents startup; a valid URL is still not a health or isolation probe.
- Judge0 response mapping and hidden-test grading are implemented but not yet exercised against a live provider.
- AI tutor is a Markdown preview only; no model provider is connected. Algorithm-diagram rendering and all diagram-library integrations are out of scope; keep explanations in readable Markdown.
- Registration does not yet include email verification, password reset, MFA, guardian consent or a public child-safety/privacy/jurisdiction workflow. Per-process rate-limit buckets are bounded (registration 5/min, login 10/min, execution admission/replay 30/min, job polling 2/sec, historical source downloads 10/min per user, reviewed hints 8/min per attempt). Expired buckets are reclaimed before admitting new keys; when the bucket cap is saturated, new keys fail closed instead of evicting active clients. Limits remain process-local, not durable/distributed, and are not sufficient production abuse controls. Unknown-account login performs a dummy scrypt verification to reduce account-enumeration timing differences. Do not expose this POC to the public internet.
- No automated queue worker, cancellation, provider callback or background cleanup is implemented; job polling reconciles provider state on demand. A QUEUED job with no persisted provider token fails closed as SYSTEM_FAILED when polled more than 15 seconds after dispatch began; a token-backed job older than ten minutes also fails closed when polled, and stale active records are expired on the next job admission. Malformed JSON, malformed batch items, unknown provider status responses and permanent provider 4xx responses (excluding transient 408/409/429) are terminal SYSTEM_FAILED results rather than indefinite RUNNING polls. During polling, transient 5xx/408/409/429 responses remain retryable; submission-time transient or malformed-response failures are terminal `RUNNER_SUBMISSION_UNCONFIRMED` results because provider acceptance may be ambiguous and duplicate dispatch is unsafe; permanent provider 4xx responses are `RUNNER_REJECTED`. Concurrent poll responses use conditional state transitions so a delayed pending response cannot revert a terminal result. Admin catalogue import maps invalid record/evidence payloads to HTTP 400 and immutable-version conflicts to HTTP 409 instead of misreporting them as generic server errors. This recovers the learner-visible state after an API interruption, but cannot discover or cancel an unrecorded provider token. Provider-side run limits still govern process termination.
- Markdown rendering intentionally does not support raw HTML or TeX math; it covers common ChatGPT-style Markdown reading needs without adding an unverified package dependency.
- No source PDF-derived content is preloaded. The catalogue remains empty until reviewed content is imported and published.

## Latest CI verification — 2026-12-08

The isolated CI branch run [#23](https://github.com/khanhkit/KitControl/actions/runs/48100773785) completed successfully on commit `923f5e8cf7b02c469c845a56e323f7633864c46c`: backup/restore security 15/15, unit 25/25, PostgreSQL/Fastify 182/182, launcher smoke, browser E2E 39/39, `npm audit` 0 vulnerabilities, and ARM64 QEMU image build/Compose/API/PostgreSQL/persistent-session smoke. The restore suite now injects a later-table constraint failure and proves earlier inserts roll back atomically. ARM64 image digest: `sha256:11a9db5c18c12d2f9413fa24f7bf40bf7c6cc70fdca9948f5e9b454fcb16550b` (not pushed to a registry). This is CI evidence only; it does not certify production readiness or native ARM64 deployment.

## Latest CI verification — 2026-12-09

Run [#25](https://github.com/khanhkit/KitControl/actions/runs/48206542508) completed SUCCESS on isolated CI commit `b945471be91b17579ded777db0252a7fe15a7d94`: npm audit 0 vulnerabilities, backup security 15/15, unit 25/25, PostgreSQL/Fastify 183/183, launcher, browser 39/39, production build, and ARM64 QEMU image/Compose/API/PostgreSQL/session-restart smoke. The synthetic ~69.4 MiB encrypted backup recorded Node RSS baseline/peak of 366,104,576 / 820,719,616 B; restore baseline/peak 747,601,920 / 820,490,240 B. These are same-process samples without a production cgroup limit and are not a deployment sizing certification. Run #27 [48207773212](https://github.com/khanhkit/KitControl/actions/runs/48207773212) also measured isolated CLI child processes with GNU `time`: backup max RSS 669,048,832 B (~638 MiB), restore 860,860,416 B (~821 MiB), excluding PostgreSQL server memory. No production cgroup limit was applied; this is not a production sizing certification. Run #27 ARM64 QEMU image/Compose/API/PostgreSQL/session-restart smoke also passed; digest `sha256:e2d7199d2e0aec74ad467ac6f2bb58ad10b8e417138cfad94ca6ebf47e471fed` (not pushed to registry). ARM64 digest: `sha256:797265c9801c95f138281f5afa14ddecdabb0a301063bf4c04e5fba5034df97c` (not pushed to a registry).

Run [#80](https://github.com/khanhkit/CodeLearn/actions/runs/48218014658) on public CodeLearn PR #1 completed SUCCESS: backup security 15/15, unit 25/25, PostgreSQL/Fastify 185/185, launcher, browser 39/39, npm audit 0 vulnerabilities, production build and ARM64 QEMU image/Compose/API/PostgreSQL/restart smoke. The restore suite now injects a later-table constraint failure and verifies earlier inserts roll back atomically. The ~72.7 MB synthetic encrypted backup measured isolated CLI max RSS of ~604 MB for backup and ~713 MB for restore (GNU time; excludes PostgreSQL server RSS and no production cgroup limit). These measurements are a capacity warning, not a production sizing certification. Evidence artifact [16242854429](https://github.com/khanhkit/CodeLearn/actions/runs/48218014658/artifacts/16242854429), expires 2026-12-16. PR #1 remains Draft/Open; no merge, registry push or deployment.

## PostgreSQL learner-data backup / restore

Create a 32-byte random encryption key offline and store it separately from the backup, with owner-only permissions. The key is never generated or stored by the application. The Linux backup CLI requires an external destination directory owned by the current user, with no group/other write permission and no symlink path components; restore input must be a regular owner-only file. It uses `/proc/self/fd` directory descriptors and fails closed if the required Linux primitives are unavailable. It never overwrites an existing file:

```sh
umask 077
openssl rand -hex 32 > /safe/external/key/codelearn-backup.key
chmod 600 /safe/external/key/codelearn-backup.key
npm run backup:data -- --key-file /safe/external/key/codelearn-backup.key --output /safe/external/backups/codelearn-$(date -u +%Y%m%dT%H%M%SZ).clabdb
```

For Docker, run the same command inside the running app container with the key and destination mounted read-only/read-write respectively. Backups use one PostgreSQL `REPEATABLE READ READ ONLY` snapshot, AES-256-GCM authenticated encryption, a versioned envelope, descriptor-relative path traversal with `O_DIRECTORY`/`O_NOFOLLOW`, atomic no-replace file creation and mode `0600`. The logical snapshot includes the eight migration hashes, users/password hashes, exercise public/private data, attempts, drafts, hint events, execution jobs, source snapshots and completion records. Login sessions are deliberately omitted; users must sign in again after restore. Keep the encryption key in a separate protected location and verify a restore drill before relying on the backup.

Restore only into a new, isolated database name. The command creates that database, applies the exact local migrations, checks migration hashes and an empty target, then restores rows in foreign-key order. It drops the newly created target if restore fails; it never overwrites the active database:

```sh
npm run backup:data -- --key-file /safe/external/key/codelearn-backup.key --input /safe/external/backups/codelearn.clabdb --database clab_restore_20261207
```

After independently inspecting the restored database, set `CLAB_PG_DATABASE=clab_restore_20261207` in the app environment and restart the application. Retain the old database until the restored app has been verified and the operator approves cutover. This is a tested POC logical backup/restore path, not yet a production retention, key-rotation or disaster-recovery certification.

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

The public branch intentionally excludes source-derived candidate drafts, private tests/reference material, internal evidence, handoffs and reviews. PostgreSQL catalogue seed tests now use synthetic fixtures only. The ~72.75 MB encrypted backup measured isolated CLI maximum RSS of 605,515,776 B for backup and 720,547,840 B for restore; these exclude PostgreSQL server memory and were not measured under a production cgroup limit. This is not production memory certification. PR #1 remains Draft/Open; `main` remains unchanged at `dac4a0a8d95834ada47e632c3da4c2ad4a0a4524`. No image push, deployment, public service exposure, live Judge0 or real learner data.

### Follow-up backup allocation optimization — public CodeLearn run #77

Run [#77](https://github.com/khanhkit/CodeLearn/actions/runs/48216396975) passed on commit `414b1aa073e546cff38e53a3b7fd4ee85e6798cb`. The backup builder no longer creates a temporary `JSON.stringify(rows)` string for every table; PostgreSQL row-size estimates are used only for early rejection and `seal()` remains the exact serialized-envelope cap. All CI suites remained green (backup 15/15, unit 25/25, PostgreSQL/Fastify 185/185, browser 39/39, launcher/build/audit and ARM64 QEMU smoke). On the same 72,748,553-byte payload, isolated CLI max RSS was 604,680,192 B (backup) and 715,177,984 B (restore). This is only ~0.14% / ~0.75% below run #75, not a material measured memory reduction; the optimization removes one redundant temporary allocation but full object/payload/cipher buffers remain. PostgreSQL server memory is excluded and no cgroup cap was applied. ARM64 image digest `sha256:fb5b6471b5f5b5c6e160ca1c0344c29f465cf20deed7a1c8e7eeae7d34c2a273`; not pushed. Artifact `16242403883`. PR #1 remains Draft/Open; `main` unchanged.

Read [`../../docs/2026-12-09-private-beta-readiness.md`](../../docs/2026-12-09-private-beta-readiness.md) for the current private-beta gate matrix and blockers.
