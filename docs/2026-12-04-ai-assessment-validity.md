# Assessment Validity & AI Code-Quality Grading

- Research date: 2026-12-04 ICT
- Status: RESEARCH / VALIDATION DESIGN; no grading pipeline implemented
- Scope: formative assessment and feedback for public self-paced C practice; classroom gradebook assumptions are historical and out of current scope
- Target feature: explainable AI-assisted clean-code/style review, separate from deterministic correctness and performance scoring
- Evidence note: research results are context-specific; no published metric should be treated as a guaranteed result for this product or learners aged 12–20 in this self-learning product.

The current product has no teacher/classroom/gradebook workflow. The assessment research below is retained for deterministic correctness, formative feedback and private mastery only; competitive ranking is governed separately.

## 1. Executive decision

**Do not make a standalone LLM the final authority for student grades.** Use a hybrid evidence pipeline:

1. **Execution/test engine** — decides functional correctness and resource-limit outcomes deterministically.
2. **Compiler/static analysis** — reports reproducible warnings and rule findings, preserving tool/version/severity.
3. **AI rubric reviewer** — interprets code quality, readability, decomposition and reasoning against explicit course-specific criteria; every score must cite evidence and acknowledge uncertainty.
4. **Teacher/grader** — reviews disputed, low-confidence and grade-bearing decisions and can override with a recorded reason.

A single LLM score for “clean code” is especially risky because model vendors and model sizes can grade systematically more leniently or strictly. A six-month-old 2026 comparison of 18 LLMs using 6,000+ programming submissions found clear differences in grading style and only moderate reliability against teacher grades even for the best-performing model.

There is promising C-specific evidence for hybrid grading: a September 2026 study on 1,287 ANSI C submissions from 429 university students reported higher correlation with consolidated instructor grades for a structured-rubric + RAG pipeline than a baseline LLM (r=0.9059 vs r=0.7207; MAE about 0.51). However, correlation is not absolute agreement, the study is limited to one introductory university C course, raw repeated-run outputs were not retained for independent dispersion verification, and a formal fairness analysis was not performed. Treat this as a useful architecture example, not proof that the product's AI scores will be valid.

**Recommendation:** AI code-quality scoring remains formative/advisory until a local calibration study validates reliability, fairness, explainability and stability. Only after validation should any AI criterion influence a summative mark, and teacher override must remain available.

## 2. What current research says

### 2.1 LLM grading varies by model

Jukiewicz (June 2026) compared 18 models from four vendors on more than 6,000 student solutions from four years of an introductory programming course. The models showed systematic differences, ranging from lenient to strict, with some clustering by vendor. The full-size models outperformed their mini/nano variants, but the best model still achieved only moderate reliability relative to human teachers.

Implications:
- Changing model/vendor can change grades even with similar prompts.
- Never treat model-to-model agreement as a substitute for human validity.
- Re-run calibration when model, system prompt, rubric, retrieval corpus, compiler or assignment changes.
- Do not compare raw AI style scores across different cohorts or academic years unless the full scoring pipeline is pinned and calibrated.

### 2.2 Structured rubric and context grounding help, but do not remove validity limits

A 2026 systematic review of 39 primary studies found increasing use of LLMs and deep learning in coding-assessment tools, but identified limited empirical comparisons against human graders and limited long-term learning-impact evidence. It recommends empirical validation and hybrid grading approaches.

A September 2026 hybrid framework was evaluated on 1,287 C submissions from 429 university students. It combined explicit criterion decomposition, pedagogically guided prompts and course-material retrieval. Reported correlation with consolidated instructor grades increased from r=0.7207 for the baseline LLM to r=0.9059 for the hybrid approach; MAE was approximately 0.51.

Important qualifications in the paper itself:
- the evidence is scoped to one introductory ANSI C course and does not establish generalization to other languages, levels or institutions;
- human reference scores were consolidated from at least two instructors, but individual instructor scores were not retained for a formal system-human versus human-human agreement comparison;
- raw repeated-run outputs were not retained, so the recorded output-variability improvements could not be independently reconstructed with confidence intervals;
- the study did not perform a formal demographic fairness analysis;
- the authors position the system as an instructor-supervised assessment aid, not an autonomous teacher replacement.

A separate 2026 rubric-generation study on three formative programming assignments found structured rubrics more consistent than free-form rubrics, but automated score equivalence depended on the evaluator model. This supports fixed criteria and model-specific calibration, not automatic acceptance of model-created rubrics.

### 2.3 What an automated grader can decide reliably

The 2026 systematic review distinguishes traditional test-based systems, which are good for deterministic functional outcomes, from AI/LLM systems that attempt to assess semantic properties and produce qualitative feedback. Research remains limited on whether AI grading improves long-term learning outcomes.

Design boundary:
- Test execution can decide whether an output matches an expected result for a defined test.
- A sanitizer/static-analysis tool can report a particular detectable memory or style issue under a pinned tool/rule version.
- An LLM may explain a design trade-off or identify a confusing decomposition, but it can misread requirements, overlook valid alternatives or invent a code smell.
- A runtime benchmark can measure a run under a controlled environment; an LLM's complexity guess is not a substitute for this benchmark.

## 3. Separate the assessment channels

| Channel | Examples | Authority | Can affect academic grade? |
|---|---|---|---|
| Functional correctness | Compile success, public/hidden tests, required output, exit status | Deterministic judge | Yes, according to published assignment rules |
| Resource/memory safety | Timeout, memory cap, AddressSanitizer, supported static checks | Deterministic tooling | Yes only when the assignment/rubric defines it |
| Code-style conformance | Formatting, compiler warnings, selected lints | Pinned tools + explicit rules | Only for criteria announced to students |
| Semantic clean-code review | Naming clarity, decomposition, readability, unnecessary complexity, comments | AI with criterion-level evidence; teacher review | Advisory first; summative only after validation |
| Algorithm/performance | Complexity reasoning and measured runtime on fixed workloads | Static reasoning + controlled benchmark + teacher | Separate criterion; never infer from one noisy timing |
| Academic integrity | Similarity, provenance and contextual anomalies | Evidence gathering + human decision | Never auto-deduct or auto-fail solely from a model signal |

Do not collapse these channels into one opaque total. A student should be able to see which tests failed, which tool warning was raised, which AI rubric criterion was assessed and what the teacher decided.

## 4. Proposed C clean-code rubric

The rubric should assess course learning outcomes, not reward a single preferred coding style. For each criterion, define observable evidence, positive examples, counterexamples, severity and whether it applies to the exercise.

### 4.1 Suggested dimensions

| Dimension | Observable evidence | Suitable evaluator |
|---|---|---|
| Readability and naming | Names convey roles; expressions and control flow are understandable | AI suggestions + teacher |
| Function decomposition | Functions have coherent purpose; parameters/return values and side effects are understandable | AI + teacher |
| Control-flow clarity | Avoids accidental complexity, duplicated branches or opaque nested logic | Static metrics + AI explanation |
| Data and state management | Variable scope/lifetime is appropriate; invariants are clear; pointer ownership is understandable | Compiler/static tools + AI + teacher |
| Memory/resource safety | Allocation/free pairing, bounds and lifetime issues | Tests, sanitizers, static analysis; AI may explain |
| Robustness | Handles required input constraints and error cases explicitly | Tests/static checks + rubric |
| Comments and explanation | Comments explain non-obvious intent/invariants rather than restating syntax | AI + teacher |
| Algorithmic appropriateness | Algorithm meets stated complexity/constraints and is suitable for course scope | Tests, theoretical rubric and teacher; benchmark separately |

Do not automatically apply advanced criteria to a beginner task. Mark criteria as applicable/not applicable in the assignment version.

### 4.2 Example criterion anchors

For a four-level rubric, define anchors before the grader runs:

- **0 — Missing/unsafe:** criterion is absent or there is clear evidence of a significant violation.
- **1 — Needs improvement:** partially meets criterion but has a concrete, material issue.
- **2 — Meets expectation:** readable and appropriate for the taught level; no material issue found.
- **3 — Strong:** clear, maintainable and well-structured beyond basic expectations without unnecessary abstraction.

An AI must not award a 0 because it did not understand the code, or a 3 merely because the solution resembles its preferred template. If evidence is insufficient, return “not assessable / send to human” rather than forcing a score.

### 4.3 Do not over-reward stylistic preference

The rubric must explicitly allow:
- multiple equivalent correct algorithms;
- different valid function boundaries;
- valid variable naming conventions that meet the course standard;
- comments in the student's supported language;
- reasonable beginner-level solutions that do not use advanced abstractions;
- code formatting that passes the declared formatter/rule policy, even if the LLM prefers another style.

Do not penalize:
- not using a reference solution's exact variable names or control flow;
- not using advanced C idioms not yet taught;
- a different but valid algorithm;
- short code solely because the AI considers it “too short”;
- longer code when the added structure improves clarity;
- English fluency where English prose is not a learning outcome.

## 5. AI reviewer output contract

AI should return a structured criterion-level proposal, not a free-form essay or unexplained scalar score.

Required fields per criterion:
- rubric ID and version;
- criterion ID, applicable/not applicable;
- proposed level/score and confidence category;
- exact source line/range or a precise code construct;
- evidence observed;
- why this evidence meets or misses the criterion anchor;
- counter-evidence or alternate valid interpretation;
- impact/severity (only where criterion defines it);
- actionable suggestion;
- whether human review is required.

System-level provenance:
- assignment/problem version and source snapshot hash;
- rubric version and model/provider/version;
- system prompt/template version;
- retrieved course materials and retrieval-corpus version;
- compiler/static-analysis tool versions and their outputs;
- run timestamp, decoding parameters and structured output schema version;
- retries/errors and final human override decision.

No silent score mutation. Regrading after a rubric/model change creates a new result with its own provenance; it must not rewrite old grades.

## 6. Evidence-grounded grading pipeline

1. Freeze submission source snapshot.
2. Run compile/tests and store deterministic result.
3. Run only the static checks that are enabled for that assignment.
4. Select rubric criteria and applicable anchors for this problem/course level.
5. Send the AI only necessary context: source, problem requirements, applicable rubric, course style guide and relevant deterministic diagnostics.
6. Ask for criterion-level evidence and counter-evidence in a constrained schema.
7. Validate that cited lines exist and that evidence maps to a rubric criterion.
8. Reject unsupported claims, missing evidence, invalid score ranges or malformed output.
9. Route low-confidence, conflicting, unusual or grade-impacting cases to a human.
10. Show the learner a transparent review with a right to respond; teacher may accept, amend or override.
11. Record final grade publication as a separate event.

### Retrieval and reference-solution control

A context-grounded AI can use:
- course conventions and taught concepts;
- rubric definitions and anchor examples;
- exercise requirements and allowed C standard/compiler profile;
- known test outcomes and static-analysis evidence.

Do not use one golden source solution as the sole quality template. If reference code is included, provide multiple accepted approaches or explain that it is one example only. Otherwise the AI may penalize a valid solution for not matching the reference implementation.

Do not pass hidden tests or private answer keys to the student-facing tutor. The grading backend may use restricted test metadata internally, but the AI feedback surface must not disclose hidden content.

## 7. Calibration and validation protocol

### 7.1 Build a representative benchmark

Before any grade-bearing AI use, prepare 50–100 anonymized submissions across 10–20 representative C exercises. This is a pilot-sized set, not sufficient for broad claims of fairness or generalization.

Stratify the sample:
- fully correct, partially correct and incorrect solutions;
- compiler failures and runtime failures;
- simple and complex solutions;
- multiple valid algorithms and code structures;
- high-quality, adequate and poor readability examples;
- pointer/memory-safety cases;
- boundary-condition and input-validation cases;
- submissions with and without comments;
- submissions in which different language conventions or naming styles are valid.

Include near-identical semantic variants with only whitespace, identifier names, function order or comments changed. These are invariance tests: scores should not move materially unless the rubric says the difference matters.

### 7.2 Human reference grades

- At least two instructors independently grade each benchmark submission using the same rubric.
- They should not see AI scores before creating independent reference labels.
- Resolve large disagreements via a third/adjudicating instructor and retain both original grades.
- Record criterion-level reasoning and examples, not only totals.
- Report human-human agreement as a baseline. Do not expect a model to be more trustworthy than an ambiguous rubric.

### 7.3 Metrics

Use multiple metrics because no single statistic captures grading validity:

| Metric | Purpose |
|---|---|
| Exact agreement | Share of criterion/grade decisions matching exactly |
| Within-one-level agreement | Practical tolerance for adjacent rubric levels |
| Quadratic weighted Cohen's kappa | Ordinal rubric agreement between two raters |
| Intraclass correlation (absolute agreement, specified model) | Agreement for continuous/aggregate scores |
| Mean absolute error (MAE) | Average score distance from adjudicated reference |
| False-positive rate | Unsupported criticism or incorrect penalty claims |
| False-negative rate | Missing material problem the rubric expects to detect |
| Per-criterion agreement | Reveals where the model is weak rather than hiding it in total score |
| Calibration / abstention rate | Whether confidence categories correspond to actual correctness |
| Repeat-run variance | Stability under identical input and pinned config |
| Teacher override rate | How often final teacher decision differs and why |
| Time/cost per submission | Operational feasibility, including human verification time |

Correlation alone is insufficient: two evaluators can correlate highly while one is consistently more lenient. Report agreement, bias and score distribution differences, not only Pearson r.

### 7.4 Robustness and fairness tests

Run controlled variants:
- whitespace/formatting changed but semantics same;
- identifiers renamed without changing meaning;
- comments translated or removed where comments are not assessed;
- valid alternative algorithm or function decomposition;
- statement order and prompt phrasing variants;
- same submission repeated across several runs;
- short/long code with similar criterion quality;
- familiar versus unfamiliar but valid coding idioms.

Inspect whether the model rewards polished English, overlong comments, its own preferred algorithm, or advanced constructs outside the taught syllabus. Do not infer demographic bias from proxy tests alone; any demographic fairness study requires institution-approved lawful data, privacy safeguards and adequate sample size.

### 7.5 Deployment gates

**Gate A — formative feedback only**
- rubric published and understandable;
- no direct grade effect;
- every critique has evidence;
- students can report incorrect feedback;
- model/provider and rubric versions logged.

**Gate B — teacher-assist grading**
- representative local calibration set completed;
- human-human baseline measured;
- criterion-level agreement and error rates reviewed;
- low-confidence/disputed cases routed to instructors;
- teacher override and rationale recorded;
- no unresolved material systematic bias.

**Gate C — limited summative weight**
- multiple classroom cohorts evaluated;
- model/rubric versions pinned and revalidated after changes;
- human agreement and fairness criteria meet institution-defined thresholds;
- students receive notice and appeal pathway;
- institution explicitly approves weight and responsibility.
No universal numeric threshold is prescribed here; the institution and teaching team must set acceptance targets before seeing results.

## 8. AI-as-argument / contestable grading UX

The AI should behave as a reviewer that presents an argument, not a judge whose score is unchallengeable.

For each finding, show:
- **Claim:** which criterion is not met or is strong.
- **Evidence:** line/range and observable code pattern.
- **Reasoning:** why the criterion anchor applies.
- **Counterpoint:** what could make the code acceptable or why this finding may be uncertain.
- **Suggestion:** a focused revision or learning question.
- **Challenge:** student can disagree, explain intent or request human review.
- **Resolution:** teacher accepts, changes or rejects the finding with a recorded reason.

Example:
- Claim: “This function combines input parsing and calculation, which makes it harder to test independently.”
- Evidence: identify the two blocks/lines.
- Counterpoint: “For this short beginner exercise, the combined function may still satisfy the stated course requirement.”
- Suggestion: “Consider separating calculation if the assignment expects functional decomposition.”
- Decision: teacher determines whether decomposition is actually a learning objective for this exercise.

This is preferable to generic remarks such as “bad style” or “not clean code”.

## 9. Performance and algorithm efficiency grading

Keep performance scoring separate from the clean-code score.

- Correctness is tested first; an incorrect solution should not win an optimization score solely because it runs quickly.
- Theoretical complexity can be assessed against problem constraints using a rubric and teacher-reviewed reasoning.
- Empirical runtime requires pinned compiler, flags, architecture, worker image, fixed workload and independent repeated runs.
- Separate compile time from runtime; report median and spread/percentiles rather than a single timing.
- Use workload growth across different input sizes to investigate complexity; do not infer Big-O from one sample.
- Avoid scoring tiny time differences that fall within system noise.
- The AI can critique a complexity explanation, but it does not generate authoritative benchmark measurements.

## 10. Recommended data separation

Separate at least these results:
- TestScore: deterministic functional/hidden test outcome.
- SafetyResult: sanitizer or permitted static-check evidence.
- StyleReview: criterion-level AI proposal plus human decision.
- PerformanceResult: controlled benchmark data and theoretical complexity rubric.
- LearningProfile: derived mastery and transfer evidence.
- IntegrityCase: separate evidence packet and human decision.

A student must be able to understand which channel contributes to the grade and which is only formative. An AI style score must not be treated as a misconduct score.

## 11. Product decision

1. Launch AI clean-code review as formative-only first.
2. Use a fixed, versioned, teacher-authored rubric with per-criterion anchors.
3. Run deterministic tests and static checks before AI review.
4. Require evidence line references, counter-evidence, confidence and an abstain/human-review path.
5. Never use one reference solution as the only style/structure template.
6. Validate against independent double-human grades on representative C submissions.
7. Test consistency, bias, invariance, repeated-run stability and human override.
8. Keep correctness, style, performance, learning mastery and integrity as separate records.
9. Only allow grade-bearing AI after multi-cohort validation and institution approval.

## 12. Sources reviewed

- Jukiewicz (June 2026), [A systematic comparison of Large Language Models for automated assignment assessment in programming education](https://www.sciencedirect.com/science/article/pii/S2666557326000364) — 18 LLMs, 6,000+ submissions, moderate teacher agreement.
- Mušac, Nakić & Kržić (4 June 2026), [Automatic Assessment Tools for Grading Coding Assignments: A Systematic Literature Review](https://www.mdpi.com/2076-3417/16/11/5658) — 39 primary studies; reliability, hybrid assessment and pedagogical evidence gaps.
- Vigara Gallego et al. (18 September 2026), [From Black-Box Grading to Pedagogically Aligned AI Assessment](https://www.mdpi.com/2076-3417/16/18/9268) — hybrid rubric + RAG for 1,287 ANSI C submissions; context-specific evidence and limitations.
- Oeda & Hoshi (2026), [A Data-Centric Framework for Automated Partial-Credit Grading](https://www.sciencedirect.com/science/article/pii/S1877050926036136) — small C-program study comparing rubric/anchor-data strategy with direct LLM grading.
- [HARMOGEN-R: Hybrid reasoning framework for AI assessment rubric generation](https://www.sciencedirect.com/science/article/pii/S2666920X26001256) — structured versus free-form rubrics, human and LLM evaluators across programming assignments.
- Zhang et al. (2024), [Evaluating large language models for criterion-based grading: from agreement to consistency](https://www.nature.com/articles/s41539-024-00291-1) — rubric-conditioned grading and agreement/consistency.
- Jukiewicz & Wyrwa (8 January 2026), [Can ChatGPT Replace the Teacher in Assessment?](https://www.mdpi.com/2076-3417/16/2/680) — systematic review of 42 empirical studies; supports hybrid assessment and human oversight.
- Al Amin et al. (ICSE AI-SQE 2026), [Multilingual Code Evaluation with LLM-as-a-Judge](https://conf.researchr.org/details/icse-2026/ai-sqe-2026-papers/1/Multilingual-Code-Evaluation-with-LLM-as-a-Judge) — rubric-guided AI-assisted review and inter-rater reliability in software quality evaluation.

---
This report records a research and validation plan only. No AI grading pipeline, student data processing, model integration or scoring policy was implemented.

---

## Current product scope — 2026-12-04

Current product is self-paced C practice for beginners aged 12–20. AI feedback is learner-facing formative coaching, not teacher grading or academic marks. Deterministic correctness remains authoritative; explainable AI code-quality feedback is optional and must be age-appropriate, privacy-bounded and opt-in where required.
