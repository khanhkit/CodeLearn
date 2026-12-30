# C-First Beginner Curriculum Map from the User-Provided Corpus

- Date: 2026-12-04 ICT
- Status: DRAFT / SOURCE-DERIVED TOPIC MAP; not yet lesson-ready
- Audience: beginners aged 12–20; self-paced; Vietnamese-first
- Corpus: user-provided PDF, SHA-256 `aae4106e4aebcebed78004e8d370c01c9b61bfb51ae19e03e8fb56941cf0bcbf`

## 1. What the source actually contains

The source provides 929 numbered markers across 70 PDF pages. Twelve items in the data-abstraction chapter explicitly require C++ operator overloading; 917 have not yet been language-classified. The chapter map below is inferred from visible text-layer headings and item-number boundaries. It is a taxonomy starting point, not a validated syllabus. Chapter 9 is absent from the detected heading sequence, and PDF page 1 remains uninspected.

| Source order | Observed topic | Item range | Beginner learning objective |
|---:|---|---:|---|
| 1 | Algorithm flowcharts | 1–76 | Express a solution as ordered steps; trace values and simple formulas before coding |
| 2 | Programming in C | 77–81 | Understand the C program skeleton, input/output and first executable programs |
| 3 | Control structures | 82–114 | Use sequence, selection and repetition; predict paths and loop state |
| 4 | Functions | 115–121 | Decompose a task; define parameters, return values and function contracts |
| 5 | One-dimensional arrays | 122–310 | Traverse, search, count, aggregate, filter and sort sequences |
| 6 | Matrices | 311–428 | Model 2D data; row/column traversal, boundaries and transformations |
| 7 | Square matrices | 429–474 | Use diagonals, triangular regions and square-matrix properties |
| 8 | Data abstraction / user-defined data | 475–701 | Model records and domain objects; compose related fields; work with structured collections |
| 10 | Recursion | 702–768 | Define base cases and recursive reduction; trace recursive calls and stack frames |
| 11 | Pointer programming | 769–777 | Understand addresses, indirection and pointer safety |
| 12 | Linked lists | 778–860 | Represent dynamic nodes; insert, remove, search and traverse safely |
| 13 | Binary trees | 861–929 | Model hierarchical structures; traverse and reason about nodes/subtrees |

## 2. Language boundary

The initial C track uses explicit ISO C17 mode with a pinned compiler profile; do not rely on the compiler default. See [`C Toolchain and Language-Version Decision`](./2026-12-04-c-toolchain-decision.md).

Do not treat the entire source as C-only. Exclude items 491–492, 501–504 and 516–521 from the initial C path unless creating separately reviewed C adaptations with named functions. Keep original C++ tasks intact in the source corpus. All remaining item IDs stay language-unclassified pending full statement/code review. See [`Corpus Language Audit`](./2026-12-04-corpus-language-audit.md).

## 3. Suggested learner path

Preserve the source identifiers and chapter grouping, but do not force a novice to complete every item in source order. Use a short concept path, then offer optional challenge tracks:

1. **Start here:** tiny C input/output and arithmetic tasks; predict output, trace variables, then edit a worked example. Use a small, curated subset from source items 1–114 only after checking that each item has a clear C statement.
2. **Control flow:** conditions and loops before broad array practice; include tracing and Parsons/code-ordering scaffolds.
3. **Functions:** introduce simple function tasks and reuse them to decompose array operations.
4. **Arrays:** one-dimensional arrays first; search/count/aggregate before sorting and multi-condition tasks.
5. **Matrices:** row/column operations and square-matrix diagonals after arrays are stable.
6. **Structured data:** introduce structs and records before collections of records; distinguish concepts present in the source from code-language assumptions.
7. **Recursion:** begin with short mathematical recurrences and function-call traces; show stack frames before more complex tree recursion.
8. **Pointers and dynamic structures:** teach addresses and pointer invariants before linked lists, then trees. These remain advanced/optional until the learner has sufficient C foundations.

## 4. Scaffolding contract per skill

For each new skill, build the same ladder:

- Read a 5–15 line working example and predict its output.
- Trace one variable/state change or one control-flow branch.
- Complete one missing expression/statement or arrange a few code blocks.
- Modify the example to meet a small new requirement.
- Solve one precisely specified exercise independently.
- Solve a near-transfer problem later, with different values or context.

Hints are optional and progressive. They do not reduce mastery or competitive points. Memmaid diagrams are used only for conceptual algorithm/flow diagrams; variable/stack/pointer traces are a separate runtime visualization.

## 5. Do not turn the source table into the public course automatically

- Some exercises may be underspecified, duplicated, too advanced, or rely on outdated C conventions.
- The extracted PDF text splits diacritics, equations and superscripts into positioned glyphs. Text blocks are not yet normalized into reliable statements.
- Each published task needs explicit input/output, constraints, examples, standard/compiler profile, deterministic tests and an admin-reviewed explanation.
- Sequence should be driven by prerequisite readiness and learner progress, not solely by source pagination or exercise count.
- Do not rank beginners by completion speed or number of retries. Competitive scoring remains separate from skill mastery.

## 6. Release candidate selection

The current source-derived 13-item candidate set and the four-task vertical-slice proposal are documented in [`First Beginner-C Batch`](./2026-12-04-first-batch-candidate-map.md). These are selection candidates only; no task has passed specification or visual review.

Start with 30 representative source items distributed across early topics. Human-verify all 30; fully specify, implement reference solutions and test 10–12 items for the initial vertical slice. For the first public path, choose 8–12 very small tasks spanning input/output, arithmetic, conditionals, loops, functions and basic arrays only after verifying the source statements. Add an independent transfer task per skill.

No source item is marked `READY` by this map. All remain `NUMBERED_ITEM_LOCATED` until transcription, specification, deterministic grading, teaching and rights review pass.


## Diagram dependency correction — 2026-12-04

The active requirement is the user-specified Memmaid library for optional AI-hint algorithm diagrams. The exact package/repository/API is not verified; Mermaid.js is not assumed to be the same library. Use a provider adapter and text fallback until identity is confirmed.
