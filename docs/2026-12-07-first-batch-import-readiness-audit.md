# First Batch Import Readiness Audit — Initial 77/82/88/122; Alternatives 85/89

- Date: 2026-12-07 ICT
- Status: independent metadata/source-contract reconciliation; **no candidate promoted to READY**.
- Scope: initial four seed candidates from `2026-12-04-first-batch-candidate-map.md`, alternative candidates 85/89, recovered package 3.2 manifests, current POC importer and C17 execution profile.
- Source of truth: CodePracticePlatform project filesystem. No source PDF, private test, reference C or database record was modified.

## 1. Executive result

The initial four candidates have useful historical local-reference evidence, but none can be imported unchanged into the current POC. Alternative candidates 85 and 89 have authored normalized drafts, not independently approved content:

1. The archived package verification is GCC 13.2.0 **C11** (`-std=c11 -Wall -Wextra -Werror -pedantic -O2`), while the POC runner profile is **C17** (`-std=c17 -O0 -Wall -Wextra`). C17 compatibility is not established by C11 evidence.
2. The current POC importer and Submit path allow at most **20 test cases per problem**. Archived case counts are 29, 35, 1 and 71. Candidates 77, 82 and 122 need an explicitly selected, independently reviewed release suite of no more than 20 cases, or a separately benchmarked platform limit change. Never silently truncate.
3. All four archived manifests say `in_review` / `local_functional_verified`; none has guided-render approval, parent publication approval or online-sandbox verification. Technique review is also `not_run` for all four.
4. The selective `poc-reuse/archive-files` snapshot excludes the private asset directories. Manifests retain storage keys and SHA-256 values, but the referenced `private/bt-*/reference.c`, `spec.json`, `.in` and `.out` files are not present in this snapshot. The archived evidence can be read, but its private assets cannot be independently rehashed or rerun from the present snapshot.
5. Language classification remains `UNCLASSIFIED_NEEDS_ITEM_LEVEL_REVIEW` for each candidate in `task-evidence-overlay.csv`. Chapter context is not item-level C17 approval.

## 2. Candidate evidence matrix

| Candidate | Historical local cases | Public / hidden | Checker | Key adaptation or issue | Current decision |
|---|---:|---:|---|---|---|
| `bt-0077` | 29 | 2 / 27 | integer tokens, checker 3.1.0 | `1 <= n <= 10000`; sum `1..n`; normalized note says same concept as source item 1. Compare duplicates before choosing this as the scalar-I/O seed. | HOLD — duplicate and C17 review |
| `bt-0082` | 35 | 2 / 33 | float tokens, tolerance `1e-9`, checker 3.1.0 | Three finite decimal inputs, at most 2 decimal places, each in `[-1000,1000]`; this is an authored input-domain adaptation. | CONDITIONAL — strongest branch/condition candidate after source and C17 review |
| `bt-0088` | 1 | 1 / 0 | exact text, checker 3.1.0 | No input; exact `ABCDEFGHIJKLMNOPQRSTUVWXYZ` plus final newline. The source explicitly requests a `for` loop, but output equality cannot prove the required technique. | CONDITIONAL — simplest I/O import shape, but technique review still required |
| `bt-0122` | 71 | 2 / 69 | float tokens, tolerance `1e-9`, checker 3.2.0 | `1 <= n <= 40`, decimal inputs up to 2 places, values `[-10000,10000]`, 0-based indexing, first maximum wins. Program-I/O adaptation; source does not require a function. | HOLD — I/O contract and C17 review |

All four manifests report `status=in_review` and `readiness=local_functional_verified`. The prior package report says trusted references passed normal, UBSan and ASan+UBSan; ASan leak detection was disabled (`detect_leaks=0`), so there is no leak-check pass. These are historical reference tests, not learner-code sandbox tests.

## 3. Detailed findings

### 3.1 `bt-0077` — sum 1 through n

- Raw extracted source: “Viết chương trình tính tổng của dãy số sau: S(n) = 1 + 2 + 3 + … + n.” Page 6; source raw SHA-256 `19874a8f251ac0f107ca07a60e8f61e5765828f2a5afd4c2dbe7bb2ebc24c14c`.
- Normalized input domain is `1 <= n <= 10000`; maximum sum is 50,005,000 and fits a signed 32-bit integer.
- The batch explicitly records this as the same concept as source item 1. A text-layer cross-check confirms item 1 on page 2 of the same user-provided PDF is also S(n)=1+2+...+n. Source item 86 on page 7 is instead the sum of cubes and is distinct. Preserve source IDs, but do not select 77 as the first scalar task while the duplicate remains unresolved.
- Historical evidence: 29 cases (2 public, 27 hidden), integer-token checker. Technique, parent approval, guided render and online sandbox all remain `not_run`.
- Required before import: visually verify the original source page; resolve duplicate role; confirm C language; rebuild trusted reference under exact C17 profile; independently review boundaries and select up to 20 release cases without discarding the full private QA suite.

### 3.2 `bt-0082` — maximum of three real numbers

- Raw extracted source: “Viết chương trình tìm số lớn nhất trong ba số thực a, b, c.” Page 7; source raw SHA-256 `e4a501daaf430c559a6adf095b5306747a3968dc69d50107623c25ad9c8825dd`.
- Normalized domain: finite decimal tokens with at most two fractional digits; each input in `[-1000,1000]`; output compared with tolerance `1e-9`.
- This is a narrower authored domain than “real numbers” in the source. The restriction must be visible in the released statement and explicitly approved; do not imply all representable real values are supported.
- Historical evidence: 35 cases (2 public, 33 hidden), float-token checker. Tie cases, signed zero and output precision should be explicit in the release contract even though the maximum value itself is unambiguous.
- Required before import: visual/source and language review; approve the two-decimal adaptation; confirm parser/formatting contract; rerun C17 reference and checker; select up to 20 release tests covering equal values, negative/zero/positive, extrema and fractional boundaries.

### 3.3 `bt-0088` — print A through Z using `for`

- Raw extracted source: “Hãy sử dụng vòng lặp for để xuất tất cả các ký tự A tới Z.” Page 7; source raw SHA-256 `9bfee998daf85166b803e5afc3b29fed62b75a4684360bb3896518796cb99cc7`.
- Normalized contract: no input; exact ASCII `ABCDEFGHIJKLMNOPQRSTUVWXYZ` followed by one newline.
- Historical evidence contains exactly one public test. That proves only output behavior for the reference program; a learner could produce the same output without using `for`.
- The batch correctly records `technique_review=not_run`. Do not mark the technique requirement satisfied based on the output checker. Either retain a human-reviewed technique requirement in the learning workflow or ask the content owner to approve an output-only adaptation with a clearly revised statement.
- This candidate alone fits the current 20-case import limit, but it is not publication-ready. A one-case exact-output suite is also weak as a broad regression suite, though the task's output is deterministic.

### 3.4 `bt-0122` — maximum of a one-dimensional real array

- Raw extracted source: “Tìm giá trị lớn nhất trong mảng một chiều các số thực.” Page 12; source raw SHA-256 `0b95e8d7a645529d9ada5e631e5c1f9aabcfe2204c317e42508600e7fd06cc39`.
- The archived adaptation defines `1 <= n <= 40`, decimal values up to two places, `[-10000,10000]`, 0-based indexing and first occurrence on ties.
- The batch handbook says “Đề nguồn yêu cầu hàm” and that the current package instead grades equivalent program I/O. The exact user-provided source PDF text layer (SHA-256 `aae4106e4aebcebed78004e8d370c01c9b61bfb51ae19e03e8fb56941cf0bcbf`, page 12) says only “Tìm giá trị lớn nhất trong mảng một chiều các số thực.” It does not require a function. The immediately following items 123–127 explicitly begin “Viết hàm”, which distinguishes the source wording. Treat a function requirement as an unsupported batch-handbook adaptation, not a source requirement.
- Historical evidence: 71 cases (2 public, 69 hidden), float-token checker 3.2.0. `function_harness`, technique review, guided render, parent approval and online sandbox are all `not_run`.
- Required before import: approve the program-I/O adaptation (the source does not specify input/output layout); confirm array input format, n range, numeric domain, index/tie semantics; independently review tests; run the reference under C17; select at most 20 release cases with explicit coverage. No function harness is required by the source statement. Keep the 71-case package private for full offline QA if the original private assets are recovered.

## 4. Current POC compatibility

The current app enforces the same 20-case ceiling in two places:

- `implementation/poc/apps/api/src/store.ts`: reviewed import rejects `p.tests.length > 20` (`INVALID_TEST_SUITE`).
- `implementation/poc/apps/api/src/app.ts`: Submit rejects test suites above 20 (`TEST_SUITE_NOT_CONFIGURED`).

Therefore:
- 77: 29 archived cases — not import-compatible as-is.
- 82: 35 archived cases — not import-compatible as-is.
- 88: 1 archived case — count-compatible only, not content/technique-ready.
- 122: 71 archived cases — not import-compatible as-is.

Recommendation: retain the 20-case application budget for the first POC. For each selected exercise, author a separate release suite of up to 20 cases, ensure it covers every declared input class/boundary, and keep the full archived suite outside the public app for offline QA. If the 20-case budget proves inadequate, benchmark and revise both import and execution policy together; do not raise only one limit.

## 5. Toolchain and trust-boundary mismatch

The recovered package report and `arrays/evidence/verification-normal.json` record GCC 13.2.0 and C11 flags:

`-std=c11 -Wall -Wextra -Werror -pedantic -O2`

The current POC server-owned profile is:

`-std=c17 -O0 -Wall -Wextra`

C11 success is useful historical evidence, but it is not a C17 run receipt. Recompile trusted reference sources and rerun selected cases with the exact current C17 compiler image/profile before content approval. Also note:

- `execution_boundary` in the archive states “trusted authored references only”.
- Sanitizer and subprocess timeout checks do not sandbox hostile learner code.
- No online sandbox or resource enforcement was verified in the archived content package.
- The app's Judge0 integration is still disabled and has not been tested against a live dedicated runner.

## 6. Snapshot availability and reproducibility

The current selective snapshot includes package JSON, evidence JSON, normalized handbooks, checker/tool sources and asset manifests. It excludes `private/` directories. For example, these referenced assets are absent from the snapshot:

- `source_31_121/private/bt-0077/reference.c`
- `source_31_121/private/bt-0082/reference.c`
- `source_31_121/private/bt-0088/reference.c`
- `arrays/private/bt-0122/reference.c`

The batch manifests provide their expected SHA-256 hashes and storage keys. That is useful provenance metadata, but not the bytes required to independently recompute hashes or rerun references/fixtures. Do not reconstruct private assets from descriptions, examples or expected hashes. Recover the exact original package or source assets through an authorized path before C17 revalidation.

## 7. Release sequence recommendation

1. Recover the exact private assets and confirm their hashes against batch manifests.
2. Inspect original PDF page images and settle each source statement, language and attribution.
3. Resolve 77 duplicate role, 82 decimal-domain narrowing, 88 `for` technique assessment and 122 program-I/O adaptation (the source does not require a function).
4. Rebuild trusted references with the exact C17 profile; rerun the full offline suite where assets are available.
5. Create a separately versioned release suite of no more than 20 tests per candidate, with documented public/hidden split and coverage rationale.
6. Obtain independent content/technique review, rights/provenance approval and owner publication approval.
7. Only after a live isolated runner is independently validated should any candidate be imported/published in the POC.

**Current disposition:** keep all four as `CANDIDATE_ONLY` / unpublished. No JSON import record was created, no hidden test content was copied, and no publication evidence was fabricated.


## 8. Source-PDF text-layer cross-check — 2026-12-07

The exact user-provided source file was re-opened from the project filesystem using a temporary PyMuPDF install in `/tmp` (no project dependency or workspace package change). Its SHA-256 remains `aae4106e4aebcebed78004e8d370c01c9b61bfb51ae19e03e8fb56941cf0bcbf`; it has 70 pages and extractable text on pages 6, 7 and 12. The text layer was extracted, and pages 6, 7 and 12 were rendered and visually inspected; page 2 was text-layer checked for item 1.

Verified source wording:
- Page 6, item 77: `S(n) = 1 + 2 + 3 + … + n`.
- Page 7, item 82: maximum of three real numbers; item 88 explicitly says to use a `for` loop to output A through Z; item 86 is `1^3 + 2^3 + 3^3 + … + n^3`.
- Page 12, item 122: “Tìm giá trị lớn nhất trong mảng một chiều các số thực.” It does **not** say “Viết hàm”. Items 123–127 immediately following explicitly use “Viết hàm”.
- Page 2 of the same user-provided PDF has item 1 “Tính S(n) = 1 + 2 + 3 + … + n”. This confirms item 77 is a duplicate mathematical task of item 1. A second corpus PDF, `1000-bai-tap-thay-nguyen-tan-tran-minh-khang.pdf` (SHA-256 `9f9a35763d2e1580782ee73df3b85a2550913014adeabe9708cae5672fb4a2e7`), independently corroborates item 1 and also lists item 86 as the sum of cubes, distinct from item 77.

Consequences:
1. Correct the candidate map: item 86 is sum of cubes, not another sum 1..n. The 77/86 overlap claim was a transcription/indexing error.
2. Keep item 77's duplicate warning against item 1; do not count item 86 as the duplicate.
3. Remove the claimed source function requirement for item 122. The source contract is algorithmic maximum over a one-dimensional real array; any console input/output format and numeric bounds remain platform-authored adaptations that need explicit approval.
4. Neither PDF's embedded metadata author is sufficient to establish the teacher attribution: both report `Gia Lộc Từ`. The cover/acknowledgement/rights provenance remains a separate open check.

No candidate was imported into a persistent project database or published. Draft JSON records for 85 and 89 were created and imported only into an ephemeral integration-test database to verify draft visibility and the pending-evidence publication gate. No private test/reference assets were accessed, reconstructed or copied.

### 8.1 Alternative seed candidates from the same chapter

The archived evidence overlay also shows:
- `bt-0085` (month-to-quarter): 11 archived input/output fixture pairs; no duplicate group recorded. It is a compact input/branch candidate, but still has no verified current test bundle/reference and needs an explicit month/output contract.
- `bt-0089` (sum positive odd integers below N): 33 archived fixture pairs; no duplicate group recorded. It is a stronger accumulator-loop alternative to duplicate candidate 77, but bounds, overflow, exact input/output and C17 evidence remain open.
- `bt-0079` (count digits): 43 archived fixture pairs, but duplicate group `DUP-018` includes items 43, 79 and 752; semantic duplicate review is required before selection.

These counts are archived fixture metadata, not verified current-product test bundles. The shortlist 85/82/89/122, with 88 as an optional explicit `for` technique task, is only a review order proposal. No task is promoted to READY.

### 8.2 Recovered normalized drafts for candidates 85 and 89

The archived public normalized handbook (not the excluded private reference/test files) supplies draft contracts:
- `bt-0085`: input integer month `m`, `1 <= m <= 12`; output quarter `1..4`; examples `1 -> 1` and `12 -> 4`. This is a sensible compact input/branch task. The handbook explicitly labels I/O/bounds/edge conventions as authored adaptations and says independent/parent approval is absent.
- `bt-0089`: input integer `N`, `1 <= N <= 1,000,000,000`; sum all positive odd integers strictly less than `N`; `N=1` gives `0`. The example at `N=1,000,000,000` gives `250,000,000,000,000,000`. The normalized handbook currently calls the output only “an integer”; the release contract must explicitly require signed 64-bit output (`long long` in C17). The closed-form oracle is `(N / 2)^2` using integer division. It was checked against iterative summation for every `N` from 1 through 100,000 and at `N=1,000,000,000` (expected `250,000,000,000,000,000`). The newly authored draft C17 reference was also compiled with Zig 0.16.0 `zig cc` for `aarch64-linux-musl` using `-std=c17 -Wall -Wextra -Werror -pedantic -O2 -static`; all 12 authored draft cases passed. This is not the exact GCC runner image and is not independent reference/test review.

Both are authored adaptations without independent/parent approval. Reuse them as draft material only; do not import them or claim their archived fixture metadata proves current C17 correctness.
