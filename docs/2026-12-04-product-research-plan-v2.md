# Code Practice Platform — Product & Research Plan v2

- Updated: 2026-12-04 ICT
- Status: RESEARCH / PLANNING ONLY — implementation not authorized
- Product: Public Self-Learning Code Practice Platform
- First language: C
- Content candidate: user-reported 1,000-exercise teacher-shared collection; the current supplied PDF has 929 numbered items (1–929), and cover attribution/completeness remain under review
- Diagram library: Memmaid (user-named; exact package/repository identity unresolved)
- Source of truth: KitControl filesystem
- Method: Research & Copy First
- Current research constraint: KitControl host filesystem was observed at approximately 95% used; avoid unnecessary artifacts/builds until disk pressure is separately addressed.

## 0. Current-scope authority and historical boundary

This file began as a classroom-first research plan. Its teacher, class, organization, course, assignment and gradebook assumptions are historical and superseded. The current product is public self-paced coding practice for beginners aged 12–20, with one owner-admin, limited guest access, a retained but privacy-sensitive competitive ranking, C-first content and one initial 1-CPU container (RAM cap TBD). The authoritative current documents are `2026-12-04-public-self-learning-scope-decision.md`, `2026-12-04-public-self-learning-mvp-requirements.md`, `2026-12-04-api-and-state-contracts.md` and `2026-12-04-self-learning-roadmap-and-gates.md`.

The historical classroom sections remain as reference research only. Do not use their roles, workflows, pricing, institution or vendor-pilot recommendations as active product requirements.

## 0A. Corrections and decisions

### Memmaid diagram requirement — identity unresolved
The user specifies Memmaid as the library used to display conceptual algorithm diagrams when an AI hint benefits from a visual. It is not a learner-memory or AI-memory subsystem. Earlier notes equating Memmaid with Mermaid.js were an unverified assumption and are superseded by `2026-12-04-memmaid-integration-identity.md`. Keep a renderer adapter; do not install/substitute Mermaid until the exact Memmaid package/repository/API is identified.
The detailed Mermaid integration sections below are historical candidate research only; they are not an implementation choice or evidence that the user-named Memmaid library is Mermaid.

### Historical product scope — superseded
The original draft assumed classrooms, organizations, teachers, TAs, students, courses, terms/sections, assignments, grading and institutional integrity review. These workflows are out of the current product scope.

### Current copy-first strategy
Use Exercism, Codewars and freeCodeCamp as self-learning UX and pedagogy benchmarks, not as classroom platform candidates. Reuse proven patterns where possible: guided track plus open practice, quick edit/run/test iteration, clear problem taxonomy, milestones, hints and optional next-task recommendations. PrairieLearn and CodeGrade research is retained as historical classroom fit-gap work and is not a current adoption recommendation. The current architecture proposal is a small modular monolith with a strict execution-provider boundary; defer stack and dependency selection until resource and sandbox feasibility are measured.

## 1. Product thesis

A public self-learning platform that helps beginners learn to solve programming problems independently, receive reliable evidence-based feedback and understand how C programs behave, with safe and reproducible code execution.

Historical classroom-only platform recommendation: CodeGrade/PrairieLearn pilot proposals are superseded for the current public self-learning product; see the scope notice above.

The product is not a generic LeetCode clone:
- It is public and self-paced, with one owner-admin and no teacher/classroom workflow.
- It begins with C and a teacher-attributed Vietnamese source corpus, now known to contain 929 numbered entries in the supplied PDF and 12 explicit C++-only tasks.
- It treats AI as an optional hint/style assistant, not an unrestricted solution generator or correctness authority.
- It separates deterministic correctness, formative mastery and competitive ranking.
- It supports optional Memmaid conceptual diagrams (exact library identity pending), with runtime trace and debugger as separate capabilities.
- It records task-local learning evidence transparently, without raw keylogging or device-wide surveillance.

## 2. Historical classroom personas and top-level journeys (superseded)

### Student
1. Join a class/course and view assigned work.
2. Browse practice sets by chapter, concept, difficulty and prerequisite.
3. Open a problem with statement, examples, constraints, hints policy and rubric.
4. Write C code, run sample input and inspect compiler/runtime feedback.
5. Submit to public and hidden tests.
6. Request a progressive hint when stuck; optionally view a Memmaid algorithm diagram (library identity pending).
7. Revise, resubmit and compare versions.
8. Review test outcomes, rubric feedback and teacher comments.
9. See concept mastery and next recommended exercise.
10. Revisit weak concepts through spaced practice.

### Teacher
1. Create a course and term/section.
2. Enroll students or connect an LMS later.
3. Select problems from the bank or author a new one.
4. Build an assignment, configure deadline, attempts, tests, rubric and AI policy.
5. Preview as student and validate tests against reference solutions.
6. Publish and monitor class progress.
7. Inspect failed-test patterns and students who may need support.
8. Review AI/style feedback, annotate and override marks.
9. Publish grades and export reports.
10. Reuse content in a new term without changing old submissions.

### Teaching assistant
- Triage assigned submissions.
- Add rubric-based feedback.
- Escalate uncertain AI/integrity signals.
- Cannot change course-wide policies unless explicitly authorized.

### Organization administrator
- Manage identity, role boundaries, data retention, integrations, organization settings and audit access.

## 3. Product surface / screen map

### Student surfaces
- Home: active courses, due work, progress, next action.
- Course overview: chapters, assignments, practice sets, announcements.
- Problem bank: search, filters, topic map, difficulty and status.
- Problem workspace:
  - left: problem statement, constraints, examples, rubric;
  - center: editor and file tabs;
  - bottom/right: stdin, stdout, stderr, compile diagnostics, test results;
  - optional panel: progressive hints, AI chat and Mermaid diagram;
  - history: saved snapshots, runs and submissions.
- Submission detail: exact code version, environment, tests, rubric and teacher feedback.
- Learning profile: skill map, mastery evidence, revision history, recommendations.
- Settings/privacy: telemetry notice, export and account controls.

### Teacher surfaces
- Class dashboard: completion, late/missing work, cohort mastery and intervention queue.
- Assignment builder: choose problems, points, test visibility, rubric, schedule, retry and AI policy.
- Problem editor: statement, metadata, examples, reference solution, tests and version history.
- Grading inbox: submissions, auto-results, rubric, inline comments and override.
- Analytics: question difficulty, common misconceptions, attempt patterns and learning progress.
- Integrity review: evidence bundle, confidence, context, student response and human decision.
- Gradebook: unpublished/published states, export and audit trail.

### Administrator surfaces
- Organization and user management.
- Roles and permission matrix.
- Execution capacity/health.
- Data retention, privacy and audit policy.
- LTI integration configuration (later phase).

## 4. Copy-first benchmark matrix

| Reference | Copy / study | What it contributes | Limit / caution |
|---|---|---|---|
| PrairieLearn | Course/term/question/assessment architecture, content Git workflow, mixed grading | Best initial platform fit-gap candidate | License review; evaluate editor and student UX fit |
| CodeGrade | Assignment builder, rubric, autograder, inline feedback, AI assistant, grade publishing | Best teacher workflow benchmark | Commercial product; do not assume source is reusable |
| Programiz C Online Compiler | Embedded editor, run output, samples, code visualizer with line-by-line stepping | Best compact student-facing learning UX reference | Inspect its visualizer interaction and mobile behavior |
| Python Tutor | Step-by-step execution trace, stack, heap, variables, pointers, memory diagrams for C/C++ | Strong reference for future C memory/algorithm visualization | Not a substitute for a production judge; evaluate C limitations and license/API terms before embedding |
| OnlineGDB | Multi-file editor, debugger, breakpoints, step/continue, stdin/interactive console, compiler flags | Reference for full online C IDE/debug workflow | Avoid building a full IDE in MVP if simple editor/run suffices |
| JDoodle | Online editor, compiler versions, debugging and server execution | Secondary compiler UX benchmark | Validate session limits and API terms if integrating |
| Judge0 | Sandboxed execution API, limits, multi-file and webhooks | Execution adapter candidate | GPL-3.0 obligations |
| Piston | Isolate-based execution, no outbound network by default, cgroups/resource caps | Alternative execution candidate | Verify maintenance, operations, concurrency and hardening |
| Mermaid.js | Text-defined flowcharts, sequence, state, class and ER diagrams | AI algorithm diagram renderer | Render untrusted/AI content with strict security settings |
| 1EdTech LTI Advantage | Secure LMS launch, roster/roles, deep links, grade passback | Future LMS integration standard | Do not implement all services in first release |

Primary sources:
- PrairieLearn questions: https://docs.prairielearn.com/question/overview/
- PrairieLearn manual grading: https://docs.prairielearn.com/manualGrading/
- CodeGrade AI assistant: https://help.codegrade.com/setup-assignment/other-features/ai-assistant
- CodeGrade rubric: https://help.codegrade.com/setup-assignment/build-assignment/setting-up-a-rubric
- CodeGrade C assignment: https://help.codegrade.com/automatic-grading-guides/c/create-your-first-c-assignment
- CodeGrade grade publishing/scheduling: https://help.codegrade.com/setup-assignment/build-assignment/general-settings
- Programiz C visualizer: https://www.programiz.com/c-programming/online-compiler/
- Python Tutor C/C++ visualizer: https://pythontutor.com/articles/c-cpp-visualizer.html
- Python Tutor AI linking guide: https://pythontutor.com/for-ai-assistants.html
- OnlineGDB IDE: https://docs.onlinegdb.com/IDE/
- JDoodle C compiler: https://www.jdoodle.com/c-online-compiler
- Judge0: https://ce.judge0.com/docs
- Piston: https://github.com/engineer-man/piston
- Mermaid docs: https://mermaid.js.org/landing/
- Mermaid security: https://mermaid.js.org/config/schema-docs/config.html
- LTI Advantage: https://www.1edtech.org/standards/lti

### Key product insight: distinguish three visualization layers

1. **Algorithm diagram (Mermaid):** shows the intended algorithm or control flow. It is a conceptual explanation generated from the problem context and hint policy.
2. **Execution trace (Python Tutor-style):** shows what the student's actual C program did, step by step: variables, stack frames, pointers, arrays, heap and output. This must come from an instrumented/recorded execution, not an LLM's guess.
3. **Debugger (OnlineGDB-style):** lets a learner pause, step, inspect and continue an actual run. This is a later, higher-complexity capability.

Programiz already combines a C editor with a code visualizer, while Python Tutor offers C/C++ stack/heap/pointer visualization. This is stronger precedent than treating Mermaid as the only visual learning tool. Start with Mermaid for conceptual hints; evaluate execution tracing separately.

## 5. Mermaid integration design

### Diagram use cases
- Flowchart: branching algorithm, loops, validation and input/output flow.
- State diagram: state transitions and algorithm lifecycle.
- Sequence diagram: interaction among student, API, judge and feedback services (mostly internal documentation).
- Class/ER diagram: data structures and domain relationships where useful.
- Mindmap: break a problem into subproblems/concepts.

### AI-to-diagram contract
AI must return a structured response, not arbitrary HTML:
- explanation text;
- hint level;
- diagram type from an allowlist;
- Mermaid source;
- learning objective;
- concepts/prerequisites;
- optional comprehension question.

Pipeline:
1. Apply assignment policy and current hint level.
2. Ask model for a diagram using only the permitted abstraction level.
3. Parse diagram type and source.
4. Validate source with Mermaid parser/renderer.
5. Reject unsupported directives, links, callbacks, raw HTML and unknown diagram types.
6. Render with pinned Mermaid version and safe configuration.
7. If invalid, request one constrained repair or fall back to text.
8. Save source, model/version, policy version, validation outcome and rendered version.
9. Display the diagram alongside a short explanation and a "check understanding" question.

Security:
- Keep Mermaid securityLevel at strict (or sandbox if the interaction needs permit static rendering only); never switch to loose for student/AI-generated content.
- Do not enable click callbacks or HTML labels.
- Do not allow diagram directives to override security configuration.
- Bound source size, node/edge count, render time and nesting/complexity.
- Render in a constrained component/context; never interpret generated Mermaid as application HTML or JavaScript.
- Pin library version so saved diagrams remain reproducible.
- Treat malformed diagrams as a normal model-output failure, not a page-breaking error.

### Hint levels with diagram capability
- L0: no AI assistance.
- L1: restate the problem and clarify input/output.
- L2: point to a prerequisite or concept; no diagram required.
- L3: show a small flowchart fragment or ask a question about a branch/edge case.
- L4: show a complete high-level flowchart without implementation details.
- L5: pseudocode or partial scaffold; diagram may include more detail.
- L6: full solution/explanation only when teacher policy permits.

Teacher config controls maximum level per assignment. The learner sees the current level before asking. A diagram is not automatically a lower-level hint: a full flowchart may reveal the entire solution. Its information content must be considered when enforcing the hint policy.

### Diagram quality checks
- Does every branch have a clear condition and outcome?
- Are loops and termination conditions correct?
- Does the diagram match the problem's I/O contract?
- Does it avoid revealing a complete solution when prohibited?
- Is it consistent with the explanation and any pseudocode?
- Can the learner explain the next step after viewing it?

### Visualization layering
Detailed fit-gap and security review: `2026-12-04-visualization-fit-gap.md`.
- Mermaid is the MVP conceptual diagram renderer only; AI-authored flowcharts are proposals, not execution evidence.
- Python Tutor is a copy-first candidate for optional, opt-in external C17 execution traces in small single-file programs; code is sent to its external execution service.
- Programiz is a visualizer UX reference / potential external destination; no public embedding SDK/API was confirmed.
- OnlineGDB represents a full debugger workflow and is later scope.
- Never label an AI-created diagram as a real execution trace. Use trace provenance from actual instrumented execution.
- Python Tutor's current guide limits C/C++ traces to about 300 executed steps, roughly 2,000 source characters, and excludes multi-file/file/network I/O; no custom trace engine is selected.

## 6. Code editor and execution UX

### MVP editor
Use an established browser editor component; do not build a text editor from scratch. Monaco is a strong desktop reference (MIT; powers VS Code), but its official documentation says mobile browsers are not supported. Therefore:
- Desktop/tablet: evaluate Monaco.
- Mobile: evaluate a lighter editor or responsive textarea/code editor with accessible keyboard controls.
- Test Vietnamese input, mobile keyboards, screen readers, high contrast, paste/undo and large code files.
- Keep editor state separate from immutable submission snapshots.

### MVP compile/run interaction
- C17 (or another teacher-selected standard) pinned per course/assignment.
- Show compiler version and flags.
- Compile and run sample input with explicit stdin.
- Separate compile errors, runtime errors, stdout and stderr.
- Time/memory/output limits visible to learner.
- Save run metadata without treating every run as a graded submission.
- Public examples and public tests are distinct from hidden tests.
- Hidden test results reveal category/reason without exposing input/expected output.

### Execution pipeline
1. Authenticate and authorize course/assignment access.
2. Create immutable source snapshot and hash.
3. Enqueue run with tenant/user quotas.
4. Compile in isolated worker.
5. Execute in sandbox with no network, no credentials and strict limits.
6. Capture exit status, stdout/stderr, CPU time, wall time, memory and resource termination reason.
7. Evaluate tests outside the untrusted program process.
8. Store immutable execution evidence.
9. Publish permitted summary to student.
10. Emit analytics events.

No student code runs in the web process or database host. Judge must be a separately isolated trust boundary. Use pinned compiler images/toolchains and reproducible environment metadata.

### Run modes
- Playground run: user-supplied stdin, visible output, not graded.
- Public-test run: public cases, feedback visible.
- Submission run: complete configured test suite; hidden cases remain hidden.
- Performance run: controlled benchmark workload, repeated measurements, only when assignment enables it.
- Trace run: instrumented execution trace, a later/opt-in feature; not equivalent to ordinary sandbox run. Pilot Python Tutor C as an external trace candidate for small examples only; do not send graded/private submissions without institutional privacy approval.

## 7. Assessment and scoring model

Never collapse all evidence into a single opaque AI score. Return three separate views.

### A. Academic assignment grade (teacher-owned)
Initial proposed rubric (teacher-configurable, not universal):
- Functional correctness: 60–80% depending on learning objective.
- Required constraints and robustness: 0–15%.
- Code quality/style: 0–20%.
- Algorithmic efficiency: 0–20%, only when explicitly part of the assignment.
- Explanation/reflection: optional.

Weights must be configured per assignment and normalized by the teacher. Correctness is deterministic; subjective criteria require explicit evidence and human review policy.

### B. Formative learning profile (not grade)
- Concept mastery and prerequisite evidence.
- First-attempt and eventual correctness.
- Transfer to unseen variants.
- Retention after a time gap.
- Debugging/recovery strategy.
- Independence trend and hint level used.
- Reflection/self-explanation.

### C. Integrity review (not grade)
- Similarity and provenance signals.
- Unusual source evolution/paste metadata.
- Timing anomalies.
- Collaboration signals where permitted.
- Confidence, evidence and alternative explanations.
- Student response and teacher decision.

### Correctness grading
- Compile success is not full correctness.
- Test categories: examples, normal, boundary, malformed/invalid input if relevant, randomized/property-based, regression.
- Use hidden tests to reduce overfitting.
- Test suite must be versioned and run against trusted reference solutions before publish.
- Provide partial credit per test/rubric criterion.
- Never expose hidden tests through detailed error messages.

### Performance scoring
- Pin compiler, flags, CPU/memory class and runtime image.
- Separate compile time from execution time.
- Run repeated measurements; report median and spread.
- Use fixed reference workloads and increasing input sizes.
- Normalize against a documented baseline rather than comparing different hosts.
- Compare memory use and algorithmic growth where appropriate.
- Do not infer Big-O with false precision from one timing sample.
- Performance points only if the task teaches optimization; otherwise show diagnostics as advisory.

### AI clean-code scoring
- Detailed validation design: `2026-12-04-ai-assessment-validity.md`.
- Hybrid pipeline: deterministic tests for correctness; pinned compiler/static analysis for reproducible findings; AI for semantic/style criteria; teacher retains academic decision.
- Use a published, versioned, teacher-authored rubric with observable anchors and per-exercise applicability.
- Require each AI finding to cite an exact line/range, concrete evidence, why the criterion applies, counter-evidence, confidence and an actionable suggestion.
- Never grade by similarity to one golden solution; accept alternative valid algorithms and appropriate beginner-level code.
- Separate readability, naming, decomposition, control-flow clarity, memory safety, robustness, comments and algorithmic efficiency; only assess criteria actually taught/required.
- AI scoring remains formative/advisory until local double-human calibration, fairness/invariance tests and repeated-run stability pass.
- Compare against human-human baseline with weighted kappa/ICC, MAE, exact/within-one agreement, per-criterion error, false-positive/negative rates, stability and teacher override.
- Record model/version, prompt, rubric, retrieval corpus, tool versions, source hash, output and override reason.
- No AI-only summative grade, hidden-test disclosure or integrity verdict.

## 8. AI tutor design

### Modes
- Learning assistant: explain concepts and ask guiding questions; no full code unless allowed.
- Debugging assistant: interpret compiler/runtime diagnostics and ask the learner to locate the cause.
- Algorithm coach: guide decomposition, edge cases, complexity and diagramming.
- Code review assistant: review readability/style against assignment rubric.
- Reflection coach: ask learner to explain their approach after solving.

### Context supplied to model
- Problem version and allowed hint level.
- Course concepts and prerequisites.
- Student's current source snapshot only when needed and authorized.
- Public diagnostics and visible test results.
- Prior hints in this assignment.
- Teacher policy.
- No hidden test data, secrets, other students' submissions or unrestricted cross-course context.

### Tutor response requirements
- Distinguish facts from hypotheses.
- Avoid presenting unverified code as correct.
- Prefer one actionable next step.
- Offer a small comprehension check.
- Generate Mermaid only when it improves understanding.
- Never leak hidden test cases or answer keys when prohibited.
- Log request metadata and policy/hint level, not unnecessary personal data.

### Hint policy
- Practice: allow help, no academic grade deduction.
- Homework: teacher sets maximum hint level and disclosure.
- Exam: disable or restrict AI; disclose in advance.
- A hint can affect an independence metric, but it is not a moral penalty or automatic grade deduction.
- After a high-level hint, offer a new near-transfer exercise to verify independent understanding.

## 9. Coding process telemetry and privacy

Detailed governance and jurisdiction triage: `2026-12-04-privacy-integrity-governance.md`.

Capture only events needed for learning analytics and integrity review:
- task-local editor session start/end and source snapshot hashes/checkpoints;
- revision/checkpoint counts and coarse edit summaries only when necessary;
- compile/run/submission timestamps and outcomes;
- hint requests and hint levels;
- coarse task-time estimates with idle uncertainty;
- feedback challenge and teacher-review events.

Avoid collecting paste events unless a specific disclosed assignment purpose exists; a paste action alone is never misconduct evidence. Do not collect raw key-by-key content/timing, clipboard contents, unrelated app/tab activity, screen recordings, webcam/microphone or device-wide telemetry.

### Data governance gates
- Map controller/processor/subprocessor roles, student ages, institution, hosting and AI-provider locations before selecting a vendor.
- Maintain purpose-specific data inventory, student/guardian notice, access model, retention/deletion, correction/export and appeal workflows.
- Minimise source/identity sent to LLMs; verify provider training, retention, access, subprocessors and cross-border flows.
- Separate learning analytics from restricted integrity evidence; no hidden behavioural risk score or automated cheating verdict.
- Legal review required for Vietnam Law 91/2025 and Decree 356/2025 applicability, including potential educational-monitoring / AI data-processing service requirements; screen Singapore PDPA and other target jurisdictions as applicable.

### Derived metrics
- active-time estimate (with idle threshold and uncertainty);
- time to first compile;
- time to first passing submission;
- revision count and source evolution;
- compile/test feedback loop;
- recovery after an error;
- hint level and later transfer success.

### Integrity policy
- Signals are probabilistic and can be wrong.
- Paste is normal behavior and not proof of misconduct.
- Fast typing, long idle periods, tab switching and sudden code changes are not standalone proof.
- Accessibility tools, autocomplete, mobile editing and network latency can alter telemetry.
- Show students what is collected and why before an assignment starts.
- Give students access to relevant evidence and a chance to respond.
- Teacher makes the final decision; record rationale.
- Restrict access and audit every access.
- Define retention, deletion and export policy.

## 10. Learning motivation and retention

Use autonomy, competence and relatedness rather than a generic XP/leaderboard loop. Research and the proposed learning loop are detailed in `2026-12-04-learning-design-motivation.md`.

### Learning loop
- Retrieval/prediction before viewing a solution.
- Plan input/output, constraints, edge cases and algorithm.
- Construct code and run deterministic tests.
- Debug by identifying failure category, forming a hypothesis and testing it.
- Explain the solution/invariant.
- Complete a near-transfer problem with less scaffolding.
- Revisit the skill later through spaced and interleaved retrieval.

### Scaffold and hint ladder
- Start with worked examples and fade toward incomplete examples and independent solutions.
- H0 clarify statement; H1 concept reminder; H2 diagnostic localization; H3 decomposition/pseudocode; H4 partial worked example; H5 full worked solution when teacher policy permits.
- Practice can expose deeper hints; homework and exam policies are teacher-controlled.
- Record hint level as context for independent mastery, never as misconduct or a hidden academic penalty.
- After H4/H5, require a later independent transfer opportunity before describing the skill as independently mastered.

### Mastery evidence
- Build a skill/prerequisite graph.
- Combine distinct-task correctness, difficulty, transfer, hint level, explanation, debugging and delayed retrieval across multiple sessions.
- Use states such as introduced, practicing, provisional, demonstrated, retained and needs refresh.
- Treat suggested thresholds and spaced schedules as pilot hypotheses, not validated ability diagnoses.
- A provisional initial rule is 3 independent successful demonstrations across at least 2 distinct tasks, one near-transfer task and a later retrieval session; calibrate with teachers.

### Motivation mechanics
- Personal progress/personal best, visible skill tree, choice of practice path and optional cohort/pair challenges.
- Weekly goals can be paused; meaningful milestones celebrate debugging recovery and transfer, not activity volume.
- Use spacing (initial pilot schedule 1/3/7/14-day review prompts) and interleaving after initial concept exposure; adapt to observed recall.
- Avoid public absolute leaderboards by default, streak-loss punishment, XP for pages/compile count, speed ranking and hint shaming.
- Measure retention, unseen transfer, independent debugging, return-to-practice and learner-reported autonomy/competence. Sessions and compile count are engagement indicators, not learning outcomes.

### Teacher intervention
- Surface shared misconceptions and repeated failure categories, failed transfer after guided examples, and students who have not had a useful retry opportunity.
- Recommendations are inspectable and uncertain; teacher decides interventions.
- Do not infer cheating or disengagement from idle time, paste, tab switching or rapid completion.

## 11. Content bank: 1,000 exercise ingestion plan

### Rights gate
Candidate repost/index sources are not proof of permission. Before importing full statements, diagrams, solutions or test cases:
1. identify original publisher and copyright holder;
2. locate source publication and license;
3. request written permission if needed;
4. record permitted use (private classroom, hosted SaaS, redistribution, derivative translations);
5. store attribution and source provenance.
The user confirms the teacher publicly shared the 1,000-exercise collection without copyright restrictions. Treat it as the primary seed corpus with attribution; identify and inspect the canonical source PDF, preserve page-level provenance, and separately review any third-party solutions/diagrams. Do not assume a mirror is canonical.

### Ingestion pipeline
1. Inventory chapters and source documents.
2. Build a rights ledger per source.
3. Extract candidate metadata only after permission.
4. Normalize title, statement, input/output, constraints, examples, tags and difficulty.
5. Identify duplicates/near-duplicates.
6. Map prerequisites and concept taxonomy.
7. Draft reference solution separately from student-facing content.
8. Create tests from independent reasoning, not blindly from solution output.
9. Validate reference solution against tests.
10. Have a teacher review ambiguity, correctness and difficulty.
11. Publish immutable problem version with provenance.

### Proposed problem schema
- problem_id, version_id, source_id, attribution, rights_status;
- title, statement, language, standard;
- input_spec, output_spec, constraints, examples;
- topics, subtopics, prerequisites, difficulty;
- estimated_time_range, learning_objectives;
- public_tests, hidden_tests, test_suite_version;
- reference_solution_version, explanation;
- rubric_template, allowed_hint_levels;
- reviewer, review_status, created_at.

### Initial sample
Select 30 exercises stratified across chapters: basic I/O, expressions, conditionals, loops, functions, arrays, strings, pointers, recursion, structs and files. Evaluate clarity, testability, duplicate rate, concept coverage and prerequisite order before bulk ingestion.

## 12. Domain model and data ownership

Canonical entities:
- Organization
- User
- Role / Permission
- Course
- CourseInstance / Term
- Section
- Enrollment
- Problem / ProblemVersion
- Assignment / AssignmentVersion
- AssignmentProblem
- TestSuite / TestSuiteVersion
- Rubric / RubricVersion
- Submission / SourceSnapshot
- ExecutionRun
- TestResult
- AssessmentResult
- FeedbackComment
- HintSession / HintEvent
- LearningEvent
- Skill / SkillEvidence
- IntegrityCase / EvidenceItem / HumanDecision
- GradePublicationEvent
- AuditEvent

Rules:
- Published versions are immutable.
- Student work is scoped to a course/assignment and tenant.
- Every score references its source evidence and version.
- Human overrides are additive events, not silent mutation.
- Learning profile is derived; source evidence remains immutable.
- Hidden test definitions and reference solutions have separate access controls.
- Analytics aggregates do not become the canonical record.

## 13. Historical classroom architecture candidates (not selected)

The proposals below were written for a classroom product and are not selected for the current single-user/one-core public self-learning deployment. Keep the active first release as a modular monolith with a strict isolated-execution-provider boundary; see the current MVP requirements and capacity plan.

- Web UI: React/Next.js candidate; responsive student workspace and teacher admin.
- Editor: Monaco desktop candidate; mobile fallback to be tested.
- API/domain: choose after PrairieLearn fit-gap; do not prematurely choose framework.
- Database: PostgreSQL for canonical records.
- Queue: for async compile/run/AI jobs only where needed.
- Execution: Judge0 or Piston behind an adapter; isolate from API/database.
- AI: model/provider adapter, policy engine, rubric versioning and evidence validator.
- Diagrams: Mermaid.js client rendering with strict security configuration; conceptual diagrams only.
- Trace visualization: Python Tutor C iframe/link as an opt-in small-program candidate after external data/privacy review; otherwise defer a custom trace engine.
- Debugging: OnlineGDB-style breakpoint debugger is a separate later-phase capability, not part of the Mermaid or trace feature.
- Content: Git-backed authoring and immutable published problem versions.
- Analytics: derived aggregates/materialized views.
- LTI: adapter in a later phase.

Avoid premature microservices, Redis, custom editor, custom compiler, bespoke LMS, and AI-generated test suites as the only correctness gate.

## 13A. Current one-instance architecture boundary

- One application instance, one bounded job queue and one execution slot initially; no load balancer, Redis, Kafka, Kubernetes or autoscaling.
- Account/auth/catalogue/learner progress/admin/ranking/audit remain modules in one application process unless measured need justifies separation.
- Execution must not share the application's UID, secrets or writable-data boundary. If per-job kernel isolation cannot be demonstrated in the user's one-container deployment, public compile/run stays disabled until an independently isolated worker boundary exists.
- Database and framework selection remain open until RAM cap, persistence volume, backup/restore and expected concurrent writes are known.
- No compiler or Docker CLI was available in the current KitMCP coding workspace; no compile/runtime benchmark was performed.

## 14. Historical classroom roadmap and decision gates (superseded)

The following phases and gates were drafted for teachers, schools, classes and institutional procurement. They are retained for audit/reference only and do not define the current public self-learning roadmap.

### Phase 0 — historical classroom research closure / platform selection
Deliverables:
- [COMPLETED — desk research] PrairieLearn platform/C grader/AI/hints/API/LTI/operations/license: `2026-12-04-prairielearn-fit-gap.md`.
- [COMPLETED — desk research] CodeGrade workflow, C AutoTest, AI assistant and current price comparison: `2026-12-04-platform-first-decision.md`.
- [COMPLETED — desk research] Programiz/Python Tutor/OnlineGDB visualization fit-gap and historical Mermaid candidate security (Memmaid identity pending): `2026-12-04-visualization-fit-gap.md`.
- [COMPLETED — desk research] Judge0 CE vs Piston security/license/operations: `2026-12-04-execution-engine-fit-gap.md`.
- [COMPLETED] User-confirmed public/no-copyright provenance statement, distinct source-version records, source hash and raw corpus extraction workflow: `2026-12-04-content-rights-assessment.md`, `2026-12-04-corpus-ingestion-workflow.md`, `source/SOURCE-MANIFEST.md`.
- [HISTORICAL VERSION A ONLY] Earlier public mirror was encrypted/restricted and not extracted. User-provided Version B was later raw-extracted to 929 numbered markers; see current corpus audit below.
- [COMPLETED — desk research] Learning design/motivation, AI assessment validity, privacy/integrity governance.
- [COMPLETED — pilot design] 12 independent C exercise briefs, common grading contract, platform comparison matrix and acceptance criteria: `2026-12-04-classroom-pilot-protocol.md`.
- [PENDING] Institution-approved CodeGrade Free pilot (if cohort ≤50) and/or PrairieLearn hosted pilot using the original pilot corpus.
- [HISTORICAL CLASSROOM GATE] Uploading student work or graded/private source until institution/privacy/vendor/legal approval; no class or gradebook is in current scope.
- [PENDING] Controlled judge/security/load benchmark on a separate isolated host; no judge installed or tested.
Gate: adopt/extend/build decision must be justified by observed classroom fit, license, security, privacy and total operating cost.

### Phase 1 — classroom vertical slice (first implementation, after approval)
- Teacher creates course/term and roster.
- Teacher publishes one C assignment.
- Student opens task, writes code, runs public sample, submits.
- Isolated judge compiles/runs one test suite.
- Student sees deterministic result.
- Teacher sees submission and can publish grade.
Acceptance: complete end-to-end flow with audit trail, role enforcement, reproducible run and no cross-tenant access.

### Phase 2 — problem bank and classroom workflows
- Import legally cleared first 30 problems.
- Problem tags, prerequisites and difficulty.
- Assignment builder, rubric, deadlines, attempts and grade release.
- Student dashboard and teacher class dashboard.
Acceptance: teacher can reuse a problem version across assignments and term rollover preserves history.

### Phase 3 — quality assessment and AI tutor
- AI learning/debugging assistant with teacher policy.
- Progressive hints and Mermaid diagram rendering.
- Code-quality rubric with line-level evidence.
- Teacher override and model provenance.
Acceptance: hint policy enforced; malformed diagram safely rejected; AI cannot reveal hidden tests; grade changes auditable.

### Phase 4 — learning analytics and integrity review
- Transparent time-on-task estimate.
- Source snapshots and edit metadata.
- Learning profile, concept mastery and review queue.
- Integrity evidence bundle and human review.
Acceptance: no raw keylogging; student notice and contest path; telemetry cannot independently mark misconduct.

### Phase 5 — motivation and adaptive practice
- Skill tree, spaced review, interleaving.
- Next-problem recommendation.
- Optional cohort challenges and meaningful badges.
Acceptance: measure return-to-practice and transfer, not vanity engagement.

### Phase 6 — scale and integration
- LTI 1.3 core launch, NRPS, Deep Linking, AGS.
- Execution quotas, autoscaling and observability.
- Additional languages after C workflow is stable.
Acceptance: LTI conformance/security tests and load tests at target classroom concurrency.

## 15. Quality gates and test strategy

### Functional
- Course/term/section/role workflows.
- Assignment lifecycle and immutable versions.
- Problem import and rights metadata.
- Compile/run/submit/regrade/grade publish.
- Hint level and diagram behavior.
- Student and teacher access boundaries.

### Judge security
- Infinite loop and runaway output.
- Fork/process bomb.
- Memory exhaustion.
- File/disk exhaustion.
- Network access attempt.
- Filesystem traversal and secret probing.
- Compiler exploit surface and malformed source.
- Concurrent tenant isolation.
- Cancellation, timeout and worker crash cleanup.

### Assessment correctness
- Golden reference solutions.
- Boundary and randomized tests.
- Mutation testing to verify hidden tests catch plausible wrong answers.
- Repeatability across pinned environments.
- AI rubric agreement against at least two human graders.
- False-positive/false-negative analysis and teacher override rate.

### Mermaid
- Valid/invalid source.
- XSS-like labels and HTML.
- Directive attempts to change security.
- Huge node/edge payloads.
- Render timeout and failure fallback.
- Diagram matches allowed hint level.
- Diagram source and library version persisted.

### Privacy/integrity
- Consent/notice before event collection.
- Role-based visibility.
- Access audit.
- Retention/deletion/export.
- Student contest and human decision.
- Accessibility/autocomplete/mobile false-positive tests.

## 16. Success metrics

Do not optimize for time spent or raw submissions.

Learning:
- delayed retention and transfer success;
- concept mastery gain;
- successful completion of near-transfer problem after hint;
- reduction in repeated misconception;
- student confidence/autonomy survey.

Teaching:
- grading time per assignment;
- time from submission to actionable feedback;
- teacher override rate and AI disagreement;
- intervention precision (students flagged as stuck who actually benefit from support);
- course completion and late/missing work trends.

Reliability/security:
- judge availability and p95 execution queue latency;
- sandbox failure/timeout rates;
- reproducible result rate;
- incident and cross-tenant leakage count (target zero);
- cost per 1,000 runs.

Integrity:
- false-positive rate and appeal outcomes;
- percentage of cases resolved with transparent evidence;
- never use raw flag count as a success metric.

## 17. Open decisions

1. Is the platform standalone, or a companion to Moodle/Canvas via LTI?
2. What is the first target classroom size and peak simultaneous runs?
3. Is this for one teacher/class first or multi-school SaaS?
4. Which source/license grants rights to the 1,000 exercises?
5. Is the first C standard C11 or C17?
6. Which editor best supports desktop and mobile learners?
7. Does CodeGrade Free or PrairieLearn hosted fit the first course, and what concrete gaps remain for a thin companion?
8. Is execution service self-hosted or managed, given data residency and budget?
9. Which telemetry is essential for teaching, and which should remain disabled?
10. Which teacher rubric criteria are required for the first course?

## 18. Current status

Decided:
- Classroom scope.
- Research & Copy First.
- C as first language.
- Mermaid.js as algorithm diagram renderer (not memory).
- KitControl filesystem is project source of truth.
- Separate academic grade, learning profile and integrity review.
- No raw keylogging or automated misconduct verdict.
- CodeGrade Free is the provisional first pilot candidate for a class ≤50, subject to institutional/privacy approval; PrairieLearn hosted is the alternative for richer question-bank extensibility. No platform selected pending measured pilot.
- Programiz is a visualizer UX reference; Python Tutor is an opt-in external C trace candidate for small synthetic/non-sensitive snippets only; Mermaid is the conceptual diagram layer.
- Judge0/Piston remain candidates, not selected.
- 1,000-exercise corpus: user-confirmed public/no-copyright sharing; canonical file and per-item quality/provenance inventory pending.

Not decided:
- Adopt/extend/build platform.
- Editor and mobile fallback.
- Judge engine.
- Backend framework and deployment topology.
- Target concurrency and class size.
- Content redistribution permission.
- LMS integration scope/timing.

## 19. Research source register

- PrairieLearn question model: https://docs.prairielearn.com/question/overview/
- PrairieLearn manual/AI grading: https://docs.prairielearn.com/manualGrading/
- PrairieLearn architecture concepts: https://docs.prairielearn.com/concepts/
- CodeGrade AI assistant: https://help.codegrade.com/setup-assignment/other-features/ai-assistant
- CodeGrade rubric: https://help.codegrade.com/setup-assignment/build-assignment/setting-up-a-rubric
- CodeGrade assignment settings: https://help.codegrade.com/setup-assignment/build-assignment/general-settings
- CodeGrade C autograding: https://help.codegrade.com/automatic-grading-guides/c/create-your-first-c-assignment
- Programiz C visualizer: https://www.programiz.com/c-programming/online-compiler/
- Python Tutor C/C++ visualizer: https://pythontutor.com/articles/c-cpp-visualizer.html
- Python Tutor AI assistant guide: https://pythontutor.com/for-ai-assistants.html
- OnlineGDB IDE docs: https://docs.onlinegdb.com/IDE/
- JDoodle C compiler: https://www.jdoodle.com/c-online-compiler
- Judge0 API docs: https://ce.judge0.com/docs
- Piston security/license: https://github.com/engineer-man/piston
- Mermaid official guide: https://mermaid.js.org/landing/
- Mermaid security configuration: https://mermaid.js.org/config/schema-docs/config.html
- LTI Advantage procurement and services: https://www.1edtech.org/standards/lti/suggested-lti-advantage-requirements-rfps
- LTI Advantage implementation guide: https://standards.1edtech.org/lti/guides/implementation_guide/implementation-guide
- Retrieval/distributed/interleaved practice classroom meta-analysis (2026): https://link.springer.com/article/10.1007/s10648-026-10225-5
- Debugging interventions systematic review: https://doi.org/10.1145/3690652
- Worked examples and metacognitive scaffolding study: https://journals.sagepub.com/doi/10.1177/07356331231174454
- Public index for the teacher-shared 1,000-exercise corpus (user confirms no copyright restrictions; index is not the canonical source): https://jes.edu.vn/download-1000-bai-tap-lap-trinh-c-c-pdf
- Secondary public resource index linking a candidate copy (not treated as canonical): https://khoahoc.laptrinhcoban.vn/2022/10/tai-lieu-lap-trinh-python-c-scratch.html

---
This is a research and planning artifact. It does not authorize product implementation, importing copyrighted material, collecting telemetry, or deploying untrusted code execution.

---

## Scope supersession — 2026-12-04

The original v2 plan is retained as historical research and contains classroom-first assumptions that are no longer current. The user has changed the scope to a public self-paced code-practice platform for beginner learners aged 12–20, with one administrator (the owner) who can manage all learners and inspect their results. Competitive ranking is retained, guest mode is limited, and initial hosting is one 1-core Docker container for one expected learner. Remove teacher, TA, school, class, roster, course, assignment, gradebook and LTI workflows from the initial product. Reuse relevant research on C execution, problem banks, feedback, AI hints, learning design, visualization and privacy. The canonical current scope is `2026-12-04-public-self-learning-scope-decision.md`.


## Corpus evidence update — 2026-12-04

The user-provided PDF is stored unchanged as `source/1000-bai-tap-lap-trinh-user-provided.pdf` with SHA-256 `aae4106e4aebcebed78004e8d370c01c9b61bfb51ae19e03e8fb56941cf0bcbf`. Its 70-page PDF 1.5 structure is not encrypted. A dependency-free extraction produced 23,480 positioned text blocks and an index of 929 distinct numbered items (1–929), with no gaps or duplicates in the detected left-margin markers. The document label says 1,000; the 71-item difference remains unresolved. Chapter headings 1–8 and 10–13 were detected; no Chapter 9 heading was found. The first page is image-only, and visual review, OCR, attribution/rights-page verification, statement segmentation, and grading validation remain pending.

Treat all 929 entries as `NUMBERED_ITEM_LOCATED`, not normalized or release-ready. See [PDF Extraction Audit](./2026-12-04-pdf-extraction-audit.md), [Corpus Curriculum Map](./2026-12-04-curriculum-map-from-corpus.md), and [Corpus Ingestion Workflow](./2026-12-04-corpus-ingestion-workflow.md).


## Current self-learning decisions — 2026-12-04

- Current scope and priorities: `2026-12-04-public-self-learning-mvp-requirements.md`.
- API/state contract: `2026-12-04-api-and-state-contracts.md`.
- Self-learning competitor patterns: `2026-12-04-self-learning-platform-benchmark.md`; classroom platform-first assessment is historical.
- Corpus evidence: 929 numbered IDs (1–929), 12 explicit C++ operator-overload items, 917 language-unclassified, page 1 image-only, count/Chapter 9/cover/rights issues open.
- Initial C baseline proposal: explicit ISO C17 with pinned compiler image (`2026-12-04-c-toolchain-decision.md`).
- Memmaid is user-specified but package/API identity unresolved; no substitute renderer selected.
- Execution is not validated: no compiler or Docker CLI in the current KitMCP coding workspace, and public C execution remains disabled until sandbox isolation can be demonstrated.


## 15. Current public self-learning roadmap — authoritative

The current delivery sequence is documented in `2026-12-04-self-learning-roadmap-and-gates.md`. In condensed form:

1. **Source validation:** visually verify the user PDF, rights/attribution, 929/1,000 count, missing Chapter 9, C/C++ language per item.
2. **Content proof:** normalize 30 representative items; implement/test 10–12 only after I/O/constraints are approved.
3. **Core learner loop:** catalogue → problem → editor → bounded compile/run → deterministic judge → attempt history → learner progress.
4. **Security and capacity:** prove isolated execution, one-core queue/resource limits, cancellation/cleanup, backup/restore and abuse controls. Public execution remains disabled until the sandbox gate passes.
5. **Continuity and motivation:** guided path plus open practice, mastery evidence, spaced retrieval and a fair opt-in pseudonymous leaderboard.
6. **AI differentiation:** progressive hints, style feedback and Memmaid diagram integration only after the library identity, privacy/data flow, validity and quota gates pass.
7. **Public beta:** legal/child-safety, data export/deletion, admin recovery, incident response and observability.

Current detailed scope and acceptance requirements: `2026-12-04-public-self-learning-mvp-requirements.md`; current API/state model: `2026-12-04-api-and-state-contracts.md`.
