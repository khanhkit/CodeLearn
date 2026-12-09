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

From `implementation/poc`, leave `npm run local` running in the first terminal (it owns the embedded PostgreSQL process). In a second terminal, use the local password file and the same port/database as the launcher:

```sh
npm run content:validate
export CLAB_MODE=local-poc
export DATABASE_URL="postgres://clab:$(cat .local-data/pg-password)@127.0.0.1:${CLAB_PG_PORT:-55439}/postgres"
npm run migrate
npm run content:import -- content/drafts/2026-12-07-seed-candidates.json
```

When `CLAB_DATA_DIR` or `CLAB_PG_PORT` is customized, use that same data directory and port in the second terminal. Do not print or commit the password file.

The importer only accepts loopback PostgreSQL and always creates unpublished drafts. Re-running an identical version is idempotent; changing the content under an existing `(id, version)` fails with `IMMUTABLE_VERSION_CONFLICT`. Make content changes under a new version. The platform database can therefore be reconstructed from migrations plus versioned content files; learner state remains in the database backup/restore path.

`private_data` is the database's JSONB source for testcase suite, reference solution, hints and assessment rubric. The existing encrypted database backup/restore includes this column, so a database restore preserves the grading contract with each exercise version.

## Scoring contract

`weighted-testcases` adds the points of all passing testcases. Each criterion's points must equal the sum of its testcase weights; all criteria and testcase weights must sum to `totalPoints`. A submission is marked `ACCEPTED` only when every testcase passes, regardless of a non-perfect partial score. Learners receive aggregate score and criterion totals, never the failed hidden testcase input or expected output.

Checker `exact-output` version `1.0.0` uses normalization `c17-stdout-v1`: convert CRLF to LF, ignore trailing spaces/tabs at line ends, and ignore final newline characters. It does not trim leading whitespace or whitespace inside a line. Any future checker behavior change requires a new checker/rubric version and regression tests.
