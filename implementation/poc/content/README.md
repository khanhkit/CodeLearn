# Versioned problem bank

This directory is the canonical, reviewable content source for CodeLearn. A problem version is a complete data record, not text embedded in application code.

## What belongs in Git

- The learner-facing statement, input/output contract, constraints, examples, tags and provenance.
- Every testcase input and expected output, including cases marked `visibility: hidden` for the application UI.
- Reference solution, reviewer notes and progressive hints.
- A versioned assessment rubric, criterion weights, per-testcase points, checker identity and output-normalization version.
- Review evidence and content lifecycle state in `manifest.json` / `evidence`.

The current repository is public. Therefore `private` in a record means **restricted by the running application's learner/admin API**, not confidential from GitHub readers. Do not put credentials, personal learner data or LLM API keys in this directory. The repository intentionally contains all current draft test inputs and expected outputs, as requested.

## Current records

`manifest.json` indexes two `CANDIDATE_ONLY` drafts (`bt-0085`, `bt-0089`). They contain platform-authored I/O contracts and test suites. Evidence fields remain `pending`; neither record is ready to publish. The testcases are draft authored fixtures, not recovered historical/private suites from the source archive.

The source PDF files are not copied into this public repository in this change. The exact user-provided PDF is retained in KitControl with its SHA-256 and extraction evidence; cover/rights-page, author metadata and visual transcription checks remain open. Each record's `origin` includes the source document hash and page reference. Do not infer or invent missing exercises.

## Record shape

Each JSON element has three parts:

- `public`: statement and learner-facing contract.
- `private`: tests, reference solution, review notes, hints and assessment rubric. These fields are kept out of learner API responses.
- `evidence`: source, rights, statement, reference, tests and reviewer gates.

The schema is `schema/problem-record.schema.json`. The application importer also performs strict runtime validation; JSON Schema is a portable documentation/authoring contract.

## Rebuild / import

The repository contains the canonical versioned content source. The runtime database is PostgreSQL only. Start the PostgreSQL 18.7 service separately (for Docker Compose, `docker compose up -d postgres`), then set the loopback application URL and bootstrap credentials:

```sh
export CLAB_MODE=local-poc
export DATABASE_URL='postgresql://clab_app:<hex-password>@127.0.0.1:55439/codelearn'
export CLAB_ADMIN_EMAIL=owner@example.invalid
export CLAB_ADMIN_PASSWORD='<unique-secret-at-least-14-characters>'
npm run local
```

In a second terminal, use the same `DATABASE_URL`:

```sh
npm run content:validate
npm run migrate
npm run content:import -- content/drafts/2026-12-07-seed-candidates.json
```

The app startup applies migrations before listening. `npm run migrate` remains available for explicit migration checks. Use the `clab_app` role for the application/import CLI and the `codelearn_runner` role for the host Isolate adapter. Do not give the app container the PostgreSQL superuser credential or mount PostgreSQL's data directory into it.

The importer only accepts loopback PostgreSQL in `local-poc` mode and always creates unpublished drafts. Re-running an identical version is idempotent; changing the content under an existing `(id, version)` fails with `IMMUTABLE_VERSION_CONFLICT`. Make content changes under a new version. The platform database can therefore be reconstructed from migrations plus versioned content files; learner state remains in the PostgreSQL backup/restore path.

For Docker Compose, the `app` and `postgres` services share a private network and one PostgreSQL cluster. Sign in as the owner-admin, open the **Quản trị catalogue** JSON import area, paste the complete array from `drafts/2026-12-07-seed-candidates.json`, and choose **Import bản nháp**. This calls the same strict server importer and always creates drafts. The admin-only review panel then exposes the private QA data. The direct CLI importer is deliberately restricted to `local-poc` and loopback PostgreSQL; it is not a Docker remote-import client.

`private_data` is the database's JSONB source for testcase suite, reference solution, hints and assessment rubric. The encrypted PostgreSQL backup/restore includes this column and the PostgreSQL `runner_submissions` table, so learner state and adapter token/results remain in one database authority.

## Scoring contract

`weighted-testcases` adds the points of all passing testcases. Each criterion's points must equal the sum of its testcase weights; all criteria and testcase weights must sum to `totalPoints`. A submission is marked `ACCEPTED` only when every testcase passes, regardless of a non-perfect partial score. Learners receive aggregate score and criterion totals, never the failed hidden testcase input or expected output.

Checker `exact-output` version `1.0.0` uses normalization `c17-stdout-v1`: convert CRLF to LF, ignore trailing spaces/tabs at line ends, and ignore final newline characters. It does not trim leading whitespace or whitespace inside a line. Any future checker behavior change requires a new checker/rubric version and regression tests.

## Source corpus and historical catalog archive

- The user-provided Version B PDF, its SHA-256 manifest, raw positioned text extraction, numbered-item index and extraction tool are preserved under [`source/`](source/). The source attribution/rights-page discrepancy remains explicitly documented; user confirmation of public sharing is recorded without inventing a Creative Commons/public-domain license. The earlier encrypted Version A mirror is intentionally not copied into this public repository.
- The prior C Learning Catalog v3 archive is preserved under [`archive/2026-12-09-c-catalog-v3/`](archive/2026-12-09-c-catalog-v3/). It includes 101 safe-field previews and all available schema/evidence/report artifacts. It does **not** include the omitted private reference/test assets, so it cannot be imported as full grading data. Its historical GCC C11 local verification is not a C17 runner or sandbox certification.
- The current Fastify/PostgreSQL importable bank remains the two complete draft records in `drafts/2026-12-07-seed-candidates.json`. Do not promote the 101 archived previews into the app until exact reference/test assets are recovered or newly authored, independently verified and versioned with their rubric/checker contracts.
