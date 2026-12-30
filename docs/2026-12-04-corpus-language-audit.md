# Corpus Language Audit — C vs C++

- Date: 2026-12-04 ICT
- Status: PRELIMINARY SOURCE-LANGUAGE CLASSIFICATION
- Source SHA-256: `aae4106e4aebcebed78004e8d370c01c9b61bfb51ae19e03e8fb56941cf0bcbf`

## Finding

The corpus cannot be imported as 929 C-only problems. The PDF's Chapter 2 refers to the C language, but explicit operator-overloading tasks appear later in the source. C does not support user-defined operator overloading; the statements therefore require C++ if their stated requirement is preserved.

The following **12 items are explicitly C++-only** based on their source wording:

| Item | PDF page | Source requirement |
|---:|---:|---|
| 491 | 36 | Define `operator *` for two monomials |
| 492 | 36 | Define `operator /` for two monomials |
| 501 | 36 | Define `operator +` for two polynomials |
| 502 | 36 | Define `operator -` for two polynomials |
| 503 | 36 | Define `operator *` for two polynomials |
| 504 | 36 | Define `operator /` for two polynomials |
| 516 | 36 | Define `operator +` for two fractions |
| 517 | 36 | Define `operator -` for two fractions |
| 518 | 36 | Define `operator *` for two fractions |
| 519 | 36 | Define `operator /` for two fractions |
| 520 | 37 | Define `operator ++` for fractions |
| 521 | 37 | Define `operator --` for fractions |

The remaining 917 items are marked `UNCLASSIFIED`, not automatically `C`. Many may be implementable in C, but they still require source-language and syntax review before inclusion in the C track. The source's general description and chapter sequence are insufficient to classify every exercise individually.

## Product implications

1. Keep C and C++ as separate language/toolchain profiles. Never send a C++-only statement to the C compiler profile.
2. First release should use only verified C items. Explicit operator-overload tasks are excluded from the C path.
3. If equivalent C exercises are desired, create separately identified adaptations using named functions (for example `multiply_monomials`) rather than operator overloading. Treat these as derived variants with source attribution, review and their own statement/test versions; do not silently rewrite the original.
4. Preserve language per `ProblemVersion`, not only at chapter level. A chapter may contain both C-compatible and C++-specific content.
5. Do not add a C++ compiler just to ingest the 12 flagged items; a C++ track requires a separate product decision, curriculum and security/compiler profile.

## Index update

`source/extraction/exercise-number-index.csv` now includes `source_language_candidate`:

- `C++_ONLY_EXPLICIT_OPERATOR_OVERLOAD`: 12 items listed above.
- `UNCLASSIFIED`: 917 items awaiting content-level review.

No exercise is marked release-ready by this audit.


## POC metadata reconciliation — 2026-12-04

The recovered POC v3 `source_inventory.json` flags 11 items with `CPP_OPERATOR_REQUIRES_C_ADAPTATION`: 491, 492, 501, 503, 504 and 516–521. A direct read of the exact source PDF page 36 confirms that item **502 also explicitly asks to define `operator -` for two polynomials**. Therefore the manual source-language review finds **12 C++-only operator-overload items**. The POC's original issue-code set omitted 502; its source inventory is preserved unchanged, and `poc-reuse/task-evidence-overlay.csv` records the discrepancy as a sidecar.

This is an example why source inventory issue codes must be reviewed against original PDF wording, not trusted as complete classification.
