# First Beginner-C Batch — Candidate Selection from Source PDF

- Date: 2026-12-04 ICT
- Status: CANDIDATE MAP ONLY / NOT NORMALIZED / NOT READY
- Source version: user-provided PDF, SHA-256 `aae4106e4aebcebed78004e8d370c01c9b61bfb51ae19e03e8fb56941cf0bcbf`
- Initial platform profile proposal: ISO C17; exact compiler image/version not selected

## 1. Selection rule

Select a small progression with visible concept steps rather than importing the first 12 page numbers blindly. Include simple scalar I/O, expressions, conditions, loops, elementary number algorithms and the first array operations. Keep each source ID stable. The descriptions below are short source-derived summaries; they are not a transcription approval, and the source's input/output format, bounds and conventions are often absent.

## 2. Candidate sequence

| Order | Source ID | Page | Source task (short description) | Skill focus | Learning role | Language evidence | Gate |
|---:|---:|---:|---|---|---|---|---|
| 1 | 77 | 6 | Sum integers 1 through n | Basic input/output, accumulation | First complete C exercise | Chapter 2 is explicitly headed “Programming in C”; item-level review still required | Transcribe I/O and bound for n |
| 2 | 79 | 6 | Count digits of positive integer n | Integer arithmetic, loops | First loop/number decomposition | Same Chapter 2 context | Clarify n=0/leading sign and integer range |
| 3 | 82 | 7 | Find the largest of three real numbers | Comparisons, conditional branches | First decision exercise | Chapter 3 control-flow context; confirm source language | Define tie behavior and numeric input |
| 4 | 83 | 7 | Read two real numbers and test whether they have the same sign | Boolean conditions | Compound conditions | Chapter 3 context | Define zero-sign semantics |
| 5 | 84 | 7 | Solve and discuss the equation ax+b=0 | Branches, degenerate cases | Boundary-case reasoning | Chapter 3 context | Resolve a=0, b=0 and output contract |
| 6 | 86 | 7 | Sum 1+2+…+n | Loop invariant, accumulator | Canonical loop practice | Chapter 3 context | Check overlap with item 77; preserve both source IDs, assess duplicate intent |
| 7 | 87 | 7 | Find smallest positive n with 1+…+n greater than 10000 | Loop termination | Condition-driven loop | Chapter 3 context | Clarify whether n is output and arithmetic type |
| 8 | 88 | 7 | Print characters A through Z using `for` | Counted loop, character values | First explicit `for` task | Chapter 3 context | Verify required output formatting/locale |
| 9 | 92 | 7 | Greatest common divisor of two positive integers | Repeated reduction / Euclidean algorithm | Algorithmic reasoning | Chapter 3 context | Confirm allowed method, bounds and zero not included by wording |
| 10 | 93 | 7 | Test whether an integer is prime | Loop bounds, divisibility | Number-theory practice | Chapter 3 context | Define input range and n<2 result |
| 11 | 122 | 12 | Maximum value in a one-dimensional real array | Array traversal, running maximum | First array milestone | Chapter 5 context; item-level language review | Define n>=1 or empty-array behavior |
| 12 | 124 | 12 | Test whether an integer array contains an even value below 2004 | Array scan, predicate/flag | First array condition | Chapter 5 context | Clarify strict `<2004`, negatives, short-circuit vs count output |
| 13 | 128 | 12 | Read a one-dimensional real array | Array input routine | Supporting skill task, not necessarily standalone user problem | Chapter 5 context | Specify n bounds and input format |

## 3. Why these are candidates, not ready problems

- Many statements do not define console input layout, output labels, numeric bounds, invalid input or precision requirements.
- Items 77 and 86 appear highly overlapping; they should be compared, not deduplicated automatically.
- Item 84 has degenerate equation cases that materially change expected output.
- Item 83 needs a precise policy for zero and the meaning of “same sign”.
- Item 92/93 need precise integer bounds and edge-case semantics.
- Array items need a declared index convention and n limits.
- Extracted text is not visually verified. The full page may contain diagrams, mathematical formatting or continuation notes not represented faithfully in the text view.
- Language is inferred from chapter context for many candidates; no compiler or reference solution has been run.

## 4. Normalization checklist for each selected item

1. Compare original page image and transcription; preserve source text unchanged.
2. Resolve language/toolchain per item. The Chapter 2 heading supports C context for items 77–81; later items require item-level review.
3. Specify input, output, constraints, integer/real types, overflow assumptions, EOF/invalid-input policy and formatting.
4. Add examples only from the canonical source or clearly label platform-authored examples.
5. Author an independent reference solution and tests for normal, boundary and adversarial-but-in-policy inputs.
6. Verify deterministic grading against multiple valid implementations.
7. Add concept tags, prerequisite and progressive hints; do not infer mastery from one accepted submission.
8. Publish only after rights, content, security and reviewer gates pass.

## 5. Pilot vertical slice recommendation

From this candidate set, select one scalar input/output problem, one condition problem, one loop problem and one array problem after specification review. A practical first four are 77, 82, 88 and 122, provided the instructor resolves the missing I/O and boundary contracts. Add 79 or 93 to cover beginner debugging and integer-boundary cases. Do not implement the entire 929-item corpus before validating this small vertical slice.

All 13 entries remain `CANDIDATE_ONLY`. The source index remains `NUMBERED_ITEM_LOCATED`; no item has been upgraded to `READY`.


## 6. Existing POC evidence for the four seed candidates

The recovered POC already contains normalized source records, trusted C references, per-task specifications, flowchart source and local test fixtures for all four initial candidates. Do not re-author these from zero; import as **historical draft evidence**, review each adaptation and run again under the current C17 profile. POC batch checks are recorded as `local_functional_verified` / `in_review`, not published.

| ID | POC source batch | Archived fixture pairs | Existing decision/adaptation | Remaining review gate |
|---:|---|---:|---|---|
| 77 | 3.2 source 31–121 | 29 | Integer tokens; n=1..10,000; duplicate concept with source item 1, but source ID retained | Check normalized formula/output contract and duplicate relationship; rerun C17 and review independently |
| 82 | 3.2 source 31–121 | 35 | Finite decimals limited to 2 decimal places and ±1,000; floating-token checker tolerance 1e-9 | Confirm the decimal-domain adaptation and tie cases; rerun C17 |
| 88 | 3.2 source 31–121 | 1 | No input; exact output `ABCDEFGHIJKLMNOPQRSTUVWXYZ` plus newline | Functional output does not prove the requested `for` loop; technique review remains `not_run` |
| 122 | 3.2 arrays 122–200 | 71 | n=1..40, array values [-10,000,10,000], max 2 decimal places, 0-based indexing, first maximum wins | Source asks for a function; POC adaptation is program I/O and function-signature/harness is `not_run`; review/adapt explicitly |

All four archived packages record local C-reference, UBSan and ASan+UBSan success. ASan was run with leak detection disabled; leak checking is not verified. Flowchart AST/graph structure was checked, but rendered diagrams, technique review, owner approval and an online learner-code sandbox were not. Historical package notes identify GCC13.2.0/C11, so no result is a C17 verification. The test fixtures are synthetic educational data.

This evidence is mapped in `poc-reuse/task-evidence-overlay.csv`. Private case inputs/expected outputs and reference source remain inside the original archive; they were not copied into learner-accessible content.
