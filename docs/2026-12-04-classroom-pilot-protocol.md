# Classroom Pilot Protocol — 12 Original C Exercise Briefs

- Prepared: 2026-12-04 ICT
- Status: CURRICULUM BLUEPRINT / NOT YET PUBLISHED
- Purpose: identical, rights-clear pilot workload for CodeGrade and PrairieLearn
- Source rule: this document contains 12 independently authored supplemental briefs. The user's teacher-shared public/no-copyright 1,000-exercise corpus is now the primary source pool; select 10–12 teacher-reviewed source items for the platform pilot and use these original briefs as optional transfer exercises.
- Scope: introductory C, single-file by default; one optional multi-file extension.
- Student data: use synthetic accounts/data only until school and vendor privacy reviews pass.

## 1. Pilot objectives

This pilot is not a contest and does not attempt to validate every future feature. It should answer whether an existing classroom platform can handle the core teacher/student journey with minimal custom code.

Evaluate:
1. Can a teacher create a C assignment, compiler profile, tests and rubric without developer help?
2. Can a beginner understand compile errors, stdin, output and hidden-test feedback?
3. Can a learner resubmit after feedback without losing source history?
4. Can the system distinguish compile failure, runtime failure, wrong output, bounds/memory issue and rubric feedback?
5. Can the teacher/TA inspect submissions, provide line-level feedback, override a grade and export results?
6. Can the course/problem content be versioned and reused?
7. Do access controls and privacy settings fit the school context?
8. Do diagrams/hints help without revealing the solution too early?

## 2. Exercise catalog

These 12 briefs are intentionally original. The final statements, numeric constraints, examples, hidden tests and golden solutions still require a C instructor to author/review before publication.

| ID | Working title | Skills | Primary assessment | Useful visualization |
|---|---|---|---|---|
| C01 | Bench Power Summary | stdin, integer arithmetic, formatting, min/max | compile + exact I/O + boundary values | Mermaid input/process/output |
| C02 | Temperature Band Monitor | if/else, inclusive boundaries, invalid values | exact I/O + boundary tests | Mermaid decision tree |
| C03 | Battery Session Accumulator | sentinel-controlled while loop, sum/count/average | exact I/O + empty/one/many samples | Mermaid loop |
| C04 | Signal Quality Histogram | counted loops, counters, mutually exclusive categories | exact I/O + boundary bins | Mermaid branch/loop |
| C05 | Greenhouse Humidity Report | arrays, traversal, min/max/average, index bounds | I/O + array edge cases + sanitizer profile | Python Tutor array trace (synthetic sample only) |
| C06 | Packet Tag Scanner | strings, character classification, scanning and counting | I/O + empty/short/long valid strings | Mermaid state/decision |
| C07 | Route Segment Calculator | function decomposition, parameters, return value, floating-point policy | function/unit tests + I/O | call/decomposition diagram |
| C08 | Workshop Order Validator | string handling, validation functions, early return | I/O + edge cases + structure check | Mermaid decision tree |
| C09 | Sensor Code Digit Sum | recursion, base case, integer decomposition | unit tests + edge cases | Python Tutor recursion trace |
| C10 | Calibration Slot Swap | pointers, address-of/dereference, mutation through parameters | function/unit tests + aliasing cases | Python Tutor pointer trace |
| C11 | Field Probe Registry | struct, array of structs, search/update | I/O + struct fields + bounds | Mermaid record/update flow |
| C12 | Sample Buffer Analyzer | malloc/free, dynamic arrays, ownership and error paths | tests + AddressSanitizer/Valgrind where available | Python Tutor heap trace (only if supported) |

## 3. Exercise specifications and test intentions

### C01 — Bench Power Summary
**Learning outcome:** read a small fixed set of integer sensor measurements, calculate a total and report the lowest/highest values.

**Prompt outline:** a lab bench records four non-negative power readings. Read the four values and print the total, minimum and maximum in the teacher-defined output format.

**Test dimensions:**
- all equal;
- one zero;
- minimum/maximum appear at first, middle and last positions;
- maximum permitted values without overflow under the defined constraints;
- malformed input only if the course explicitly teaches input validation.

**Hint path:** identify the input count → track total/min/max → initialize min/max from first value rather than arbitrary constants.

### C02 — Temperature Band Monitor
**Learning outcome:** write ordered conditional logic and reason about boundary inclusion.

**Prompt outline:** classify one temperature reading into one of several named operating bands, with a separate out-of-range category. The teacher must define exact inclusive/exclusive boundaries.

**Test dimensions:**
- one value inside each band;
- exactly every boundary value;
- immediately below and above each boundary;
- values outside the supported range;
- negative values if allowed by the specification.

**Hint path:** draw number-line intervals → state boundary ownership → order conditions so categories do not overlap.

### C03 — Battery Session Accumulator
**Learning outcome:** use a sentinel-controlled loop and avoid counting the sentinel as data.

**Prompt outline:** read a sequence of integer charge increments terminated by a designated sentinel. Print count, sum and average. Define an explicit output for a sequence containing no readings.

**Test dimensions:**
- no data before sentinel;
- one reading;
- multiple positive/zero/negative readings if permitted;
- sentinel after a long sequence;
- no accidental inclusion of sentinel in count/sum;
- average formatting and integer-vs-floating division.

**Hint path:** identify termination condition → update count/sum only for real readings → handle count zero → cast before division if required.

### C04 — Signal Quality Histogram
**Learning outcome:** use a counted loop and mutually exclusive conditional buckets.

**Prompt outline:** read N signal-quality integers and report counts in a set of ranges. Exact ranges must be explicit and non-overlapping.

**Test dimensions:**
- N at minimum and maximum;
- every bin boundary;
- all readings in one bin;
- one reading per bin;
- values outside allowed range according to the statement;
- ensure each reading contributes to exactly one count.

**Hint path:** define each interval → trace one boundary value → choose an if/else chain or carefully designed bucket rule.

### C05 — Greenhouse Humidity Report
**Learning outcome:** traverse an array and compute aggregate statistics safely.

**Prompt outline:** read N humidity percentages, store them and print minimum, maximum and mean to a specified precision.

**Test dimensions:**
- N=1;
- all readings equal;
- minimum/maximum at either end;
- repeated values;
- values at 0 and 100 if included;
- maximum N;
- mean that requires rounding;
- memory/bounds instrumentation where supported.

**Hint path:** identify index range 0..N-1 → initialize aggregates from first element → update inside loop → compute mean after traversal.

### C06 — Packet Tag Scanner
**Learning outcome:** traverse a null-terminated string and classify/count characters under an explicit ASCII/input contract.

**Prompt outline:** read one tag string (define whether spaces are allowed). Count uppercase letters, lowercase letters, digits and separators. Print each count.

**Test dimensions:**
- shortest allowed string;
- all uppercase / lowercase / digits;
- mixed characters;
- no separators / all separators;
- maximum-length input;
- termination at null character;
- if spaces are not supported, reject or define behavior explicitly.

**Hint path:** distinguish input line handling from token input → iterate until null terminator → classify each character into exactly one bucket.

### C07 — Route Segment Calculator
**Learning outcome:** decompose a calculation into functions with clear contracts and return values.

**Prompt outline:** read a small number of route segments, calculate total distance and a derived average/speed using separate functions. Specify parameter types and output precision.

**Test dimensions:**
- one segment;
- zero total duration if permitted, with defined handling;
- positive/zero distances;
- function receives parameters correctly;
- return value is used;
- floating-point precision and rounding;
- direct unit tests of each required function.

**Hint path:** write each function contract in words → identify inputs/output → implement one function at a time → test with a simple known example.

### C08 — Workshop Order Validator
**Learning outcome:** validate a text identifier using multiple conditions and small helper functions.

**Prompt outline:** validate an order code against teacher-defined length and allowed-character rules. Report valid/invalid and the first applicable reason category.

**Test dimensions:**
- minimum and maximum length;
- one character too short/long;
- invalid leading/trailing character;
- each allowed character class;
- mixed valid string;
- multiple violations to test documented error precedence;
- buffer boundary tests.

**Hint path:** turn prose into separate predicates → check length before indexing → return a clear reason from the validation function.

### C09 — Sensor Code Digit Sum
**Learning outcome:** write a recursive function with a correct base case and strictly decreasing argument.

**Prompt outline:** recursively sum the decimal digits of a non-negative integer. State whether the input is bounded to fit a signed int and how zero is handled.

**Test dimensions:**
- input zero;
- single digit;
- repeated digits;
- trailing zeros;
- maximum specified value;
- recursion base case and termination;
- compare recursive function result with expected unit tests.

**Hint path:** identify last digit and remaining prefix → define base case for one digit/zero → prove the recursive argument gets smaller.

### C10 — Calibration Slot Swap
**Learning outcome:** pass addresses to a function and mutate caller-owned integer values through pointers.

**Prompt outline:** read two calibration slot values and swap them using a function that accepts pointers. The caller then prints the updated values.

**Test dimensions:**
- distinct values;
- equal values;
- zero and negative values if permitted;
- function changes caller variables;
- null pointer behavior only if explicitly included in the taught contract;
- pointer aliases if the function specification addresses them.

**Hint path:** distinguish value from address → trace *p and *q → explain why local copies would not update caller variables.

### C11 — Field Probe Registry
**Learning outcome:** define a struct, store an array of records and search/update one record safely.

**Prompt outline:** read N probe records with unique integer IDs and current values. Find a requested ID and print/update its record according to the assignment contract.

**Test dimensions:**
- first/last/middle record;
- ID missing;
- duplicate-ID policy;
- minimum and maximum N;
- field values at limits;
- no out-of-bounds access;
- ensure the correct record—not only a copied local value—is updated.

**Hint path:** design the struct → separate lookup from update → reason about index validity before accessing the record.

### C12 — Sample Buffer Analyzer
**Learning outcome:** allocate a dynamic array, validate allocation, compute a summary and release memory along all required paths.

**Prompt outline:** read N values into a dynamically allocated buffer, calculate the minimum/maximum/average, print the result and free the allocation. State the maximum N and whether N=0 is valid.

**Test dimensions:**
- N=0 according to specification;
- N=1;
- normal N;
- maximum N;
- allocation failure path (unit test or fault injection if platform permits);
- no use-after-free;
- no out-of-bounds;
- no memory leak;
- output formatting.

**Hint path:** calculate allocation size → check result of malloc → use only indices 0..N-1 → free exactly once after last use.

## 4. Common grading contract for both platforms

Use the same content specification and test intent in each system.

### Deterministic correctness
- Compilation is a separate check and must not silently count as full correctness.
- Public sample tests demonstrate the contract; private tests check edge conditions.
- Unit/function tests are used for C07, C09 and C10 where appropriate.
- Output whitespace/precision policy is explicit.
- Hidden tests reveal category-level feedback without exposing secret inputs or expected outputs.
- The test suite must pass a trusted teacher reference implementation before assignment release.
- Version all problems, compiler profiles, tests and expected outputs.

### Compiler profile
- First target: C17 with a pinned GCC version and flags for the initial pilot; compare Clang only if a target platform supports it consistently.
- Record compiler version, standard, flags and sanitizer mode.
- Define warnings-as-errors only if the teacher has taught and announced the relevant warnings.
- Do not mix compiler versions between platforms without documenting the difference.

### Style rubric
Use a small teacher-authored rubric:
1. Readability and naming appropriate to beginner C.
2. Clear control flow and loop/branch boundaries.
3. Appropriate function decomposition where taught.
4. Safe array/pointer/memory handling where taught.
5. Input validation and robustness where required.
6. Comments explain intent/invariants, not syntax restatement.

AI style review remains formative only. Do not create an AI-derived grade for this pilot. Compare feedback quality and teacher usefulness manually.

### Hint policy
Use the shared H0–H5 ladder:
- H0 statement clarification;
- H1 concept reminder;
- H2 diagnostic localization;
- H3 decomposition/pseudocode;
- H4 partial worked example;
- H5 full worked solution only in practice mode when enabled.

Record hint exposure only if the platform supports it and the institution approves the data flow. It must not deduct academic marks automatically.

## 5. Visualization selection within this corpus

- Mermaid: C01–C04, C07–C08 and C11 can show conceptual flow/decomposition. Keep full algorithm diagrams behind the appropriate hint level.
- Python Tutor: C05 (array traversal), C09 (recursion) and C10 (pointer mutation) are the best candidates for short, synthetic, single-file trace demonstrations. C12 is only an exploratory heap demo if the tool handles the exact example correctly.
- No student graded source is automatically transmitted to an external trace service.
- No debugger session is necessary for MVP; use ordinary run/test feedback first.

## 6. Platform comparison checklist

For every exercise, record pass/fail/notes in CodeGrade and PrairieLearn:

| Check | CodeGrade | PrairieLearn |
|---|---|---|
| C17/GCC toolchain can be pinned | Verify | Verify |
| Compile errors are student-readable | Verify | Verify |
| stdin and exact output test | Verify | Verify |
| Multiple test cases and hidden feedback | Verify | Verify |
| Single-file source editing | Verify | Verify |
| Multi-file exercise C11/C12 if trial permits | Verify | Verify |
| Line-level feedback and rubric | Verify | Verify |
| Function/unit test feasibility | Verify | Verify |
| Sanitizer/Valgrind integration and output | Verify | Verify |
| Assignment copy/version behavior | Verify | Verify |
| Teacher/TA role separation | Verify | Verify |
| Source/grade export and deletion | Verify | Verify |
| Student mobile and keyboard accessibility | Verify | Verify |
| Vietnamese statement/feedback rendering | Verify | Verify |
| Per-student activity/hint data transparency | Verify | Verify |

Do not equate “feature listed in a document” with “feature passed in the live pilot.” Keep the actual result and evidence link for each cell.

## 7. Suggested pilot schedule

- Session 0: teacher creates course and one practice assignment; platform setup time measured.
- Session 1: C01–C04 for I/O, branch and loop workflow; students use synthetic identities.
- Session 2: C05–C08 for arrays, strings and functions; test feedback and TA workflow.
- Session 3: C09–C12 for recursion, pointers, structs and memory; limit to supported constructs.
- Teacher review: inspect gradebook, inline feedback, regrade, export, term-copy and role boundaries.
- Follow-up: one delayed retrieval task using changed inputs/constraints; assess learning transfer separately from platform usability.

No real class should be enrolled until the institution approves the platform, data processing and student/guardian notices.

## 8. Acceptance criteria

A platform pilot passes the core workflow only if:
- a teacher can create and publish a basic C exercise without bespoke code;
- students can edit, compile/run or submit, and understand failure feedback;
- all test outcomes are deterministic for the pinned toolchain;
- hidden tests remain hidden;
- teacher/TA access is correctly scoped;
- source, result and grade history can be exported;
- no source/identity leaks across users or courses;
- platform terms/privacy satisfy the institution's review;
- students can use the editor with the target devices/accessibility needs;
- instructors judge feedback actionable and grading overhead acceptable.

A pilot may pass core workflow while failing optional features such as AI tutor, Mermaid integration, trace visualization or mastery analytics. Those gaps should be documented separately; they do not automatically justify building a new platform.

## 9. Content and release gate

These are independent-original teaching briefs, not final approved course content. Before public use:
- a qualified C instructor writes complete statements, constraints and examples;
- a second reviewer checks ambiguity and language;
- the teacher produces a trusted reference solution;
- hidden tests are reviewed and mutation-checked;
- difficulty and prerequisites are assigned;
- test/compiler behavior is verified on both candidate platforms;
- source provenance and independent authorship record are retained;
- all student-facing strings are reviewed in Vietnamese and/or English as required.

The teacher-shared 1,000-exercise corpus may be used as the primary content source per user confirmation. Preserve original wording and attribution when reproducing source items; track translation, adaptation, solutions and third-party contributions as distinct derived assets.

---
This is a pilot curriculum and evaluation plan only. It contains no runnable solution code, no live student data and no imported source exercises yet; the teacher-shared corpus is the intended primary content source after canonical file inspection and content QA.

---

## Scope supersession — 2026-12-04

This is a legacy classroom comparison artifact. The product is now a public self-learning platform with one administrator and individual learners; there are no classes, teachers, TAs, assignments or gradebook in the initial scope. The 12 briefs may still be reused as optional content QA/transfer fixtures, but the classroom pilot workflow is retired. See `2026-12-04-public-self-learning-scope-decision.md`.
