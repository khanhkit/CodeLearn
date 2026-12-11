# Autopilot Continuation Log — 2026-12-04

- Workspace: `/home/coder/MCP/KitControl/projects/KitControl/research/CodePracticePlatform/`
- Source of truth: KitControl filesystem.
- Work mode: research/documentation only.
- No source implementation, product repo, board issue, project registry, worker, claim, lease, scheduler, Docker container or runtime was created/modified.

## 1. User-provided PDF intake

Input: `/home/coder/MCP/KitControl/.tmp/1000 bài tập lập trình.pdf`

- Size: 627,087 bytes.
- SHA-256: `aae4106e4aebcebed78004e8d370c01c9b61bfb51ae19e03e8fb56941cf0bcbf`.
- PDF 1.5, 70 pages, no encryption dictionary.
- Preserved unchanged as `source/1000-bai-tap-lap-trinh-user-provided.pdf`; copy checksum matches input.
- Raw extraction: 23,480 positioned text blocks, 87,440 characters; page 1 image-only.
- Numbered markers: exactly 929 IDs 1–929; no gaps or duplicate markers. Filename implies 1,000, leaving 71 unresolved.
- Chapter headings found: 1–8 and 10–13. No Chapter 9 heading detected.
- Language check: 12 explicit C++ operator-overload items; 917 remain unclassified. Do not treat this as a verified 929-item C corpus.
- Metadata Author `Gia Lộc Tấn` conflicts with user's intended teacher attribution; metadata is not proof. Cover/rights/acknowledgement page is image-only and not visually verified.
- No PDF renderer/OCR available in KitMCP workspace. No permission bypass or package installation.

## 2. Artifacts added/updated

- `2026-12-04-pdf-extraction-audit.md`
- `2026-12-04-corpus-language-audit.md`
- `2026-12-04-curriculum-map-from-corpus.md`
- `2026-12-04-first-batch-candidate-map.md`
- `2026-12-04-corpus-ingestion-workflow.md`
- `2026-12-04-public-self-learning-mvp-requirements.md`
- `2026-12-04-api-and-state-contracts.md`
- `2026-12-04-mvp-implementation-backlog.md`
- `2026-12-04-memmaid-integration-identity.md`
- `2026-12-04-c-toolchain-decision.md`
- `source/SOURCE-MANIFEST.md`
- `source/tools/pdf_text_extract.py`
- `source/extraction/manifest.json`, `text-blocks.jsonl`, `pages.txt`, `exercise-number-index.csv`
- Updated README, content-rights assessment, scope decision, research dossier, product plan, visualization notes and roadmap to distinguish current scope from historical classroom research.

## 3. Product decisions captured

- Public self-learning, beginners 12–20, C-first, one owner-admin.
- Guest mode with limited features; precise quota remains a policy choice.
- Competitive ranking retained, pseudonymous/opt-out and separate from mastery.
- Memmaid remains the user-specified diagram library; package/API identity unresolved. Mermaid was a prior unverified substitution and is no longer selected.
- Explicit C17 mode proposed with a pinned compiler image; no compiler installed or executed in current KitMCP workspace.
- Modular monolith / single-instance initial deployment, one global execution slot and bounded queue as proposal. RAM cap is user-defined and remains unknown.
- Public C execution is blocked until an appropriate sandbox boundary, network/resource policy, cleanup and abuse tests are proven. An outer app Docker container alone is not proof of isolation.
- Classroom roles/LMS and CodeGrade/PrairieLearn pilot proposals are historical and superseded.

## 4. Validation performed

- Source and preserved-copy SHA-256 match.
- Extracted manifest SHA matches supplied file.
- CSV index parses with 929 rows and continuous IDs 1–929.
- 12 `C++_ONLY_EXPLICIT_OPERATOR_OVERLOAD`; 917 `UNCLASSIFIED`.
- Every index row remains `NUMBERED_ITEM_LOCATED` and `NOT_READY`.
- Markdown local-link scan: Final Markdown validation: 49 local links checked; zero missing targets.
- PDF extractor re-run to a temporary directory: manifest, all 70 page summaries, source hash, block count and character count reproduced exactly.
- Project contained 39 files at the first audit; after adding the candidate map and implementation backlog, the final validation count is 41 files.
- Scoped Git status: only `?? projects/KitControl/research/CodePracticePlatform/`; no commit/staging.
- KitControl ext4 remains approximately 95% used / 12 GB available. No package/build installation attempted.

## 5. Remaining blockers and next sequence

1. Render/inspect first page and representative formula/code/diagram pages; verify cover, attribution and rights statement.
2. Reconcile 929 vs 1,000 and the missing Chapter 9 against the teacher's canonical source.
3. Normalize the 13 first-batch candidates; select four for a fully tested vertical slice only after I/O contracts are reviewed.
4. Resolve the exact Memmaid source/package/API identity; do not install a substitute.
5. Confirm launch geography/data region, RAM cap and under-16 consent/ranking policy.
6. Prove C execution isolation in a disposable environment before public execution; no compiler or Docker CLI was available in the current coding workspace.
7. User will create the platform container; do not alter existing KitMCP containers/workloads.

No source item is publication-ready. No implementation or deployment has been claimed.


## CLAB POC reuse review — 2026-12-04

The user supplied `.tmp/CLAB_RECOVERED.7z` (55,008,652 bytes; SHA-256 `2e19f71ab427af8f44b34107ef52f9fe4e41cae2983537933d38b627572176da`). A selective 288-file (~25 MB) snapshot of source/docs/schema/batches/evidence was saved under `poc-reuse/archive-files/`. Private reference/test directories, node_modules, build/dist and native database binaries were excluded. Archive remains unchanged. See `poc-reuse/POC-REUSE-AUDIT.md`.

Key evidence: v3 catalog has 1,000 records (929 PDF + 71 original-authored), with 101 local-functional-verification records (source1–30 + authored930–1000), 899 source drafts and 0 published. Separate batches contain 316 source task packages with trusted references/fixtures over IDs31–350, with manual-only items81/114/118/288; these were not merged into v3. Total task packages with archived per-task reference/test assets: 417 including the 71 authored and 346 source-derived tasks. Total distinct `.in/.out` fixture pairs by package: 19,778. The earlier interim count 25,748 was an arithmetic overcount and is superseded. 44 exact duplicate groups involve 95 IDs.

POC v0.4 recreated source is a strong app skeleton candidate (Fastify/PostgreSQL/React/TS, ownership, CSRF, draft CAS, safe disabled runner) but is not the original audited product; its auth is local-only, roles are parent/learner, catalog intentionally empty, and no execution engine/leaderboard/production user lifecycle exists. POC v0.1 is local/offline and can provide UI patterns; it does not execute learner-submitted code.

MarkItDown0.1.10 and py7zr1.1.4 were installed only in a temporary virtualenv; `source/extraction/markitdown-convenience.md` and `source/tools/requirements-pdf-research.txt` were saved. MarkItDown output is convenience text, not authoritative math/layout/OCR.

POC v3 tags 11 operator-overload tasks as C++-specific but misses PDF item 502 (`operator -` for two polynomials). Manual PDF review confirms 12 items:491,492,501–504,516–521. The discrepancy is documented in the local overlay without mutating the recovered raw inventory.

No POC app build/test, database, compiler, container or deployment was run or changed in this review.


## Final POC snapshot validation — 2026-12-04

- Selected archive snapshot: 288 files / 24,694,436 bytes; manifest verifies 288/288, no missing/changed/extra files.
- Task overlay: exactly 1,000 continuous IDs; 417 specs, 417 trusted reference C files, 417 `.mmd`, 417 `flowchart_nodes.json`; 19,778 input/output fixture pairs. No private test contents in the CSV.
- v3 status: 101 `in_review/local_functional_verified`, 899 `draft/source_draft`, zero published. Standalone batches add 316 source task packages not merged to v3; four manual-only tasks (81/114/118/288).
- POC0.1 catalog is older than v3: 50 normalized tasks 301–350; 879 source-only; 71 missing slots 930–1000. Do not mix versions.
- POC language issue flags: 11; manual PDF review:12 (item502 missing in POC issue metadata). Overlay records this discrepancy.
- 44 exact duplicate groups, 95 source IDs involved; retain all IDs.
- Original `.7z` hash matches selective archive manifest; user PDF hash matches POC source inventory hash.
- MarkItDown convenience output stored; MarkItDown/py7zr only installed in a temporary research venv; no application dependency added.
- Final authored Markdown link scan: 53 checked, zero broken. Snapshot manifest unchanged; Git project path remains untracked only.


## Local POC implementation start — 2026-12-04

- Owner authorized local POC implementation. Canonical architecture is `ARCHITECTURE.md`.
- Recovered POC0.4 source was copied to `implementation/poc/`; recovery snapshot was not modified.
- The implementation adapts roles to `owner_admin`/`learner`, exposes published catalogue data to guests only, and keeps `/api/runs` and `/api/submissions` fail-closed.
- Dockerfile/Compose are authored for one ARM64-capable container with embedded PostgreSQL, a persistent `/data` volume, 1 CPU ceiling and loopback-only host port. No RAM cap was guessed.
- Docker build/run is NOT VERIFIED: Docker CLI/socket are absent and KitMCP Docker API reports `Not connected`.
- No source PDF, hidden tests, reference solutions, archive snapshot, existing containers or workloads are included/changed by the implementation copy.


## GitHub POC implementation handoff — 2026-12-04

- Canonical architecture document completed: `ARCHITECTURE.md` (local POC approved; production/public service not approved).
- Implementation ported from the recovered POC0.4 recreated snapshot into `implementation/poc/`; archive snapshot remains unchanged.
- GitHub repository: `khanhkit/KitControl`; feature branch: `feature/code-practice-poc-2026-12`; draft PR #142. Base `main` was `70dd7602030bd45bbd76f2e16f3195e3877ba230` at branch creation. No merge or main update.
- PR implementation commit before this log append: `5e0905c11001674ab15030c85ba7421dcfdbc7ea`.
- GitHub Actions build-only runs completed successfully on ARM64: `47285121385`, `47285309646`, `47285424961`, `47285843293`. CI installed 90 packages, ran 8/8 tests, built TypeScript/Vite/server output, pruned dev dependencies and built the `linux/arm64` image. No image was pushed to a registry.
- Latest run `47286369271` completed `success` on 2026-12-04: ARM64 image loaded into GitHub runner Docker, container started under QEMU with 1 CPU/read-only rootfs/cap-drop/no-new-privileges/loopback publish, PostgreSQL and Fastify health passed, public catalogue returned empty records, and `execution:false` was confirmed. Smoke container and temporary volume were removed by the workflow cleanup. This is QEMU runtime evidence, not native ARM64 evidence from KitMCP.
- KitMCP host is ARM64 but has no Docker CLI/daemon/socket; the KitMCP Docker endpoint returned `Not connected`. No existing containers/workloads were changed.
- Host checks: TypeScript syntax 12/12 files; strict domain typecheck passed; 8/8 domain tests passed; four JSON manifests parsed; ARM64 embedded-Postgres lockfile and Compose resource/security policy verified. Host `npm ci` is blocked by `EALLOWREMOTE`; remote CI performed dependency install/build successfully.
- Public learner code execution remains disabled (Run/Submit return 503). No compiler, arbitrary execution runner, hidden tests, reference corpus or source PDF was included in the app image/repository.
- Dockerfile/Compose currently define one container, embedded PostgreSQL, persistent `/data`, one CPU, loopback-only host publishing, read-only rootfs, capability drop and no-new-privileges. RAM cap remains intentionally unset pending owner selection.
