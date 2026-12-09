# C Learning Catalog v3 — archived research dataset status

This folder preserves the exact catalog-v3 public preview and its evidence ledger from the KitControl research project. It is included so the public CodeLearn repository contains the prior content research, source index, schema, authoring report, and verification outcomes rather than only the two POC import candidates.

## What this archive contains

- 101 safe-field task previews: source exercises 1–30 plus original authored graduation components 930–1000.
- Catalog schema, CSV index, source inventory/geometry and normalization metadata.
- Normal, UBSan and ASan-with-leak-detection-disabled reference verification artifacts; checker, mutation and small-domain test evidence; retained failed LeakSanitizer environment evidence.
- Architecture, technical backlog, graduation handbook and authoring report.

## What it does not contain

- The `private/` directories from the original authoring package were not present in the selective archive snapshot. Trusted `reference.c`, `spec.json`, private `.in`/`.out` fixtures, and full hidden testcase bundles are therefore **not included** here.
- `public_preview.json` contains public-safe statements and examples only. It is not an import bundle for the current Fastify app and must not be represented as containing the full backend grading database.
- The historical verification was run against trusted authored references, GCC 13.2.0 / C11 and local harnesses. It is not evidence of learner-code sandbox isolation, online Judge0 execution, C17 compatibility, publication approval or independent review.
- 899 source tasks remain semantic drafts. The catalog is not green and must not be bulk-published or converted into fabricated testcase/rubric records.

## Current product import boundary

The current POC import source remains `../drafts/2026-12-07-seed-candidates.json`: two complete, versioned records with full testcase IO, reference solutions, hints, rubric criteria and weights. They remain `CANDIDATE_ONLY` with all six evidence groups pending. The importer and database are deliberately strict; do not synthesize missing hidden tests, checker semantics, reviewer evidence or rights approval merely to increase the task count.

The user-provided source PDF and raw extraction are preserved separately under `../../source/`. The earlier encrypted Drive mirror is not copied into this public repository because its PDF permissions disallow copy/extraction and it was not independently authorized for redistribution.
