# 1,000-Exercise Corpus Ingestion Workflow

- Date: 2026-12-04 ICT
- Project state: `EXTRACTION COMPLETE / NORMALIZATION IN PROGRESS / NOT READY FOR PUBLICATION`
- Product scope: public self-learning platform; C-first; beginners aged 12–20
- Source: user-provided PDF titled “1000 bài tập lập trình”; 70 pages; SHA-256 `aae4106e4aebcebed78004e8d370c01c9b61bfb51ae19e03e8fb56941cf0bcbf`
- Current evidence: 929 numbered items (1–929) located exactly once; this version does not yet evidence 1,000 numbered items.
- Current blocker: page 1 is an image; no renderer/OCR package is installed in the KitMCP workspace; text blocks and layout have not undergone visual QA.

## 1. Objective

Convert teacher-shared exercises into a versioned, searchable C-practice bank without losing original wording, page provenance, mathematical notation, examples, language distinctions or attribution. The PDF is a source collection, not a ready-to-grade dataset.

## 2. Source intake

See [`SOURCE-MANIFEST.md`](./source/SOURCE-MANIFEST.md). Keep the user's accessible PDF and the earlier restricted Drive mirror as separate source versions. The current user's file is copied unchanged into `source/`. Its SHA-256 has been verified against the original path.

The user reports that the teacher shared the collection publicly without copyright restrictions and that attribution to Nguyễn Tấn Trần Minh Khang should be preserved. The embedded PDF Author metadata says “Gia Lộc Tấn”; this is a provenance discrepancy to verify against the image-only cover and rights/acknowledgement page. User confirmation is recorded but is not a substitute for inspecting the canonical source rights statement. Do not infer CC BY/CC0/public-domain licensing.

## 3. Current extraction results

- PDF 1.5, not encrypted, 70 pages.
- Page 1 is image-only; pages 2–70 contain extractable vector/text content.
- 23,480 text blocks and 87,440 Unicode characters extracted using a small Python standard-library parser; no package installation or PDF permission bypass was used.
- Positioned blocks retain page, object, font and x/y coordinates in `source/extraction/text-blocks.jsonl`; `pages.txt` is a convenience view only.
- The left-margin printed item markers are exactly 1–929, each once; `exercise-number-index.csv` contains the page mapping and review state. This is not yet a full segmentation of statements.
- Observed headings: chapters 1–8 and 10–13. Chapter 9 was not detected. Do not invent a missing chapter or the 71 remaining tasks.
- Limitations: no visual PDF rendering or OCR available in the workspace; Vietnamese accent placement, mathematical expressions, code, diagram fidelity and reading order need page-image comparison.

Detailed findings: [`PDF Extraction Audit`](./2026-12-04-pdf-extraction-audit.md).

## 4. Extraction and normalization pipeline

### 4.1 Preflight and raw extraction

1. Record filename, byte size, SHA-256, PDF version, encryption state, metadata and page count.
2. Preserve the source PDF unchanged and work only on copied/extracted outputs.
3. Extract embedded text before OCR. Use OCR only for image-only pages or regions with no usable text, after a suitable renderer/OCR tool is available.
4. Keep page-level positioned raw text blocks immutable; never treat a reflowed text dump as the canonical source.
5. Visually inspect the cover, contents, chapter boundaries, representative formula-heavy pages, code samples, tables and diagrams.

### 4.2 Exercise segmentation

1. Use the observed printed number as the source item number; numbering may continue across chapter boundaries.
2. Assign stable IDs as `source-version + printed-number`, for example `userpdf-aae4106e-0122`.
3. Store start/end pages and all associated source blocks/assets.
4. Detect continuations, multi-part tasks and sub-exercises; mark uncertain boundaries for human review.
5. Do not treat table-of-contents snippets, headings or formula fragments as complete problem statements.

### 4.3 Normalization

Each exercise record must contain:

- source version, SHA-256, source item ID, printed number, chapter and page span;
- original Vietnamese title and statement, with line/math/code layout preserved where relevant;
- exact input/output requirements, constraints, examples and edge conditions when present;
- source language classification: C, C++, pseudocode/algorithm, flowchart-only or unspecified;
- source solution/diagram references and contributor attribution;
- skill tags, prerequisites, provisional difficulty and rationale;
- transcription confidence, ambiguity flags, reviewer and review state.

Never invent missing constraints, samples, input validation rules or expected output. Use explicit `NEEDS_CLARIFICATION`.

## 5. Canonical states

- `NUMBERED_ITEM_LOCATED`: number marker and page located; no claim the statement is segmented.
- `EXTRACTED_RAW`: associated source blocks captured with page provenance.
- `SEGMENTED`: exercise boundaries and page span identified.
- `NORMALIZED`: source wording and fields transcribed into the schema.
- `VISUAL_REVIEW`: text/layout/math/code checked against page image.
- `NEEDS_CLARIFICATION`: statement or I/O contract is materially ambiguous.
- `LANGUAGE_REVIEW`: C/C++/pseudocode classification uncertain.
- `DUPLICATE_CANDIDATE`: possible duplicate/near-duplicate; retain until reviewed.
- `SPEC_REVIEWED`: expected behavior, constraints and edge cases approved.
- `TESTED`: reference solution and deterministic tests pass.
- `READY`: content, rights, pedagogy and technical checks approved for publication.
- `ARCHIVED`: unsuitable or superseded; retained for provenance.

The 929 index rows are currently only `NUMBERED_ITEM_LOCATED`; do not bulk-upgrade them to `READY` or imply full statement extraction.

## 6. Quality gates

### Gate A — source transcription

- Compare text, accents, formulas, symbols, indices, superscripts, code and diagrams with page images.
- Verify multi-column/position ordering and wrapped statements.
- Escalate all OCR or uncertain glyphs to manual review.

### Gate B — problem specification

- Confirm input, output, types, bounds, termination, invalid-input policy and formatting.
- Mark C vs C++ explicitly; pin the selected C standard and compiler profile.
- Confirm whether examples are exact or illustrative.
- Do not publish if two reasonable interpretations yield different accepted behavior.

### Gate C — deterministic grading

- Create an independently reviewed reference solution.
- Build public tests from examples and hidden tests from edge cases/constraints.
- Separate compile, runtime, wrong answer, timeout, memory and style feedback.
- Verify tests against multiple valid implementations where practical.
- Store test-suite and compiler-profile versions immutably.

### Gate D — teaching quality

- Assign learning outcomes and prerequisites; difficulty is based on concepts and problem-solving demands, not PDF page number alone.
- Flag repetitive, outdated, underspecified or non-autogradable items.
- Create progressive hints without copying a source solution verbatim.
- Add Memmaid diagrams only when they explain a meaningful algorithm/process.
- Keep runtime variable/stack/pointer traces separate from conceptual diagrams.

### Gate E — publication and safety

- Confirm rights/attribution and public release permission.
- Ensure hidden tests and reference solutions are protected.
- Validate arbitrary C execution in a dedicated sandbox before public access.
- Validate age-appropriate explanations and child-safety/privacy controls.

## 7. First processing batch

1. Visually verify 30 representative items across early control flow, functions, arrays, matrices, data types and pointers/linked structures.
2. Fully normalize 10–12 items for an end-to-end C editor/compiler/judge/hint/trace vertical slice.
3. Include simple input/output, condition/loop, array, function and one edge-case-heavy problem.
4. Independently author at least one transfer variant per skill; do not rely on source duplication to measure mastery.
5. Process the remaining corpus in resumable chapter batches after quality and platform gates pass.

## 8. Current artifacts and checklist

- [COMPLETED] Preserve user PDF unchanged under `source/` and verify SHA-256 against supplied path.
- [COMPLETED] Extract page-level text blocks without package installation.
- [COMPLETED] Build the 929-ID page index; exact sequence 1–929, no gaps/duplicates in the detected left-margin markers.
- [COMPLETED] Draft source-derived chapter map and beginner curriculum ordering.
- [PENDING] Inspect page 1, canonical source attribution and rights statement.
- [PENDING] Reconcile filename “1000” against 929 numbered IDs; obtain missing 71 tasks or correct the corpus count if the teacher confirms this is the full edition.
- [PENDING] Verify the absent Chapter 9 heading and source edition completeness.
- [PENDING] Render/visually inspect pages and correct extraction defects.
- [PENDING] Segment and normalize selected tasks; no task currently marked `READY`.
- [PENDING] Author reference solutions and deterministic tests for the first pilot slice.

## 9. Corpus readiness criteria

A task is ready only when the canonical source/version and attribution are traceable; original wording and page span are visually checked; language/compiler standard is explicit; I/O/constraints are unambiguous; teacher/reference solution and tests pass; hint/explanation quality is reviewed; and hidden tests/solution access controls are enforced. A release corpus also needs a reconciled completeness count and auditable rollback/version policy.
