# Code Practice Platform — Architecture Decision Record

- Date: 2026-12-10 ICT
- Architecture version: 2.0
- Status: **Approved target architecture for private POC implementation**; supersedes v1.0 embedded-PostgreSQL/one-container decisions; not approved for public launch or production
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
| Database | One PostgreSQL 18.7 cluster, a separate service | Sole database engine and durable authority for application, jobs, content, worker state, queue/outbox and results |
| Database access | `pg` pool for API; `psycopg` for host worker | Separate least-privilege DB roles; no SQLite, Redis, local database or second cluster |
| Deployment | Separate app and PostgreSQL services; Compose v2 | App image contains no PostgreSQL server/binary or DB volume; host Isolate worker connects to the same cluster |
| CPU | Compose hard ceiling `cpus: 1.0` | The whole POC shares one CPU budget |
| RAM | No limit selected in the POC file | Owner has not specified a budget; measure before setting one |
| Persistence | Named PostgreSQL volume `clab_pg_data` | One PostgreSQL data directory survives app/container recreation; no app-local DB state |
| Network exposure | Host port bound to `127.0.0.1:8788` | Local-only POC, not an internet-facing service |
| Authentication | Single-use local bootstrap code | Development convenience only; not production login, recovery or MFA |
| Execution | `DisabledEngineAdapter` | Public C execution stays unavailable until a separate isolation gate passes |
| Diagrams | Out of scope | No diagram library or renderer; AI hints use safe Markdown only |
| Content | Import as unpublished draft; publish only through reviewed owner workflow | Archive evidence is not publication approval |

Runtime API and host Isolate worker share one PostgreSQL cluster. `embedded-postgres` is retained only as a dev dependency for disposable PostgreSQL integration fixtures; it is not imported by the app runtime and cannot create a production database process. Native x64/ARM64 CI must test the externally managed PostgreSQL service and actual app container separately.

## 3. Deployment topology

```text
Browser / private reverse proxy
        | 127.0.0.1:8788 (host-only)
        v
+--------------------------+          +-------------------------------+
| CodeLearn app container  |          | PostgreSQL 18.7 service        |
| Fastify + React assets   |---TCP---->| one persistent DB cluster      |
| non-root, read-only      |          | clab_app / codelearn_runner    |
| no DB binary or volume   |          | clab_pg_data volume            |
+--------------------------+          +---------------+---------------+
                                                      ^
                                                      | loopback/private DB URL
                                      +---------------+----------------+
                                      | Host Isolate 2.7 worker         |
                                      | dedicated non-root account     |
                                      | bounded sandbox / cgroup v2    |
                                      +--------------------------------+
```

Compose declares two services: `app` and `postgres`. The PostgreSQL host port is bound to loopback for the host-level worker; the app connects over the private Compose bridge using the `clab_app` role. The Isolate worker uses the `codelearn_runner` role over the same host-local PostgreSQL endpoint. Neither worker nor app starts a database server. The named volume `clab_pg_data` is the only PostgreSQL data directory. The superuser credential is available to PostgreSQL administration only, never injected into the app container.

The app image is a Node 24 Trixie runtime. It builds the frontend and TypeScript API, then starts `apps/api/src/start.js`; startup applies versioned migrations before listening. It has no embedded PostgreSQL binary, DB password file, persistent DB path or writable DB volume. The PostgreSQL image is maintained as its own service and persists through `clab_pg_data`.

The Isolate worker remains outside the app container because it uses a privileged setuid boundary and cgroup v2. Its provider-status/result table `clab_recreated.runner_submissions` is PostgreSQL-backed and shares the same cluster; no SQLite journal or other database is permitted. The API commits execution jobs, immutable source snapshots, stdin and one `execution_outbox` row atomically. An opted-in background dispatcher claims rows with `FOR UPDATE SKIP LOCKED`, fences submission with `SUBMITTING`, uses a 30-second lease and marks expired/ambiguous work `SYSTEM_FAILED` without automatic replay. Result polling still occurs from the authenticated GET handler; persistent polling leases/background polling are not implemented yet.

The app root filesystem is read-only with bounded `/tmp`, dropped Linux capabilities and `no-new-privileges`. The app and DB have separate CPU/memory budgets to be selected and measured for the target host. PostgreSQL host publishing is loopback-only; do not expose its port through a public firewall or tunnel.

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

The Isolate 2.7 host-runner integration is CI-only evidence, not an approved production execution service. Production `JUDGE0_EXECUTION_ENABLED` remains false. Never execute submitted C in the Fastify process or application container. Do not mount the Docker socket into the app.

The execution worker has separate OS identity and fixed sandbox policy, but the setuid privilege boundary still has open P1 findings. It must use a dedicated host, private ingress, explicit egress denial, independent security review and real-host validation. It connects to the one PostgreSQL cluster with a narrow runner role; it must not have an independent DB. Keep production execution disabled until native x64/ARM64 CI validates PostgreSQL dispatch/recovery, provider polling is moved behind a safe background lease, and the security/operations gates pass.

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

Set `DATABASE_URL` to the separately managed loopback PostgreSQL service and set the owner bootstrap credentials before running the app.

Docker Compose workflow:

```sh
docker compose -f compose.yaml build
docker compose -f compose.yaml up -d
docker compose -f compose.yaml logs -f app
```

The app runtime requires an external PostgreSQL `DATABASE_URL` in both local and Docker modes. The Compose stack starts a separate PostgreSQL service and an app service. The host Isolate worker connects to that same cluster using a dedicated role. The local KitMCP host has no Docker CLI/daemon and remains below the 10% disk-free gate, so Docker build/pull is deferred to GitHub Actions.

Required POC acceptance:
- Strict TS build passes on ARM64.
- Domain tests pass.
- One PostgreSQL cluster initializes, survives restarts and is shared by API and worker; no second database or SQLite state exists.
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
