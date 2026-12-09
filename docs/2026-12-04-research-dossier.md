# Code Practice Platform — Research Dossier

- Research date: 2026-12-04 ICT
- Status: RESEARCH ONLY; no implementation authorized
- Scope: Historical classroom research; current product scope is documented separately as public self-learning
- Initial language: C
- Candidate content: user-reported 1,000-exercise collection; current supplied PDF version exposes 929 numbered items, with attribution/completeness still under review
- Diagram library: Memmaid (user-specified; exact package/repository identity unresolved)
- Source of truth: KitControl filesystem
- Principle: Research & Copy First

## Current-scope authority

The first draft was classroom-oriented. The current user-confirmed public self-learning requirements, one-admin model, guest/ranking policy, one-core deployment constraint, PDF extraction state and Memmaid identity correction supersede the original classroom roles and vendor selection. This dossier is retained as historical technical research; use the newer requirements and decision records for current product decisions.

## 1. Historical executive findings

This is a classroom programming learning and assessment platform, not just an online compiler. The product lifecycle includes course setup, term/section management, problem bank, assignments, student practice, sandboxed judging, teacher review, feedback, grade publication, and longitudinal skill development.

Strongest classroom platform references found in the historical research (not current adoption candidates):
1. CodeGrade — fastest current first-pilot candidate for a single course up to 50 students on its published Free plan; offers browser editor, C autograding, rubric/inline feedback and GitHub integration. Paid plans add further AI/LMS/terminal capability.
2. PrairieLearn — strong hosted/open-source architecture alternative for reusable Git-managed questions, course/course-instance/assessment separation, access control, autograding and manual grading. Hosted pricing is published; self-hosting requires operational ownership.
3. Judge0 — separate execution candidate with API, sandboxed execution, resource limits, detailed results and webhooks; GPL-3.0 is a significant license constraint.
4. Piston — alternative execution API with MIT license and Isolate-based sandboxing; benchmark operations/security/concurrency before selection.
5. 1EdTech LTI 1.3 / LTI Advantage — integration boundary for LMS launch, roster/roles, deep linking and grade passback.

**Historical classroom recommendation — superseded:** the earlier CodeGrade/PrairieLearn pilot proposal assumed a teacher-managed class and LMS. It is not the current architecture recommendation. The current public self-learning product is a narrow C-first modular monolith proposal, informed by Exercism/Codewars/freeCodeCamp patterns, with a separate isolated-execution provider. See `2026-12-04-public-self-learning-mvp-requirements.md`, `2026-12-04-self-learning-platform-benchmark.md` and `2026-12-04-api-and-state-contracts.md`.

## 2. Product boundary and roles

### Roles
- Organization administrator: identity policy, global settings, retention, integrations.
- Teacher/instructor: courses, terms, sections, staff, assignments, rubrics, deadlines, grading, feedback, accommodations, reports.
- Teaching assistant/grader: scoped access to submissions and grading tasks.
- Student: assigned work, practice bank, editor, submissions, feedback, learning profile.
- Auditor/reviewer: restricted read-only access to grading provenance and integrity review when authorized.

### Classroom domain model
Keep these distinct:
- Organization
- Course (stable course identity and content bank)
- Course instance/term (specific offering, dates, enrollment, staff)
- Section/cohort
- Enrollment and role membership
- Problem and immutable problem version
- Assignment and immutable assignment version
- Assignment problem instance (problem, points, visibility, test policy)
- Test suite version (public, hidden, edge, randomized)
- Submission (immutable source snapshot and metadata)
- Execution run (compiler/runtime evidence)
- Assessment result (criterion-level results)
- Feedback thread
- Grade publication event
- Learning event and skill evidence

**Critical rule:** each submission is judged against the exact assignment, problem, test suite, compiler, and rubric versions active at submission time. Regrading creates a new result; it never rewrites historical evidence.

## 3. Product research and copy-first findings

### 3.1 PrairieLearn — primary architecture study
Docs: https://docs.prairielearn.com/

Observed:
- Courses hold reusable course-wide settings, questions, staff and sharing.
- Course instances represent a term and carry publishing, enrollment, timezone, LMS and staff settings.
- Assessments represent homework/exams with points, access controls and manual grading.
- Questions are reusable building blocks with randomization, grading, resources and student interaction.
- Sandboxed code autograding includes C/C++, Java and Python.
- Manual and automatic grading can be combined; docs explicitly cite coding style and "show your work" as manual/partial grading examples.
- Course content is Git-backed; instructors can edit locally, use code review and CI, then sync approved content.
- LTI support is configured at course-instance level.
- The C/C++ autograder includes GCC/G++, selectable Clang, I/O checks, Check-framework tests, multi-file compilation, symbol restrictions and AddressSanitizer support.
- A VS Code C/C++ workspace image is available separately from the lightweight file editor; workspace files must be explicitly collected for grading, and networking is disabled by default.
- AI grading is rubric-driven manual grading with instructor review/override; it is not a student conversational tutor. Static `pl-hidden-hints` can reveal hints after a number of valid submissions on the current variant.
- Self-host production requires operational ownership; the current docs cite Redis for horizontal scaling and separate grader/workspace host fleets for those execution modes. Backup/HA guidance is not included in the deployment guide.
- The documented self-host authentication method is Google OAuth 2; SAML/Azure auth are enterprise features, and LTI 1.3 is an LMS integration, not standalone authentication.
- The instructor API is limited to course-instance, gradebook, assessment, instance, submission, event-log and sync operations; do not assume it is a generic learning-event API.
- License review is mandatory: Community Edition is AGPL-3.0 while Enterprise Edition code has separate terms.
- Detailed evaluation: `2026-12-04-prairielearn-fit-gap.md`.

Copy/adapt:
- Course vs course-instance separation.
- Assessment access windows and publish state.
- Reusable question bank.
- Mixed auto/manual grading.
- Git-backed content authoring and review.
- Instructor permissions and course staff workflow.

License caution:
- Repository license includes AGPL-licensed client-side JavaScript and separate Enterprise Edition terms. Full dependency and license review is required before adopting, modifying or distributing.

References:
- Instructor guide: https://docs.prairielearn.com/instructor-guide/
- Getting started: https://docs.prairielearn.com/getting-started/
- Manual grading: https://docs.prairielearn.com/manualGrading/
- Local installation: https://docs.prairielearn.com/installing/
- Content sync: https://docs.prairielearn.com/sync/
- License: https://github.com/PrairieLearn/PrairieLearn/blob/master/LICENSE

### 3.2 CodeGrade — classroom UX benchmark
Site: https://www.codegrade.com/
Help: https://help.codegrade.com/

Observed:
- Build, grade and analyze assignments.
- Rubric configuration and automatic grading.
- C/C++ assignment guides.
- Inline, line-specific and general feedback.
- Feedback threads and reusable snippets.
- Grades can remain unpublished until teacher release.
- Plagiarism detection, course permissions, peer feedback, collaborative/anonymous grading, analytics, grade export and LMS integrations.
- Product advertises a configurable AI assistant with instructor-set guardrails and visible conversations.

Copy/adapt:
- Teacher assignment builder with reusable rubric/test blocks.
- Draft → preview → publish lifecycle.
- Grade release control.
- Inline comments anchored to source line/range and immutable submission version.
- Reusable course feedback snippets.
- Separate student-facing feedback from instructor-only notes.
- Analytics by assignment, question, concept, cohort and student.

Validate in product demo:
- Actual plagiarism algorithm and false-positive handling.
- Execution isolation and configurable resource limits.
- AI assistant data retention and teacher controls.
- Export formats, LMS grade sync, accommodations, late policy and resubmission rules.

References:
- Product overview: https://www.codegrade.com/
- Autograder: https://www.codegrade.com/solutions/autograder
- Inline feedback: https://help.codegrade.com/setup-assignment/grade-your-assignment/grading-and-giving-feedback

### 3.3 Judge0 vs Piston — execution candidates

**Judge0**
- Docs: https://ce.judge0.com/docs
- Repository: https://github.com/judge0/judge0
- Sandboxed compilation/execution, multiple languages, multi-file programs, compiler options, arguments, time/memory limits, detailed results and webhooks.
- GPL-3.0: self-hosting, modification and distribution obligations require license review.

**Piston**
- Repository: https://github.com/engineer-man/piston
- MIT license per repository README.
- Uses Isolate inside Docker. Documented controls include Linux namespaces, chroot, unprivileged users, cgroups, no outbound network by default, process/file/time/memory/output caps, cleanup and kill behavior.
- Validate maintenance state, deployment, version pinning, API limits, queue/concurrency, multi-file C projects, observability and hardening.

Bake-off criteria:
- Isolation boundary and privilege model.
- Network disabled by default.
- CPU-time vs wall-clock semantics.
- Memory, process, file, stdout/stderr, disk and PID limits.
- Compiler version pinning and reproducible toolchains.
- Per-tenant quotas and fair scheduling.
- Queue behavior, cancellation, timeout and overload handling.
- Logs, metrics, cleanup and crash recovery.
- Multi-file submissions and custom stdin.
- License and dependency obligations.

Student code is hostile input. Never run it in the web/API process, database host, or with credentials/network access. Sandbox escape testing and independent security review are release gates.

## 4. Classroom workflows to copy

### Teacher
1. Create course and term instance.
2. Add staff/TAs with scoped permissions.
3. Enroll students manually, by invite, or via LMS.
4. Browse/import problem bank.
5. Create assignment from immutable problem versions.
6. Configure points, rubric, public/hidden tests, deadline, late policy, retries, hint policy and AI policy.
7. Preview as student and validate test suite.
8. Publish.
9. Monitor progress and stuck learners with privacy boundaries.
10. Review submissions, override/annotate AI feedback and publish grades.
11. Export grades and class-level learning reports.
12. Copy course instance for next term without altering historical submissions.

### Student
1. Join course and see learning path/assigned work.
2. Read task and constraints; use accessible editor.
3. Run public examples and compile.
4. Submit against hidden tests.
5. Receive deterministic result and targeted feedback.
6. Request progressive hints if allowed.
7. Resubmit and inspect code evolution.
8. Reflect on solution and review weak concepts.
9. Revisit concepts through spaced practice.
10. See personal progress without forced public ranking.

### Teacher dashboard
- Completion, late and missing submissions.
- Per-test failure distribution without leaking hidden cases.
- Concept mastery by class and individual.
- Students stuck/inactive with transparent evidence.
- Resubmission trends and time-to-first-correct.
- AI/hint usage by assignment/cohort.
- Grade distribution and rubric criterion breakdown.
- Integrity review queue with evidence and confidence, never automatic misconduct verdict.
- Exportable, auditable gradebook.

## 5. Assessment model — separate learning from grading

Do not use the initial single blended 100-point score as the classroom grade. It mixes learning support and achievement and can punish help-seeking.

### A. Assignment grade (teacher-owned)
- Correctness/functional requirements: objective test results.
- Required constraints: input bounds, I/O contract, memory safety where relevant.
- Algorithmic efficiency: only when explicitly assessed.
- Code quality/style: explicit teacher rubric and evidence.
- Explanation/reflection: optional teacher-defined criterion.
- Partial credit and manual override.

### B. Learning profile (formative, not a grade)
- Concept mastery.
- Transfer to new variants.
- Retention after a time gap.
- Independence trend.
- Debugging/recovery strategy.
- Hint use as context, not moral penalty.
- Voluntary confidence/self-reflection.

### C. Integrity review (separate and access-controlled)
- Similarity signals, unusual paste/edit events, provenance gaps, abrupt code changes.
- Signals trigger review, not verdict.
- Student can explain/contest.
- Teacher decision and rationale are recorded separately from model output.

### Performance assessment
- Correctness is deterministic from versioned tests.
- Runtime/memory measured only in a pinned environment.
- Use repeated runs and robust statistics such as median; report variance.
- Compare scaling behavior over increasing input sizes.
- Never compare raw milliseconds across different hosts, compiler flags or load conditions.
- Complexity classification must be explainable and validated; static analysis cannot always infer asymptotic complexity.
- Award optimization points only when the learning objective requires it and a reference workload/threshold exists.

### AI code-quality assessment
- Versioned analytic rubric: naming, decomposition, readability, maintainability, defensive handling, idiomatic C, etc.
- Every finding cites exact line/range and concrete evidence.
- Separate observed facts (compiler/static analyzer) from model interpretation.
- Do not penalize stylistic preferences absent from published rubric.
- Store model/provider/version, prompt/rubric version, input snapshot hash, output, confidence and verification outcome.
- Teacher review/override for consequential grades or low-confidence/disputed results.
- Calibrate against teacher grades on representative held-out samples before classroom deployment.

Evidence:
- A 2026 comparison of 18 LLMs and 6,000+ student solutions found model-specific leniency/strictness and only moderate human-grade alignment; model choice is not neutral.
- A 2024 npj Science of Learning study supports detailed, domain-specific criteria for criterion-based grading.
- Hybrid LLM + rubric + course-context/RAG research reports improved alignment in one setting, but needs independent replication.
- A 2026 systematic review of automated coding assessment identifies reliability and pedagogical impact as continuing challenges.

## 6. AI tutor and hint policy

Use progressive hints:
1. Clarify task/input-output contract.
2. Recall relevant concept/prerequisite.
3. Ask a Socratic question about an edge case.
4. Suggest algorithmic direction without full code.
5. Provide pseudocode or partial scaffold.
6. Reveal full solution only if teacher policy permits.

Policy by context:
- Practice: help allowed; record hint level/timing; no academic-grade deduction.
- Homework: teacher chooses allowed levels and disclosure requirements.
- Exam: AI may be disabled/restricted; disclose policy before assessment.
- After high-level help, offer a near-transfer problem to demonstrate independent understanding.
- Teacher access to conversations must follow a clear notice/retention policy.

Do not use hint penalties as a proxy for ability. A learner who asks for help and then independently solves a new variant may have learned more than one who copies without asking.

## 7. Coding process telemetry and privacy

Narrow the original "record every typing mistake" idea. Capture event-level telemetry and versioned source snapshots, not raw keylogging or clipboard contents.

Potential events:
- editor_opened / editor_closed
- source_snapshot_saved
- insert/delete/paste metadata (counts and approximate character volume only)
- undo/redo count
- compile_started / compile_finished
- submission_created
- test_result_summary
- hint_requested / hint_level
- coarse idle interval
- focus/visibility changes only if justified and disclosed

Derived measures:
- time to first compile / first passing submission
- number of meaningful revisions
- error-recovery sequence
- compile/test iteration pattern
- code evolution and provenance gaps
- time-on-task estimate with idle exclusion and uncertainty

Safeguards:
- No raw per-key recording by default.
- Never capture clipboard contents or unrelated app activity.
- Explain collection, purpose, access, retention and appeal path before collection.
- Separate educational analytics from disciplinary use.
- Role-based access and audit every teacher/admin access.
- Retention/deletion schedule and data export.
- Paste, fast typing or sudden code insertion are not proof of cheating.
- Test accessibility/autocomplete/editor differences and false positives.
- No automated misconduct decisions solely from behavioral telemetry.

Integrity workflow: signal → evidence bundle → teacher review → student response → documented decision. Raw signal and human conclusion remain distinct.

## 8. Motivation and learning science

Use Self-Determination Theory:
- Autonomy: meaningful choice of practice path, challenge and pace.
- Competence: visible progress, attainable next steps and feedback explaining improvement.
- Relatedness: cohort goals, peer review and teacher support.

Research synthesis:
- A 2024 meta-analysis of 36 SDT-based educational interventions (11,792 participants) found support for autonomy and competence and evidence of improved intrinsic motivation in experimental/quasi-experimental studies.
- A 2024 gamification meta-analysis found benefits for intrinsic motivation, autonomy and relatedness, but minimal effect on perceived competence. Badges/points alone are insufficient.
- A 2024 review of 101 programming-education studies reports potential benefits of personalized gamification, dependent on learner characteristics and design.
- Nature Reviews Psychology's review of spacing/retrieval practice supports distributed review and active recall.

Recommended:
- Skill map with prerequisite graph and mastery evidence.
- Personal-best and next-milestone progress rather than default global leaderboard.
- Optional cohort challenges and peer feedback.
- Weekly goals that can be paused; no streak-loss punishment.
- Spaced review queue for previously missed concepts.
- Interleaved practice across related concepts.
- Reflection prompts about approach and next attempt.
- Teacher-configurable badges tied to meaningful skill evidence.
- Adaptive difficulty based on demonstrated mastery and frustration signals.

Avoid:
- Public rankings by default.
- Punishing missed days.
- Rewarding raw submission volume.
- XP for page opens or repeated compiles.
- Optimizing for streaks/time spent instead of learning.

## 9. Content source and rights

Candidate sources located:
- JES repost/description: https://jes.edu.vn/download-1000-bai-tap-lap-trinh-c-c-pdf
- Secondary resource index: https://khoahoc.laptrinhcoban.vn/2022/10/tai-lieu-lap-trinh-python-c-scratch.html

Secondary pages describe a collection of 12 chapters/topics including flowcharts, C basics, control structures, functions, arrays, matrices, data abstraction, recursion, pointers, linked lists, strings and file operations.

These pages are not proof of ownership or permission. Do not scrape/rehost full problem statements, answer keys, diagrams or test cases until the copyright holder's permission/license is verified. Identify the original publisher/author and obtain written permission or use licensed content. Until rights are confirmed, build only a neutral import schema and use original sample exercises. Preserve attribution and source provenance at problem/version level.

## 10. Memmaid — AI hint diagram requirement (library identity unresolved)

The user specifies **Memmaid** as the library for showing conceptual algorithm diagrams when an AI hint benefits from a diagram. It is not an AI memory subsystem. The earlier statement that “Memmaid means Mermaid.js” was an unverified assumption and is superseded by `2026-12-04-memmaid-integration-identity.md`.

A public search did not identify a clearly authoritative Memmaid package/repository. Mermaid.js is a separately verified JavaScript diagramming tool that renders text-based diagram definitions (official docs: https://mermaid.js.org/config/usage), but the two names must not be treated as equivalent without confirmation. Keep an adapter and defer dependency selection.

The safety and learning requirements remain: diagram only when useful, structured graph payload, bounded node/edge count, no arbitrary HTML/JS/external URLs, text fallback, and a clear distinction from actual execution trace or debugger.

Additional research in the Product & Research Plan v2 compares Programiz's C visualizer and Python Tutor's C/C++ execution trace as stronger references for step-by-step variable, stack, heap and pointer visualization.

## 11. LMS integration

Prefer LTI 1.3 / LTI Advantage as the future LMS boundary:
- Core LTI launch and secure authentication.
- NRPS for roster/roles.
- Deep Linking for teacher-selected content.
- Assignment and Grade Services for gradebook passback.

Do not implement all LTI services in the first prototype. Keep internal user/course/assignment identifiers stable and use an adapter so the platform can initially run standalone.

Reference: https://www.1edtech.org/standards/lti

## 12. Research-only architecture candidate

- Frontend: React/Next.js; editor adapter (Monaco desktop, mobile fallback).
- Backend: decide only after evaluating PrairieLearn extension points; avoid microservices initially.
- Data: PostgreSQL for canonical course, assignment, submission, grade, event and audit records.
- Queue: add only where asynchronous execution/AI requires it.
- Execution: isolated service (Judge0 or Piston) behind a narrow adapter.
- AI: provider adapter + versioned rubric/prompt + evidence verifier.
- Analytics: derived views/materialized aggregates, not raw-event scans per dashboard request.
- Diagrams: user-specified Memmaid provider for optional AI-hint flowcharts; exact package/API unresolved and no renderer selected. Execution tracing is separate.
- Content: Git-backed versioned course/problem content where feasible.
- Integration: LTI 1.3 adapter later.

Do not commit to FastAPI, Redis or a custom backend until PrairieLearn fit-gap and deployment cost are assessed. The copy-first question is whether an existing platform can supply most classroom workflows.

## 13. Next research campaign

### R1 — Platform fit-gap (documentation review completed; live pilot pending)
- [COMPLETED] PrairieLearn platform/C grader/AI/hints/API/LTI/operations/license documentation fit-gap: `2026-12-04-prairielearn-fit-gap.md`.
- [COMPLETED] CodeGrade classroom workflow/C AutoTest/AI assistant documentation benchmark and current hosted pricing.
- [COMPLETED] Platform-first alternatives, per-course indicative costs and pilot strategy: `2026-12-04-platform-first-decision.md`.
- [COMPLETED — pilot design] 12 original C exercise briefs, shared grading contract, platform comparison matrix and acceptance criteria: `2026-12-04-classroom-pilot-protocol.md`.
- [PENDING] Institution-approved product walkthrough/pilot for teacher, TA, student, assignment, grade release, regrade and term rollover. No account/course or live demo created.
- [BLOCKED] Student/graded source data upload pending institution approval and privacy/vendor legal review.
- Deliverable: documented recommendation; final keep/adopt/extend/build decision still pending.

### R2 — Execution security and operations (documentation review completed; benchmark pending)
- [COMPLETED] Judge0 CE vs Piston API, license, configuration, network controls, container deployment and public API policy review: `2026-12-04-execution-engine-fit-gap.md`.
- [PENDING] Identical C workloads on a dedicated isolated host; threat/security and burst/concurrency testing. No engine installed or executed.
- Deliverable: provisional engine comparison; final engine selection pending actual test data.

### R3 — Problem-bank provenance and ingestion (user-confirmed public/no-copyright sharing; canonical file inspection pending)
- [COMPLETED] User confirms the teacher publicly shared the collection without copyright restrictions; public source indexes corroborate attribution.
- [COMPLETED] Candidate Drive PDF downloaded unchanged and SHA-256 recorded in `source/SOURCE-MANIFEST.md`.
- [HISTORICAL VERSION A] Earlier public mirror uses AESV2/AES-128 and P=-1340; it was not extracted and no permission bypass was attempted.
- [COMPLETED — USER VERSION B RAW EXTRACTION] Later user-provided unencrypted 70-page PDF: 23,480 positioned text blocks, 87,440 chars and 929 distinct printed IDs 1–929; first page image-only.
- [PENDING] Verify cover/rights/acknowledgement page, resolve embedded Author metadata vs teacher attribution, reconcile missing 71 IDs and absent Chapter 9, visually QA text/math/code, segment/normalize 30 items.
- [PENDING] Twelve explicit C++ operator-overload items identified; remaining 917 are language-unclassified.
- Deliverable: source manifest, raw extraction, 929-ID index, language audit and public self-learning curriculum map; no task is publication-ready.

### R4 — Assessment validity (research review completed; local calibration pending)
- [COMPLETED] Review of 2026 LLM-grading comparison (18 models / 6,000+ submissions), 2026 grading systematic review, C-specific hybrid rubric+RAG study (1,287 submissions), structured rubric studies and rubric-conditioned grading research: `2026-12-04-ai-assessment-validity.md`.
- [COMPLETED] Proposed split between deterministic correctness, compiler/static checks, AI semantic/style suggestions, controlled performance measurement and human academic decision.
- [COMPLETED] AI reviewer evidence contract, contestable-feedback UX, validation metrics, fairness/invariance tests and grade-bearing deployment gates.
- [PENDING] Create 50–100 anonymized C submissions across correct/incorrect, multiple algorithms/styles and edge cases.
- [PENDING] Obtain independent double-human grades and adjudicated reference; evaluate multiple pinned LLMs against human-human baseline.
- [PENDING] Validate model/rubric versions on a separate task/cohort before any grade-bearing use.
- Deliverable: locally validated rubric and AI deployment gate; no automated summative grading authorized yet.

### R5 — Learning design (desk research completed; classroom pilot pending)
- [COMPLETED] Evidence review of retrieval/spacing/interleaving, worked-example fading, debugging scaffolds, programming practice schedules and gamification: `2026-12-04-learning-design-motivation.md`.
- [COMPLETED] Proposed learning loop, progressive hint contract, mastery states/evidence, motivation mechanics, teacher interventions and privacy boundaries.
- [PENDING] Map the cleared/independently authored 30-problem pilot corpus to skill/prerequisite graph; do not rely on the uncleared 1,000-problem source.
- [PENDING] Validate the provisional mastery thresholds and configurable review schedule with teachers and learners.
- [PENDING] Run a six-week classroom pilot with baseline, near-transfer and delayed-retention checks.
- Deliverable: learning model and classroom pilot protocol; empirical validation remains pending.

### R6 — Privacy and integrity (desk review completed; legal classification / institutional DPIA pending)
- [COMPLETED] Task-local telemetry, data inventory, role-based access, retention, AI-provider data flow and integrity case workflow: `2026-12-04-privacy-integrity-governance.md`.
- [COMPLETED] Vietnam Law 91/2025/QH15 and Decree 356/2025/NĐ-CP desk review; Singapore PDPC ICT guide revised 2026-07-20 reviewed.
- [BLOCKED] Finalize which telemetry is allowed for grading/integrity until target school, age range, operating jurisdiction and legal controller/processor roles are known.
- [BLOCKED] Determine whether Vietnam Decree 356 personal-data-processing service/certificate provisions apply to the SaaS and any education monitoring / AI processing features.
- [PENDING] Institution-specific DPIA, AI-provider contract/cross-border review, student/guardian notices, retention/access matrix and false-positive/appeal policy.
- Deliverable: approved privacy impact assessment and integrity-review policy; no monitoring features implemented.

### R7 — Visualization fit-gap (desk review completed; classroom/privacy pilot pending)
- [COMPLETED — historical candidate only] Mermaid feature set, security configuration, size limits and license review: `2026-12-04-visualization-fit-gap.md`.
- [COMPLETED] Programiz integrated C visualizer and UX limitations reviewed; no public embed/API contract confirmed.
- [COMPLETED] Python Tutor C/C++ actual-trace, C17/GCC 9.3.0, AI/tool-builder link/iframe format, execution caps and unsupported features reviewed.
- [COMPLETED] OnlineGDB breakpoint debugger classified as a separate later feature.
- [DECIDED] Three-layer separation: Memmaid conceptual diagram (library identity pending), actual runtime trace, interactive debugger.
- [PENDING] Optional Python Tutor pilot with synthetic, non-sensitive C programs; verify current execution behavior and desktop/mobile/accessibility.
- [BLOCKED] Do not embed/send graded or private student submissions to an external trace provider until institution and privacy/legal review approves data transfer and terms.
- Deliverable: optional conceptual-diagram capability and later trace/debugger separation recorded; renderer dependency is not selected; no custom trace engine authorized.

## 14. Decisions and blockers

Decided:
- Classroom scope.
- C first.
- Research-only phase.
- Research & Copy First.
- KitControl filesystem is source of truth.
- User confirms the teacher publicly shared the 1,000-exercise source without copyright restrictions; use as seed corpus with attribution. Canonical PDF inspection and per-item provenance/QA remain pending.
- Separate assignment grade, formative learning profile and integrity review.
- No raw keylogging by default; no automatic cheating verdict.
- CodeGrade Free is the provisional first pilot candidate for one course of up to 50 students, subject to school/privacy approval; PrairieLearn hosted is the alternative for richer Git-backed question-bank flexibility. No platform is selected pending measured pilot.
- Execution engine not selected. PrairieLearn's native C grader should be tested first; if a standalone judge is needed, Judge0 CE has a stronger documented async queue/batch/webhook API, while Piston has an MIT license and more restrictive documented network defaults. Both require isolated hosting and a security trial.
- Judge0 CE is GPL-3.0 (not AGPL), and its sample config can permit network execution; harden it before untrusted submissions. Official Compose marks server and worker containers privileged.
- Piston's public API no longer issues keys for high-school/college/university assignment use as of 2026-02-15; self-host is the available route for this classroom use case. Its documented host setup requires cgroup v2 and its standalone Docker example uses `--privileged`.
- Judge0/Piston comparison and proposed test corpus are recorded in `2026-12-04-execution-engine-fit-gap.md`.

Open source/release gates:
- Verify canonical cover/rights/acknowledgement and scope of user-confirmed teacher sharing before public/commercial redistribution; do not infer a CC license.
- Reconcile 929 numbered items vs the 1,000 label, missing Chapter 9 and teacher attribution.
- Target institution/LMS requirements and expected class size/concurrency.
- Standalone classroom platform vs LTI companion to an existing LMS.
- Execution engine choice pending security/license benchmark.

## 15. Source register

1. PrairieLearn docs — https://docs.prairielearn.com/
2. PrairieLearn instructor guide — https://docs.prairielearn.com/instructor-guide/
3. PrairieLearn manual grading — https://docs.prairielearn.com/manualGrading/
4. PrairieLearn license — https://github.com/PrairieLearn/PrairieLearn/blob/master/LICENSE
5. CodeGrade — https://www.codegrade.com/
6. CodeGrade Help — https://help.codegrade.com/
7. CodeGrade inline feedback — https://help.codegrade.com/setup-assignment/grade-your-assignment/grading-and-giving-feedback
8. Judge0 docs — https://ce.judge0.com/docs
9. Judge0 repository/license — https://github.com/judge0/judge0
10. Piston repository/security/license — https://github.com/engineer-man/piston
11. 1EdTech LTI — https://www.1edtech.org/standards/lti
12. LTI Advantage guide — https://standards.1edtech.org/lti/guides/implementation_guide/implementation-guide
13. Zhang et al. (2024), criterion-based LLM grading — https://www.nature.com/articles/s41539-024-00291-1
14. Jukiewicz (2026), 18-LLM programming assessment comparison — https://www.sciencedirect.com/science/article/pii/S2666557326000364
15. Hybrid LLM-RAG code assessment study — https://www.mdpi.com/2076-3417/16/18/9268
16. Automated coding-assessment systematic review — https://doi.org/10.3390/app16115658
17. Wang et al. (2024), SDT intervention meta-analysis — https://doi.org/10.1016/j.lmot.2024.102015
18. Li et al. (2024), gamification meta-analysis — https://link.springer.com/article/10.1007/s11423-023-10337-7
19. Ishaq et al. (2024), personalized gamification review — https://pubmed.ncbi.nlm.nih.gov/39650413/
20. Carpenter et al. (2022), spacing/retrieval practice — https://www.nature.com/articles/s44159-022-00089-1
21. JES secondary listing (claims 1,000 exercises) — https://jes.edu.vn/download-1000-bai-tap-lap-trinh-c-c-pdf
22. Secondary index linking attributed PDF — https://khoahoc.laptrinhcoban.vn/2022/10/tai-lieu-lap-trinh-python-c-scratch.html
23. Programiz C visualizer — https://www.programiz.com/c-programming/online-compiler/
24. Python Tutor C/C++ visualizer — https://pythontutor.com/articles/c-cpp-visualizer.html
25. Mermaid official guide — https://mermaid.js.org/landing/
26. Mermaid security configuration — https://mermaid.js.org/config/schema-docs/config.html
27. OnlineGDB IDE guide — https://docs.onlinegdb.com/IDE/
28. CodeGrade AI assistant — https://help.codegrade.com/setup-assignment/other-features/ai-assistant
29. Judge0 CE API documentation — https://ce.judge0.com/docs
30. Judge0 official Docker Compose — https://github.com/judge0/judge0/blob/master/docker-compose.yml
31. Piston API v2 — https://piston.readthedocs.io/en/latest/api-v2/
32. Piston repository / security / MIT license / public API policy — https://github.com/engineer-man/piston
33. Government legal portal — Law 131/2025/QH15, effective 2026-04-01 — https://vanban.chinhphu.vn/?classid=1&docid=216511&pageid=27160
34. Consolidated Intellectual Property Law 67/VBHN-VPQH (2026) — https://thuvienphapluat.vn/van-ban/So-huu-tri-tue/Van-ban-hop-nhat-67-VBHN-VPQH-2026-Luat-So-huu-tri-tue-700846.aspx
35. Official Gazette consolidated Intellectual Property Law 155/VBHN-VPQH (2025) — https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-155-vbhn-vpqh-46214/58977.htm
36. Ruitenburg et al. (2026), retrieval/distributed/interleaved practice meta-analysis — https://link.springer.com/article/10.1007/s10648-026-10207-x
37. Shin et al. (2023), worked examples and metacognitive scaffolding for programming — https://journals.sagepub.com/doi/full/10.1177/07356331231174454
38. Muldner et al. (2023), review of worked examples in programming — https://eric.ed.gov/?id=EJ1381113
39. Yang et al. (2024), debugging intervention systematic review — https://dl.acm.org/doi/10.1145/3689124
40. Li et al. (2021), distributed practice system for novice programmers — https://journals.sagepub.com/doi/10.1177/21582440211032130
41. Zhang et al. (2024), incentivized/self-selected spaced practice in online programming — https://www.sciencedirect.com/science/article/pii/S0360131524001275
42. Li, Hew & Du (2024), gamification meta-analysis — https://link.springer.com/article/10.1007/s11423-023-10337-7
43. Leaderboard use in higher education, systematic review (2024) — https://onlinelibrary.wiley.com/doi/full/10.1111/jcal.13077
44. Wang et al. (2024), self-determination theory interventions meta-analysis — https://doi.org/10.1016/j.lmot.2024.102015
45. Jukiewicz (June 2026), systematic comparison of 18 LLM graders on 6,000+ programming submissions — https://www.sciencedirect.com/science/article/pii/S2666557326000364
46. Mušac et al. (June 2026), automatic coding assessment systematic literature review — https://www.mdpi.com/2076-3417/16/11/5658
47. Vigara Gallego et al. (September 2026), hybrid LLM-RAG grading on 1,287 ANSI C submissions — https://www.mdpi.com/2076-3417/16/18/9268
48. Oeda & Hoshi (2026), data-centric partial-credit grading — https://www.sciencedirect.com/science/article/pii/S1877050926036136
49. HARMOGEN-R (2026), AI rubric generation and evaluation — https://www.sciencedirect.com/science/article/pii/S2666920X26001256
50. Jukiewicz & Wyrwa (January 2026), systematic review of LLM grading and teacher feedback — https://www.mdpi.com/2076-3417/16/2/680
51. Al Amin et al. (ICSE AI-SQE 2026), multilingual rubric-guided LLM code review — https://conf.researchr.org/details/icse-2026/ai-sqe-2026-papers/1/Multilingual-Code-Evaluation-with-LLM-as-a-Judge-AI-Assisted-Feedback-for-Human-Cent
52. Vietnam Law 91/2025/QH15 — official Government legal portal — https://vanban.chinhphu.vn/?docid=214590&pageid=27160&typegroupid=3
53. Vietnam Decree 356/2025/NĐ-CP — English text — https://english.luatvietnam.vn/decree-no-356-2025-nd-cp-dated-december-31-2025-of-the-government-detailing-a-number-of-articles-and-measures-for-the-implementation-of-the-law-on-p-422896-doc1.html
54. Ministry of Public Security: protection of children’s personal data under Law 91/2025 — https://bocongan.gov.vn/chinh-sach-phap-luat/bai-viet/bao-ve-du-lieu-ca-nhan-trong-mot-so-hoat-dong-1754989261
55. Singapore PDPC Guide to Data Protection Practices for ICT Systems (revised 2026-07-20) — https://www.pdpc.gov.sg/-/media/Files/PDPC/PDF-Files/Other-Guides/Tech-Omnibus/Guide-to-Data-Protection-Practices-for-ICT-Systems.pdf?la=en
56. Singapore PDPC Advisory Guidelines on PDPA for Selected Topics — https://www.pdpc.gov.sg/-/media/Files/PDPC/PDF-Files/Advisory-Guidelines/AG-on-Selected-Topics/Advisory-Guidelines-on-the-PDPA-for-Selected-Topics-4-Oct-2021.pdf?la=en
57. Mermaid.js official usage / current release / API integration — https://mermaid.js.org/config/usage.html
58. Mermaid.js official security guidance — https://mermaid.js.org/community/security.html
59. Mermaid.js official configuration schema — https://mermaid.js.org/config/schema-docs/config.html
60. Mermaid.js npm package/license — https://www.npmjs.com/package/mermaid
61. Programiz C Online Compiler and Visualizer — https://www.programiz.com/c-programming/online-compiler/
62. Python Tutor C/C++ visualizer teaching guide — https://pythontutor.com/articles/c-cpp-visualizer.html
63. Python Tutor C/C++ visualizer feature update, 2026-11-18 — https://pythontutor.com/articles/c-cpp-visualizer-new-features-2026.html
64. Python Tutor AI/tool-builder link and iframe guide — https://pythontutor.com/for-ai-assistants.html
65. Python Tutor unsupported features / as-is service caveat — https://github.com/pythontutor-dev/pythontutor/blob/master/unsupported-features.md
66. OnlineGDB IDE guide — https://docs.onlinegdb.com/IDE/
67. CodeGrade current pricing and plans — https://www.codegrade.com/pricing
68. CodeGrade free autograder course limit and feature summary — https://www.codegrade.com/landing/free
69. CodeGrade Trust Center / ISO 27001:2022 / GDPR / FERPA / AWS locations — https://security.codegrade.com/
70. CodeGrade current C assignment AutoTest guide — https://help.codegrade.com/automatic-grading-guides/c/create-your-first-c-assignment
71. CodeGrade current privacy policy — https://www.codegrade.com/company/privacy-policy
72. CodeGrade terms and conditions — https://www.codegrade.com/company/terms-and-conditions
73. PrairieLearn hosted pricing — https://www.prairielearn.com/pricing
74. PrairieLearn hosted vs self-host operating model — https://www.prairielearn.com/about
75. U.S. Department of Education FERPA guidance for classroom software — https://studentprivacy.ed.gov/faq/i-want-use-online-tool-or-application-part-my-course-however-i-am-worried-it-violation-ferpa
76. Code Practice Platform 12-exercise C classroom pilot protocol — `2026-12-04-classroom-pilot-protocol.md` (internally authored independent-content plan)

---
This dossier records research observations and proposals. It does not authorize implementation, importing copyrighted content, enabling telemetry, or deploying code execution.

---

## Scope supersession — 2026-12-04

This dossier is historical classroom-first research. The current product is a public self-learning code practice platform for individual learners, with one administrator (the owner). The role model, course/assignment/gradebook workflows, teacher dashboards, LMS integration, institution procurement and classroom pilot recommendations are out of scope. Preserve relevant technical research on C execution, assessment, AI hints, learning science, privacy, visualization and content ingestion. Use `2026-12-04-public-self-learning-scope-decision.md` as the canonical product definition.
