# PrairieLearn Fit-Gap Report — P0-R1

- Research date: 2026-12-04 ICT
- Status: RESEARCH ONLY; no implementation or platform selection authorized
- Scope: Classroom programming platform, initial language C
- Method: Official PrairieLearn documentation and public CodeGrade documentation/site
- Evidence note: This is a documentation review, not a live product trial or security audit. Runtime behavior, actual concurrency, UX quality, institutional contracts and product configuration still require a controlled pilot.

## 1. Executive conclusion

PrairieLearn is a strong **open-source classroom platform candidate** for the course/term/question/assessment/gradebook backbone and C autograding. The fit is materially stronger than a conventional online compiler: it has reusable questions, term-specific course instances, granular staff/student-data permissions, Git-backed content, C/C++ autograding, browser-based VS Code workspaces, isolated external graders, manual rubrics, and rubric-based AI grading.

It is not a drop-in implementation of the entire proposed product. The most important gaps are:

1. No native conversational student AI tutor was verified in the reviewed documentation. PrairieLearn has static progressive hints and AI grading; these are not the same as a student-facing tutor.
2. Mastery/retention analytics, time-on-task modeling and the planned transparent integrity evidence workflow are not shown as a ready-made feature set.
3. Performance optimization grading is not a first-class benchmark workflow in the reviewed C grader docs. It would need carefully controlled workloads and a separate deterministic measurement design.
4. Production self-hosting has significant operational obligations. At higher concurrency, PrairieLearn calls for Redis and independently operated grader/workspace host fleets; its production guide explicitly says backups and high availability are not covered.
5. Identity is a notable self-hosting constraint: Google OAuth 2 is the documented self-host authentication method. SAML and Azure authentication are enterprise features; LTI 1.3 is an LMS interoperability integration, not a standalone authentication method.
6. Its API is documented as limited and instructor-oriented, focused on assessments, assessment instances, submissions, logs and gradebook. It should not be assumed to provide a broad public event/telemetry API.
7. Community Edition is AGPL-3.0 (with other portions/components under distinct licenses); Enterprise Edition code has separate terms. Any modification and network-service use needs license review.

**Fit-gap conclusion:** PrairieLearn remains a strong platform architecture candidate, especially for Git-backed reusable/generated questions and configurable C grading. The later consolidated platform-first decision now proposes CodeGrade Free as the first pilot for a cohort up to 50 (subject to institutional/privacy approval), with PrairieLearn hosted as the alternative where richer question-bank behavior is needed. See 2026-12-04-platform-first-decision.md. Do not fork or build a bespoke platform before measured pilots.

## 2. Requirement-by-requirement fit

| Product requirement | PrairieLearn evidence | Fit | What remains |
|---|---|---|---|
| Classroom/course and term management | Course-wide content and staff are separate from course-instance offerings, student roster, assessments and gradebook | Strong | Validate target institution's enrollment and section model |
| Problem bank and reusable C exercises | Course question bank; questions use metadata, HTML and optional server-side generation/grading code; question preferences allow reuse with varying settings | Strong | Import format, tags, concept prerequisites and Vietnamese content authoring |
| Teacher / TA role separation | Content permissions and student-data permissions are separate and independently assignable | Strong | Map product roles to institution policy and section boundaries |
| C editor / compile / run | `pl-file-editor`, external grader, C/C++ autograder, and optional VS Code C/C++ workspace | Strong | Run an end-to-end student UX trial; determine which mode is simplest for beginner assignments |
| Automated correctness tests | Compile, stdin/stdout, custom checks, Check unit-test framework, multi-file projects, symbol restrictions and time/output limits | Strong | Build test quality/versioning and hidden-test authoring operations |
| Memory safety teaching feedback | C grader supports AddressSanitizer for use-after-free, stack/heap/global out-of-bounds and leaks | Strong | Confirm sanitizer diagnostics are student-readable; design curriculum use |
| Teacher grading and style rubric | Manual grading, structured rubric items, and mixed auto/manual points | Strong | Create a consistent C clean-code rubric and calibration set |
| AI code/style grading | AI grading can receive source files, apply rubric, return item-level choices/explanation; human can review/override and compare agreement | Strong with guardrails | Calibrate against double-human labels; verify language, fairness, cost and provider data terms |
| Progressive hints | `pl-hidden-hints` reveals static hints after a configured count of valid submissions for the current variant | Partial | Not conversational; hint open/usage telemetry and learner-specific adaptation not verified |
| Conversational AI tutor | No student-facing chat tutor feature was verified in the reviewed docs | Gap | Integrate separate tutor service or build a question extension; define hint-level policy and logs |
| Mermaid diagrams | Arbitrary HTML/JS questions provide an extension surface, but native Mermaid integration was not identified | Gap / custom extension | Mermaid renderer, source validation, safe security configuration, diagram evaluation |
| Progress / concept mastery / retention | Gradebook and assessment/submission data are available | Partial | Learning-event schema, concept model, spaced review, retention/transfer evidence |
| Integrity / typing/edit telemetry | Assessment instance event log exists; no ready-made transparent typing mastery or full source-edit telemetry feature was verified | Gap | Design minimal privacy-preserving events; no raw keylogging or automated cheating verdict |
| Performance / optimization grade | Compiler flags and run checks exist; no built-in benchmark suite was verified | Gap / custom | Pin environment, repeated trials, median/spread, fixed workload, baseline and noise checks |
| LMS integration | LTI 1.3 with AGS score/lineitem and NRPS context-membership scopes documented; current instructor guide is primarily Canvas-oriented | Partial-to-strong | Validate target LMS, placements, roster sync and grade passback in real institution |
| Data/API integration | Limited instructor API covers course instance, gradebook, assessments, assessment instances, submissions, logs and sync | Partial | Do not depend on it for a broad event pipeline; inspect internal extension APIs only if adopting |
| Self-host / customization | Public CE can be self-hosted; Docker-based deployment documented | Conditional | Operations, identity, backup/HA and license costs must be assessed |

## 3. Architecture observations worth copying

### 3.1 Domain model

PrairieLearn's split is particularly useful:

- **Course**: long-lived shared identity, question bank, shared configuration and course staff.
- **Course instance**: one offering/term with students, assessments, gradebook, dates and LMS links.
- **Assessment**: a homework/exam grouping and its access/attempt policy.
- **Question**: reusable unit with metadata, HTML UI, inputs, optional server code and a grading strategy.
- **Submission / instance question**: concrete student interaction and grading result.

This avoids copying course content for each new semester. A course instance can be copied while keeping the reusable question collection independent. Reuse this separation in the product domain model whether PrairieLearn is adopted or not.

### 3.2 Permission model

Course content access and student-data access are distinct axes:

- Content roles include previewer, viewer, editor and owner.
- Student data roles include none, viewer and editor.
- A TA can be given grading/student-data authority without being given course-content edit access.

This is a strong least-privilege pattern for the planned teacher / TA workflows. Test access at course and course-instance boundaries, not only at route level.

### 3.3 Content source of truth

Course configuration and content live in a Git repository. The official workflow supports local edits, branches, pull requests, code review, CI checks and syncing a configured branch to the course instance. The product content should likewise have immutable problem versions and reviewable changes. Important operational caveat: each PrairieLearn course is configured to sync from one branch; it does not automatically follow whatever branch GitHub marks as default.

### 3.4 C execution design

PrairieLearn provides a maintained `prairielearn/grader-c` image. The question uses `pl-file-editor` or `pl-file-upload`; its grader compiles with GCC by default (Clang can be selected), runs code, and returns test details.

The C grader supports:
- compilation checks and configurable GCC/G++ flags;
- test inputs and expected output;
- custom test messages, points and output/time controls;
- multi-file projects and instructor-provided test code;
- rejection of selected symbols such as `system`, `vfork`, `clone` and related process-spawn functions;
- Check-framework unit tests for function-level contracts;
- AddressSanitizer checks for memory safety.

This is strong evidence that a custom C-judge should not be built before testing the existing grader. A controlled pilot should compare beginner console programs and function-level exercises. It should confirm how stdin, output normalization, compiler diagnostics, warnings, timeout, memory caps and sanitizer traces look to students.

### 3.5 Editor / workspace choices

There are two distinct product paths:
- lightweight file editor in a question, appropriate for small single-file C exercises;
- persistent workspace with a VS Code image for C/C++, which is more capable but materially more expensive to operate.

PrairieLearn's maintained C/C++ workspace image uses VS Code and GCC/G++. Workspaces can be attached to external grading, and only files listed through `gradedFiles` are copied into the submission for grading. Networking is disabled by default; it can be enabled per workspace, but the docs discourage it for exams. Workspace containers are run by a separate workspace-host fleet.

**MVP recommendation:** begin the controlled trial with the file editor and external grader. Test the VS Code workspace only when the exercise needs multi-file projects, terminal interaction or debugging. Avoid allocating persistent IDE workspaces to every beginner problem by default.

## 4. AI grading, hint policy and analytics

### 4.1 AI grading is not AI tutoring

PrairieLearn AI grading is a teacher workflow for manually graded questions. It can use submitted source code and explanations, apply a structured rubric, produce item-level grading plus an explanation, and expose the prompt used. Instructors can review, change or override the AI grade. AI/human agreement is shown after both grades exist.

It is therefore a plausible component for the proposed code-quality/style review, but it should remain a **secondary assessment channel**. Program output and hidden tests should be graded deterministically; AI must not decide correctness when a test can decide it.

### 4.2 Provider and privacy details

Documented AI grading options include PrairieLearn-managed credits or custom API keys for OpenAI, Anthropic, Google and one OpenAI-compatible provider per course instance. The managed-credit path has a 20% infrastructure fee on top of provider costs. API keys are documented as encrypted at rest.

PrairieLearn states that student name, email and UIN are not sent to LLM providers when absent from the content/submission, and that submissions are not used for model training when PrairieLearn-managed credits are used. This assurance does not automatically apply to a custom endpoint: provider terms, retention and data use must be reviewed separately. The grader reads saved files collected for grading, not the live workspace.

The documentation recommends first grading a small batch (5–10 examples) and refining the rubric when systematic problems appear. It explicitly warns about bias such as rewarding polished English or familiar solution styles when these are not rubric criteria.

### 4.3 Progressive static hints

`pl-hidden-hints` supports staged hints that are revealed after a configurable number of valid submissions on the current variant. The counter resets for a new variant. A question preference can also enable hints for practice and disable them for exams.

This is a useful static hint policy to copy. It is not equivalent to the product's proposed AI tutor, and it does not establish student-level dialogue, semantic hint depth, hint cost, or hint-use analytics.

Recommended hint policy:
- keep hints available as learning support, not a punitive deduction from the academic grade;
- separately record hint level and whether the student subsequently solves a transfer task independently;
- use progressive hints that move from concept reminder → decomposition → algorithm outline → pseudocode;
- reserve full solution disclosure for explicit teacher-enabled modes.

### 4.4 Analytics and integrity

The instructor API exposes gradebook data, assessments, assessment instances, submissions and an assessment-instance event log. It is explicitly described as a limited instructor API. It should not be mistaken for a fully general student event stream.

PrairieLearn's existing data may cover assessment outcomes, but the following remain new design work:
- concept mastery and prerequisite graph;
- delayed retention and transfer;
- reliable time-on-task estimation;
- AI hint-use and post-hint independence;
- privacy-preserving editing/process indicators.

Do not collect raw keystrokes, clipboard contents or unrelated application/device activity. A paste event, long pause, quick solve or tab change is not proof of cheating. Integrity remains a review case with evidence and a human decision.

## 5. Operations, identity, integration and license

### 5.1 Self-hosting and scaling

The production guide says a single PrairieLearn server may suit tens or hundreds of total users. Hundreds or thousands of simultaneous users may require horizontal scaling and Redis. External graders and workspaces require their own infrastructure; the guide suggests separate fleets that can autoscale and replace unhealthy hosts.

The same guide says its production documentation does not cover critical concerns such as database backup and high availability, and that self-hosted support/operations are difficult. This makes self-hosting a strategic commitment, not a low-effort deployment choice.

At current project planning stage, record the following as mandatory platform acceptance work:
- backup and restore drills for the database and course repositories;
- queue saturation, worker replacement and retry tests;
- isolation and resource-cap testing on untrusted C code;
- upgrade/migration rollback plan;
- cost tests for persistent VS Code workspace use;
- availability target, monitoring and incident ownership.

### 5.2 Authentication caveat

The current self-host documentation names Google OAuth 2 as the supported self-host auth method. SAML and Azure authentication are described as enterprise-only features. LTI 1.3 is supported for LMS interoperability but is not itself a replacement standalone login system.

This may be a blocker if the target classroom requires Microsoft Entra ID, Google Workspace SSO, local accounts, or Vietnamese school identity providers. Verify the target institution before platform selection.

### 5.3 LTI status

The institution-level LTI 1.3 configuration describes identity claims, course context/roles and asynchronous assessment/score/roster exchange. The docs name AGS score/lineitem and NRPS context membership scopes. A separate instructor guide says the documented integration is primarily designed for Canvas and support for other LMS platforms is planned. Confirm the actual target LMS and required placements before assuming portability.

### 5.4 License

The PrairieLearn repository identifies Community Edition as AGPL-3.0, Enterprise Edition under separate terms, client-side JavaScript as AGPL, and third-party dependencies under their own licenses. If the platform is modified and offered as a network service, AGPL obligations can matter even without distributing a conventional binary. Obtain a proper license review before adopting or extending the source. This report is not legal advice.

## 6. CodeGrade comparison

CodeGrade looks more complete as a commercial classroom workflow product and should be treated as a realistic pilot alternative, not just a UI inspiration:

- Vendor site advertises an IDE, terminal, AutoTest, AI assistant and LMS integrations in one environment; it currently advertises a free tier for up to 50 students.
- Official C assignment guide describes GCC installation, compile tests, I/O tests and Semgrep code-structure tests.
- Its assignment workflow includes discrete/continuous rubrics, inline feedback, general feedback, grade publication, analytics and exports.
- The documented AI assistant has Learning, Feedback and Coding modes. Teachers can configure assistants, model, prompt and content guardrails, and teachers/students can review conversation history. The documentation marks the AI Assistant as Beta.
- Plagiarism analysis compares source submissions and attempts to account for reordered structures and renamed variables.

Comparison:

| Dimension | PrairieLearn | CodeGrade |
|---|---|---|
| Product posture | Open-source / self-host possible; hosted option also exists | Commercial hosted classroom product |
| Course/term/question model | Strong, highly configurable | Full classroom assignment/course workflow |
| Git-backed question authoring | Strong; Git is a core content workflow | Not established as equivalent in reviewed docs |
| C automatic grading | Strong built-in C/C++ grader | Strong AutoTest guides for C/C++ |
| IDE/workspace | file editor plus VS Code C/C++ workspace | IDE + terminal on assignment screen |
| Teacher grading | Auto + manual + structured rubrics | Auto + manual + rubrics + inline feedback |
| AI grading | Structured rubric-based submission grading | AI assistants for learning, feedback and coding; assistant feature documented as Beta |
| AI tutor | Not verified as native conversational tutor | Learning Assistant is designed not to give direct code answers; configurable guardrails |
| Analytics | Gradebook, assessment results, limited API | Assignment/course analytics and export |
| Plagiarism | Not established as native in reviewed scope | Built-in source similarity tool documented |
| Customization | High, but demands engineering and AGPL/license review | Vendor product; confirm API, configuration and institutional contract |
| Operational burden | Significant when self-hosting graders and workspaces | Primarily vendor-managed; validate terms, data controls and service limits |
| Price | Self-host infra + engineering; hosted pricing requires vendor inquiry | Official site currently advertises free up to 50 students; verify terms and limits |

**Decision framing:** if the initial cohort is small and the teaching workflow fits, run CodeGrade first as a low-cost product validation path. If deeper C question behavior, Git-native versioning, self-host control and extensibility dominate, run a PrairieLearn pilot. A custom thin companion remains an option only after both pilots expose concrete gaps.

## 7. Proposed PrairieLearn pilot (research only; no deployment performed)

A meaningful pilot should not start with importing 1,000 exercises. Select 12–20 representative exercises:
- 4 beginner console problems (input/output, branches, loops);
- 3 array/string problems;
- 3 functions and recursion problems;
- 2 pointer / memory management tasks;
- 2 multi-file or data-structure tasks;
- 2 performance-sensitive tasks, if the curriculum actually grades optimization.

For each, create:
- metadata and concept tags;
- public examples;
- deterministic hidden edge cases;
- golden reference solution;
- compile/runtime failure cases;
- rubric for clean code where objectively observable;
- optional progressive hints;
- rights/provenance metadata before importing content.

Test both editor paths: file editor and VS Code workspace. Include student, teacher, grader and TA roles. Test grading override, grade release, term rollover, assignment clone and version stability.

Measure:
- first-time student setup time;
- compile/run/submit latency;
- grader queue delay under a class-sized burst;
- failure diagnostics quality;
- accessibility and mobile fallback;
- workspace CPU/RAM/time/cost;
- grader isolation and resource limits;
- TA grading time and AI/human agreement;
- ease of authoring and reviewing a question via Git.

Do not test at production scale on the constrained KitControl host. Use a separate disposable environment only after disk and infrastructure constraints are explicitly resolved.

## 8. Decisions and open questions

### Recommended decisions now
1. Keep PrairieLearn as the primary platform candidate, not yet the selected foundation.
2. Treat CodeGrade as an immediate commercial pilot candidate if the cohort is within its announced free tier and institutional terms pass review.
3. Prefer file-editor + external C grader for the first beginner exercises; use VS Code workspaces only for problems that need them.
4. Use PrairieLearn's auto/manual mixed grading model and rubric workflow as a blueprint.
5. Keep AI grading separate from deterministic correctness and require teacher review.
6. Reuse static progressive hint concepts, but plan AI tutoring as a separate service or extension.
7. Keep all problem content in a rights-cleared, versioned bank, not embedded as ad hoc course-only files.
8. Keep process telemetry privacy-preserving and minimal.

### Blocking questions for eventual selection
- Is the target platform standalone or a companion inside Canvas/Moodle/other LMS?
- Does the target institution require Entra ID, Google Workspace, SAML, or local credentials?
- What is the expected class concurrency and course count?
- Is self-hosting mandatory because of data residency or cost?
- Can the product comply with AGPL-3.0 for any source modifications?
- Is CodeGrade acceptable as a vendor-hosted system for student source code?
- Which features are grade-bearing versus formative only?
- Does the institution explicitly authorize AI processing of student code?

## 9. Sources reviewed

### PrairieLearn official documentation
- [Overview](https://docs.prairielearn.com/)
- [Question model](https://docs.prairielearn.com/question/overview/)
- [Getting started / course and course-instance model](https://docs.prairielearn.com/getting-started/)
- [Course staff permissions](https://docs.prairielearn.com/course/)
- [Course content Git sync](https://docs.prairielearn.com/sync/)
- [C/C++ autograder](https://docs.prairielearn.com/c-grader/)
- [External grading architecture](https://docs.prairielearn.com/externalGrading/)
- [Workspaces](https://docs.prairielearn.com/workspaces/)
- [Manual grading and rubrics](https://docs.prairielearn.com/manualGrading/)
- [AI grading](https://docs.prairielearn.com/aiGrading/)
- [Progressive hints](https://docs.prairielearn.com/elements/pl-hidden-hints/)
- [Question preferences](https://docs.prairielearn.com/question/preferences/)
- [Instructor API](https://docs.prairielearn.com/api/)
- [Production deployment](https://docs.prairielearn.com/running-in-production/setup/)
- [Authentication](https://docs.prairielearn.com/running-in-production/authentication/)
- [LTI 1.3](https://docs.prairielearn.com/lti13/)
- [Community / Enterprise license](https://github.com/PrairieLearn/PrairieLearn/blob/master/LICENSE)

### CodeGrade official documentation and product pages
- [Product](https://www.codegrade.com/)
- [C assignment guide](https://help.codegrade.com/automatic-grading-guides/c/create-your-first-c-assignment)
- [AI assistant](https://help.codegrade.com/setup-assignment/other-features/ai-assistant)
- [Rubrics](https://help.codegrade.com/setup-assignment/build-assignment/setting-up-a-rubric)
- [Inline feedback](https://help.codegrade.com/setup-assignment/grade-your-assignment/grading-and-giving-feedback)
- [Analytics](https://help.codegrade.com/setup-assignment/analyze-your-assignment/viewing-analytics)
- [Plagiarism detection](https://help.codegrade.com/setup-assignment/analyze-your-assignment/checking-for-plagiarism)

---
This report records research observations and recommendations only. No product repository, source code, deployment, course, student data, board issue, worker claim, lease or runtime was changed.
