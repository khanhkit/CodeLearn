# Content Rights, Provenance & Exercise-Corpus Ingestion Plan

- Updated: 2026-12-04 ICT
- Scope: public self-learning C/C++ exercise bank
- Source claim: user-reported collection of 1,000 exercises attributed to teacher Nguyễn Tấn Trần Minh Khang; current PDF version exposes 929 numbered IDs
- Provenance update: the user confirms that the teacher shared the collection publicly and without copyright restrictions.
- Current status: USER_CONFIRMED_PUBLIC_NO_COPYRIGHT / USER_PDF_VERSION_B_RAW_EXTRACTED / VISUAL_AND_RIGHTS_REVIEW_PENDING. The earlier encrypted mirror (Version A) remains unextracted; it is not the same file as the user-provided Version B.
- This is a product governance record, not a legal opinion.

## 1. Updated disposition

The user clarified that the 1,000-exercise set was publicly shared by the teacher and is not subject to copyright restrictions. This first-hand user-provided information supersedes the previous assumption that the only evidence was a third-party repost/download page.

**Project decision:** do not treat the collection as categorically blocked. Plan to ingest and use the collection as the primary seed corpus for the public self-learning product, preserve attribution to the teacher, and retain provenance at source and problem level.

Evidence state:
- [USER-CONFIRMED] The teacher shared the collection publicly and without copyright restrictions.
- [WEB-CORROBORATED] Public educational indexes attribute a 1,000-exercise C/C++ collection to Nguyễn Tấn Trần Minh Khang and link to Google Drive copies.
- [COMPLETED — candidate source downloaded] Candidate Google Drive PDF retrieved to source/1000-bai-tap-thay-nguyen-tan-tran-minh-khang.pdf; SHA-256 and byte size are in source/SOURCE-MANIFEST.md. User confirmation still governs the no-copyright provenance; canonical identity remains to be confirmed.
- [HISTORICAL VERSION A — extraction not performed] The earlier public mirror is encrypted with AESV2/AES-128 and has copy/extraction restrictions. No password bypass or permission override was attempted. This restriction does not describe the later user-provided PDF Version B.
- [PENDING] Check whether solutions and diagrams are part of the same teacher-shared set or separate third-party compilations. Track them as separate assets until provenance is clear.
- [PENDING] If future commercial redistribution is contemplated, confirm that it is within the teacher's stated no-restriction sharing scope.

Do not label the work "Creative Commons", "CC0" or "public domain" unless the source actually says so. Use the factual label "publicly shared by the teacher; no copyright restriction per user confirmation" and preserve attribution.

## 1A. User-provided Version B — current extraction evidence

The user later supplied `/home/coder/MCP/KitControl/.tmp/1000 bài tập lập trình.pdf`. It is now preserved unchanged as `source/1000-bai-tap-lap-trinh-user-provided.pdf`, SHA-256 `aae4106e4aebcebed78004e8d370c01c9b61bfb51ae19e03e8fb56941cf0bcbf`, 627,087 bytes, PDF 1.5, 70 pages, with no `/Encrypt` entry. It was extracted with a standard-library-only parser; no package was installed. Pages 2–70 yield 23,480 positioned text blocks / 87,440 characters. Page 1 is image-only and remains uninspected.

The numbered markers are exactly 1–929, without gaps or duplicates. The filename says 1,000; the 71-item discrepancy and missing Chapter 9 remain unresolved. Twelve items (491–492, 501–504, 516–521) explicitly require C++ operator overloading; the other 917 remain language-unclassified. No complete exercise statement has passed visual transcription, specification or test review; all 929 index rows remain `NUMBERED_ITEM_LOCATED` / `NOT_READY`.

PDF metadata has Author `Gia Lộc Tấn`, which differs from the user's intended teacher attribution Nguyễn Tấn Trần Minh Khang. Metadata does not prove authorship; inspect the image-only cover, acknowledgements and rights statement against the teacher's canonical copy before public release. Preserve the user-provided provenance claim separately from this unresolved identity/rights-page check.

Detailed records: `2026-12-04-pdf-extraction-audit.md`, `2026-12-04-corpus-language-audit.md`, `source/SOURCE-MANIFEST.md`, and `source/extraction/`.


## 2. Public source references located

1. JES.EDU.VN's 7 November 2023 article attributes a 1,000-exercise / 1,000-solution collection to Nguyễn Tấn Trần Minh Khang and links a Google Drive folder:
   https://drive.google.com/drive/folders/1utmt41GCFWCKjjX1vlHB9x3d64CZN3xF
2. A 24 October 2022 educational resource index lists a file titled "1000 bài tập lập trình thầy Nguyễn Tấn Trần Minh Khang":
   https://drive.google.com/file/d/1Bk3L1PaAK44nSs5EzjOREkmhQedP8ghV/view
3. Other public mirrors exist, but should not be treated as the canonical source. At least one user-uploaded mirror labels itself "All Rights Reserved"; that mirror's label is not evidence about the teacher's original file and should not override the user's direct provenance clarification.

The indexed pages corroborate attribution and public availability, not the exact file's embedded terms. The user-provided statement is retained as a distinct evidence record.

## 3. Content structure expected

The public description indicates a broad beginner-to-intermediate progression:
- Algorithm flowcharts and fundamentals;
- C syntax and expressions;
- conditional and loop structures;
- functions;
- one-dimensional arrays;
- matrices and square matrices;
- abstract data types;
- recursion;
- pointers;
- linked lists;
- strings;
- file operations.

The current user-provided PDF text layer shows chapter headings 1–8 and 10–13, with a continuous numbered sequence of 929. Chapter 9 and the remaining 71 implied by the title remain unresolved; see the PDF audit. The image-only first page has not been inspected.

## 4. Ingestion architecture

Use a staged, reversible import. Preserve the source document unchanged and store normalized items as versioned records.

### Stage A — source registration
- Register canonical PDF/Drive item, title, attributed teacher, source URL, acquisition date and source version.
- Record the user's provenance confirmation and the date it was provided.
- Compute SHA-256 for the downloaded source file.
- Keep the original PDF read-only; never overwrite it with OCR output.
- Record whether the file includes problem statements, teacher solutions, diagrams or separately contributed material.

### Stage B — extraction
- Inspect page count, text layer, page dimensions, language and image-only pages.
- Extract embedded text first; OCR only scanned pages.
- Preserve page number and source order for every extracted item.
- Detect exercise headings and chapter boundaries; do not assume numbering is globally unique.
- Save raw extraction separately from normalized text so OCR mistakes remain auditable.
- Human-check equations, superscripts, fractions, matrices, pointer syntax, diagrams and I/O examples.

### Stage C — normalization
Each exercise becomes a record with:
- stable source item ID (source edition + chapter + printed exercise number);
- source title, author attribution, chapter, page and source URL;
- original Vietnamese statement (verbatim, normalized Unicode but not semantically rewritten);
- optional translation as a separate derived field;
- learning outcomes, prerequisites, concepts and difficulty estimate;
- input/output contract, constraints, examples and edge cases;
- language and standard (C, C++ or unspecified pending teacher review);
- source solution reference stored separately from student-facing content;
- extraction confidence and human-review status;
- content version and provenance.

Do not silently convert a C++ task into C. Mark language ambiguity for teacher review.

### Stage D — problem quality and assessment
- Verify that the statement contains enough information to solve the problem.
- Resolve missing constraints and ambiguous I/O with an instructor; do not invent them as if they came from the source.
- Create public examples and private tests independently from the problem specification.
- If a source solution exists, use it as a reference candidate, not as the sole test oracle.
- Compile candidate solutions against a pinned C17/GCC profile where C is appropriate.
- Add boundary, overflow, memory-safety and algorithmic edge tests.
- Track suitability for exact-output autograding, function/unit tests, visual explanation or manual grading.
- Preserve source difficulty/order metadata; add platform tags without rewriting source facts.

### Stage E — release
- Teacher reviews wording, language, expected behavior, constraints, tests and reference solutions.
- Mark each item READY, NEEDS_CLARIFICATION, DUPLICATE, NOT_C_EXERCISE, C_OR_CPP_AMBIGUOUS, MISSING_TEST_ORACLE or REJECTED.
- Publish only READY items; maintain immutable versions and an audit trail.
- Keep solutions hidden by default, visible only in configured teaching/practice modes.

## 5. Recommended pilot strategy

Use the teacher's 1,000-item collection as the source pool. Do not restrict the pilot to the 12 independently authored briefs prepared earlier.

1. Inventory all chapters and extract a complete candidate manifest.
2. Select 30 representative items from the actual source corpus, covering fundamentals, branches/loops, functions, arrays, matrices, recursion, pointers, linked structures, strings and files.
3. Have a C instructor review those 30 and fill missing constraints/tests.
4. Choose 10–12 teacher-reviewed source items for the CodeGrade/PrairieLearn platform comparison.
5. Keep the 12 original briefs as supplemental transfer exercises, not replacements for the teacher's corpus.
6. After the pilot, expand ingestion in chapter batches; do not author 1,000 complete golden solutions before platform fit is established.

## 6. Rights and provenance ledger

Use a source-level record plus item-level inheritance. Suggested source status:
- USER_CONFIRMED_PUBLIC_NO_COPYRIGHT: teacher publicly shared and no copyright restriction per user confirmation.
- SOURCE_INSPECTED: canonical file and attribution/rights pages inspected.
- THIRD_PARTY_CONTENT_REVIEW: separately contributed solutions, diagrams or examples reviewed.
- READY_FOR_PUBLIC_RELEASE: provenance and content QA accepted for the public self-learning platform.
- SCOPE_REVIEW_REQUIRED: future distribution/commercial use differs from the public self-learning use currently planned.

Do not downgrade the entire source to UNVERIFIED merely because secondary reposts lack a license field. Conversely, do not let source-level status automatically clear separately attributed third-party material.

Required provenance fields:
- source work ID, source item ID, source version, source SHA-256;
- teacher attribution, source URL, source page and chapter;
- rights basis, rights evidence type and user confirmation date;
- content origin (teacher original / teacher solution / third-party addition / platform-authored);
- language, language confidence, reviewer ID and review status;
- commercial scope review and AI-processing scope if later applicable.

## 7. Platform implications

- CodeGrade/PrairieLearn pilot should use 10–12 source-derived, teacher-reviewed items, plus optional original transfer tasks.
- Import the full corpus into a versioned content bank, not hardcoded assignments.
- Separate source statements, teacher solutions, platform tests, AI hints and diagrams into distinct assets with access controls.
- Support Vietnamese Unicode, chapter/topic tags, source page references and problem versioning.
- Generate Memmaid diagrams and AI hints only from normalized, reviewed specifications, not noisy OCR text; verify the diagram library identity before dependency selection.
- Do not upload the full corpus to third-party AI providers until processing scope and vendor data handling are recorded.

## 8. Current action state

- [COMPLETED] User clarified that the teacher publicly shared the collection without copyright restrictions.
- [COMPLETED] Public indexes corroborate teacher attribution and identify candidate Drive sources.
- [COMPLETED] Downloaded candidate PDF from the public Drive file linked by an educational index; source file is preserved unchanged with SHA-256 manifest.
- [COMPLETED — Version A only] Inspected earlier public mirror: PDF 1.5, AESV2/AES-128, P=-1340; copy/extraction disabled, accessibility extraction allowed. It was not extracted.
- [COMPLETED — Version B] Preserved the user-provided 70-page unencrypted PDF and performed raw text-block extraction; indexed 929 distinct numbered markers and recorded the language/completeness discrepancies.
- [PENDING — Version B] Inspect image-only cover and rights/acknowledgement page; visually verify diacritics, equations, code, diagrams and reading order.
- [PENDING — Version B] Reconcile the 929/1,000 count, missing Chapter 9 and the Author metadata/teacher-attribution discrepancy.
- [PENDING] Normalize first 30 source exercises and prepare 10–12 for platform pilot.
- [PENDING] Instructor review and deterministic tests.
- [NOT AUTHORIZED] No production course or real student data upload in this content-ingestion phase.

## 9. References

- JES.EDU.VN, "1000 bài tập lập trình C/C++ có lời giải PDF của thầy Nguyễn Tấn Trần Minh Khang", 7 Nov 2023: https://jes.edu.vn/download-1000-bai-tap-lap-trinh-c-c-pdf
- Phạm Văn Thủy, educational resource index, 24 Oct 2022: https://khoahoc.laptrinhcoban.vn/2022/10/tai-lieu-lap-trinh-python-c-scratch.html
- Candidate Google Drive file: https://drive.google.com/file/d/1Bk3L1PaAK44nSs5EzjOREkmhQedP8ghV/view
- Candidate Google Drive folder: https://drive.google.com/drive/folders/1utmt41GCFWCKjjX1vlHB9x3d64CZN3xF

---
This report records the user's provenance clarification and a controlled ingestion plan. A candidate public Drive PDF has been downloaded and hashed, but its text has not been extracted because its PDF permissions disallow copy/extraction and the workspace lacks an accessibility extraction tool. Both source versions remain unchanged. The old public mirror remains restricted/unextracted; the later user-provided copy has raw text-block extraction only, not visual verification or normalized tasks.

## Scope update — 2026-12-04

The user confirms the teacher shared the 1,000-exercise collection publicly without copyright restrictions. The intended product is public self-learning, not classroom-only use. Keep attribution and provenance, do not invent a CC0/Creative Commons license label, and separately assess the PDF's technical extraction permissions. The earlier encrypted mirror remains unextracted. The user-provided copy is raw-extracted, but its cover/rights page and per-item content still require visual QA; do not conflate the two versions.
