# Code Practice Platform — Architecture Decision Record

- Date: 2026-12-04 ICT
- Architecture version: 1.0
- Status: **Approved for local POC implementation**; not approved for public launch or production
- Product scope: public self-paced C practice for beginners aged 12–20; one owner-admin; guest discovery; competitive ranking retained in the product design but not implemented in this POC
- Source of truth: KitControl project filesystem
- Implementation branch: `implementation/poc`
- Reuse baseline: recovered `C Lab POC0.4 recreated`; original recovery snapshot remains immutable under `poc-reuse/archive-files/active/poc-recreated-0.4`

## 1. Architecture intent

Build the smallest end-to-end platform shell that can be run and inspected locally, while preserving the product's future security and content boundaries. Reuse the recovered POC0.4 React/Fastify/PostgreSQL code rather than recreate its domain/session/draft behavior.

The first POC demonstrates:
- A public, read-only catalogue projection.
- Local owner-admin bootstrap and learner session shape.
- Session ownership and safe learner/public response boundaries.
- Draft persistence with revision/CAS semantics.
- Monotonic help-use events.
- Empty catalogue behavior when no verified content has been published.
- An explicit disabled execution provider that fails closed.

It does **not** demonstrate a complete public learning product, production authentication, arbitrary code execution, or a secure online judge.

## 2. Key decisions

| Area | POC decision | Reason / boundary |
|---|---|---|
| Application shape | Modular monolith | One deployable process; avoids speculative microservices |
| Frontend | React 19 + TypeScript + Vite | Reuse the POC0.4 UI/toolchain |
| API | Fastify 5 + TypeScript | Reuse the existing API, validation and hooks |
| Database | Embedded PostgreSQL 18.6, same container | Complies with the one-container POC constraint while retaining relational transactions; persistent data is outside the image |
| Database access | `pg` pool, one local database process | No public DB port, no Redis or separate queue |
| Deployment | One Docker container, Compose v2 | One app process plus its embedded DB; not a multi-container topology |
| CPU | Compose hard ceiling `cpus: 1.0` | The whole POC shares one CPU budget |
| RAM | No limit selected in the POC file | Owner has not specified a budget; measure before setting one |
| Persistence | Named volume mounted at `/data` | DB files and generated DB password survive container recreation |
| Network exposure | Host port bound to `127.0.0.1:8788` | Local-only POC, not an internet-facing service |
| Authentication | Single-use local bootstrap code | Development convenience only; not production login, recovery or MFA |
| Execution | `DisabledEngineAdapter` | Public C execution stays unavailable until a separate isolation gate passes |
| Diagrams | Out of scope | No diagram library or renderer; AI hints use safe Markdown only |
| Content | Import as unpublished draft; publish only through reviewed owner workflow | Archive evidence is not publication approval |

The ARM64 KitMCP host is supported by the pinned embedded PostgreSQL package's optional Linux ARM64 binary package; this environment still requires a native runtime/build check. The old POC0.4 runtime evidence was Linux x64 and must not be represented as ARM64 test evidence. The installed lockfile pins the ARM64 package at the same PostgreSQL 18.6 beta package version.

## 3. Deployment topology

```text
Browser on the same host
        |
        | http://127.0.0.1:8788
        v
+------------------------------------------------------+
| code-practice-poc container                          |
|  CPU ceiling: 1.0                                    |
|  non-root node user                                  |
|                                                      |
|  Fastify API + built React assets                    |
|       |                                              |
|       +---- pg TCP to 127.0.0.1:55439 ---------------+
|                    Embedded PostgreSQL 18.6          |
|                                                      |
|  /app  read-only application image                   |
|  /tmp  bounded tmpfs                                 |
|  /data persistent named volume                       |
|                                                      |
|  No C compiler, no arbitrary learner-code runner,   |
|  no Docker socket, no host data mounts               |
+------------------------------------------------------+
```

Only one container is declared in `implementation/poc/compose.yaml`. PostgreSQL listens on loopback inside that container and has no host-published port. The app port is published only on host loopback. The named volume `code-practice-poc-data` holds PostgreSQL cluster files and the generated database password.

The runtime image is built from Node 24 Debian slim. The build stage installs the lockfile-pinned dependencies, builds the static frontend and TypeScript server, then prunes development dependencies. The runtime starts the embedded PostgreSQL instance and Fastify through the existing non-root local launcher.

The container root filesystem is read-only except for `/data` and bounded `/tmp`. It drops Linux capabilities and sets `no-new-privileges`. The one-core limit is configured; memory is intentionally unset pending an owner decision and measurement.

## 4. Trust boundaries

### Public/guest boundary

- Guest may call only the public catalogue and health endpoints.
- The public catalogue returns `published=true` records only.
- Guest cannot create attempts, save code, see private records, read progress or access admin surfaces.
- No guest execution quota is implemented because guest execution is not implemented.

### Authenticated learner boundary

- A learner session is server-issued; the browser does not choose the user ID or role.
- Session tokens are stored hashed in PostgreSQL; raw session token is an HttpOnly cookie.
- State-changing API requests require the CSRF token and same-origin checks.
- Attempt reads/writes are owner-scoped.
- Draft source is byte-bounded and revision-checked; stale revision returns conflict.
- Learner DTOs must not include private test cases, reference code, engine tokens or internal diagnostics.

### Owner-admin boundary

- The POC role is `owner_admin`, distinct from the recovered POC0.4 `parent` role.
- A one-time bootstrap code creates the local owner-admin session for the POC.
- `GET /api/admin/catalog` is owner-admin-only and may include unpublished records for review.
- The bootstrap is not a registration, password recovery or MFA system.
- This mechanism must be replaced before any public or remote deployment.

### Execution boundary

There is no execution service in this release. `POST /api/runs` and `POST /api/submissions` return `503 ISOLATED_RUNNER_NOT_PROVISIONED`. Never execute submitted C in the Fastify process or the application container. Do not mount the Docker socket into the app.

A future runner is a separate security decision, not a feature toggle. It must be independently isolated from app credentials, database, content store and network, with hard CPU/memory/PID/filesystem/output/time limits, reliable cancellation/cleanup, and evidence on the actual host kernel. If the one-container environment cannot safely host that boundary, keep execution disabled or use a separate isolated service.

## 5. Modules and responsibility

| Module | Owns | POC state |
|---|---|---|
| Web shell | Public catalogue, problem view, editor/draft interaction | Ported and adjusted for guest read-only |
| Identity/session | Local bootstrap, session, CSRF, role | POC-only |
| Content/catalogue | Versioned exercise record and public projection | Importer exists; catalog intentionally empty |
| Practice | Attempt ownership, mode and draft revision | Ported |
| Help | Monotonic help level and event record | Ported; no authored hint content |
| Execution | Provider adapter and normalized result | Disabled |
| Progress/mastery | Evidence and mastery projections | Placeholder only; no completion claims |
| Owner-admin | Draft catalogue visibility | API boundary only; limited UI |
| Ranking | Score event ledger and public projection | Not implemented |
| AI hints | Evidence-grounded text-only hints | Not implemented; Markdown renderer only; no diagram integration |
| Operations | Health, container resource constraints, persistent volume | Local POC only |

Do not add a queue, worker, Redis, Kafka, ORM, microservice or a second database layer to the initial POC. Add only after an implementation or measured need requires it.

## 6. Data model

### Current POC tables

- `users`: local POC identity and role (`owner_admin` or `learner`).
- `sessions`: hash of session token, owner ID, CSRF hash, expiry.
- `exercises`: immutable exercise ID/version, content hash, public view and publication bit.
- `attempts`: owner, exercise version, mode, maximum help level, timestamp.
- `drafts`: one current bounded draft per attempt with optimistic revision.
- `help_events`: append-only record of help-level exposure.

Migration is explicit and hash-checked. A conflicting migration hash is an error, not an in-place rewrite.

### Future product records — not all present in POC

The canonical future domain remains:
- Identity/preferences/consent and guest session.
- Problem, immutable ProblemVersion, TestSuiteVersion, ReferenceSolutionVersion, HintVersion and LearningPathVersion.
- Attempt, SourceSnapshot, Submission, Evaluation, ExecutionJob and TestResult.
- LearningEvidence, versioned MasteryEstimate and ReviewSchedule.
- RankingSeason, immutable RankingEvent and rebuildable RankingSnapshot.
- AdminAuditEvent and minimized Abuse/Quota events.

A published content/test/reference version is immutable. Rejudge produces a new evaluation. Mastery and competition rank remain independent projections. A help event is not a penalty.

## 7. API contract

Current POC routes:

| Route | Access | Behavior |
|---|---|---|
| `GET /api/health` | Public | DB readiness and explicit `execution:false` |
| `GET /api/catalog` | Public | Published records only |
| `POST /api/session` | Public, local bootstrap only | Single-use one-time code; creates session |
| `GET /api/me` | Authenticated | Current POC identity/role |
| `DELETE /api/session` | Authenticated + CSRF | Revokes session |
| `GET /api/admin/catalog` | Owner-admin | Private review list, including unpublished records |
| `POST /api/attempts` | Authenticated | Starts an attempt for an available record |
| `GET /api/attempts`, `GET /api/attempts/:id` | Owner | Own attempts only |
| `PUT /api/attempts/:id/draft` | Owner + CSRF | Bounded source and expected revision |
| `POST /api/attempts/:id/hints` | Owner + CSRF | Monotonic help-level event |
| `GET /api/progress` | Authenticated | Explicit empty/no-evidence projection |
| `POST /api/runs`, `POST /api/submissions` | Authenticated | Fail closed with 503 |

Unknown fields are rejected on validated request bodies. Identity, publication state and grading assets are server-controlled.

## 8. Content ingestion and publication

The catalog remains empty by default. The recovered corpus assets are evidence/source material, not automatically trusted public content.

The importer accepts a narrow public envelope (`id`, `version`, `title`, `statement`, optional public I/O/constraints/provenance fields). It rejects unknown/private fields, refuses same-version content conflicts, and imports as unpublished. It does not import references, hidden tests or private reviewer notes into a public projection.

Before a record can be published, it needs:
1. Source identity/hash/page and accurate attribution.
2. Human-reviewed transcription, statement, language and constraints.
3. A C17 contract and pinned compiler/toolchain image digest.
4. Independently checked reference solution and checker.
5. Public/hidden test bundle with leakage tests and hashes.
6. Rights/provenance review and owner approval.
7. A new immutable version for any correction.

The four reuse candidates 77, 82, 88 and 122 remain staging candidates only; their old GCC13.2/C11-era test evidence must be rerun against the selected C17 environment. No candidate is auto-published by this POC.

## 9. Security and privacy rules

- No public signup, password auth, MFA, recovery, guardian consent or jurisdiction workflow is implemented.
- No public deployment, reverse proxy or non-loopback port mapping.
- Do not collect exact birth dates, school, location, keystrokes, webcam or clipboard data in this POC.
- Do not expose private reference code, hidden tests, raw hidden outputs, DB password or session hashes.
- Do not seed demo exercises as if they were real source-derived records.
- Do not claim WCAG, security, load, legal or production certification.
- Keep AI disabled until the provider, data region, retention, age-policy and budget gates pass.
- Keep ranking disabled until pseudonym, opt-out, eligibility, anti-farming and child-safety review passes.
- Keep arbitrary C execution disabled until the runner trust boundary is independently proven.

## 10. Build, test and release gates

Local source workflow:

```sh
npm ci
npm run build
npm test
npm run local
```

Single-container Docker workflow:

```sh
docker compose -f compose.yaml build
docker compose -f compose.yaml up -d
docker compose -f compose.yaml logs -f app
```

The local POC path has an embedded PostgreSQL launcher. The Docker image is designed to run the same launcher as a non-root process with a named persistent volume. The local KitMCP host has no Docker CLI/daemon. GitHub Actions must build the ARM64 image and run a constrained startup/API smoke test under QEMU; this does not substitute for native ARM64 runtime evidence on the actual deployment host.

Required POC acceptance:
- Strict TS build passes on ARM64.
- Domain tests pass.
- Embedded PostgreSQL initializes, restarts and persists in the selected volume.
- Browser can browse public records; unpublished records stay hidden from guest.
- Session/CSRF/ownership/CAS tests pass against the new implementation copy.
- Container starts non-root, binds only host loopback, obeys the 1-core cap and stops cleanly.
- `/api/runs` and `/api/submissions` return the disabled-runner response.
- Backup/restore is verified before real learner data is stored.

Public-beta gates remain open: verified 10–12 problem pilot, jurisdiction/age/consent review, production identity/MFA/recovery, safe isolated runner, admin audit/recovery, ranking safeguards, deletion/export/retention, backup restore, load/cost and security review.

## 11. Explicit non-goals of this POC

No school/classroom/LMS/teacher/gradebook model, community/DMs/public solutions, payment, mobile native app, multi-language compiler, AI grading, generated hidden tests, algorithm-diagram renderer, general-purpose diagram engine, runtime trace/debugger, ranking or public arbitrary execution. AI hints and feedback are text-only Markdown; no diagram library is in scope.

## 12. Open decisions

- Owner-selected RAM ceiling and measured data-volume growth/backup policy.
- Public launch jurisdiction, operator/data region, minor/guardian-consent and ranking eligibility policy.
- Production identity provider and MFA/recovery model.
- C17 compiler release/image digest and execution backend/isolation.
- Algorithm diagrams and all diagram-library integrations are out of scope (superseding decision 2026-12-09).
- Whether public guest compile/run is affordable and safe; this is not part of the current POC.
- Canonical attribution/cover-page QA and 929 source items versus the 1,000-item claim.

## 13. Source references

- [Public Self-Learning MVP Requirements](./2026-12-04-public-self-learning-mvp-requirements.md)
- [API and State Contracts](./2026-12-04-api-and-state-contracts.md)
- [Self-Learning Domain Model](./2026-12-04-self-learning-domain-model.md)
- The detailed POC0.4 recovery/audit snapshot remains in the KitControl research workspace and is intentionally not bundled into this application repository.
- [Single-Core Capacity Plan](./2026-12-04-single-core-capacity-plan.md)
- [Public Service Threat Model](./2026-12-04-public-service-threat-model.md)
- [C Toolchain Decision](./2026-12-04-c-toolchain-decision.md)
- [No Algorithm-Diagram Renderer Decision](./2026-12-09-no-algorithm-diagram-renderer-decision.md)
