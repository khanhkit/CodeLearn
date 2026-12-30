# Historical Platform-First Decision — Classroom Pilot (Superseded)

- Research date: 2026-12-04 ICT
- Status: HISTORICAL CLASSROOM-ONLY RESEARCH; not current product strategy
- Product scope at time of research: classroom C programming practice platform; current public self-learning scope is documented elsewhere
- Research method: current official vendor pricing, feature and security pages, plus prior fit-gap reports
- Critical assumptions still unknown: actual class size, school/LMS, jurisdiction, age range, student-data location, institutional procurement rules and whether standalone access is acceptable.

## Scope supersession notice

This CodeGrade/PrairieLearn comparison was produced for a classroom/LMS product. The current user-confirmed product is public self-paced code practice for individuals aged 12–20, with one owner-admin. Do not apply its CodeGrade/PrairieLearn vendor pilot recommendation to the current product. Retain only technical findings that remain relevant (C grading, problem versioning, test hiding, sandbox risks and privacy diligence). For current product direction, see `2026-12-04-self-learning-platform-benchmark.md` and `2026-12-04-public-self-learning-mvp-requirements.md`.

## 1. Historical classroom recommendation

**Do not build a standalone Code Practice Platform yet. Run a copy-first product pilot.**

For a single class of up to 50 students, the current strongest low-cost pilot candidate is **CodeGrade Free**:
- $0, no credit card, no trial expiry, up to 50 students per course;
- browser-based editor;
- drag-and-drop autograding;
- inline feedback and rubrics;
- GitHub integration;
- C assignment guide with GCC compilation, I/O tests and Semgrep structure checks.

This makes it possible to validate the teacher/student workflow and whether immediate C feedback changes practice behavior without building an editor, assignment UI, rubric engine or judge. Limitations of the free tier include no published LMS integration, AI add-on, terminal or Jupyter; confirm exact account plan entitlements in a live product walkthrough.

**PrairieLearn should remain the alternative platform candidate**, especially where the course needs Git-backed reusable question banks, random/generated question variants, flexible server-side grading, course-instance separation and deeper custom question behavior. Hosted PrairieLearn pricing currently states:
- Free for instructors and courses with up to 20 students in each term;
- courses above 20 can arrange a free one-term trial;
- Basic: $8 per student per course;
- Premium: $16 per student per course;
- code autograding and workspaces are Premium features;
- self-hosting is possible but has no support from the hosted provider, and production operations are the institution's responsibility.

**Do not create a custom platform until both pilots produce a fit-gap with evidence.** If there are unique requirements after that, the preferred custom path is a thin companion that integrates with the selected classroom platform, not a replacement LMS/editor/gradebook/judge.

## 2. Current published pricing comparison

Prices are transcribed from vendor pages as observed 2026-12-04. The vendors display a dollar sign but the final currency, tax, institution pricing and contract terms should be confirmed directly.

| Option | Published price | Practical scope / key caveat |
|---|---:|---|
| CodeGrade Free | $0; up to 50 students per course | Editor, autograding, inline feedback/rubrics, GitHub integration and community support; no credit card/trial expiry |
| CodeGrade Starter | $24 per student per course | Unlimited students, advanced autograding, personal onboarding/support |
| CodeGrade Advanced | $39 per student per course | Starter plus LMS integration, terminal, Jupyter, coding quizzes and course setup assistance |
| CodeGrade AI add-on | +$15 per student per course | Claude-powered assistant, model choice, prompt/guardrails, conversation review; available with Starter/Advanced |
| PrairieLearn Free | $0 up to 20 students per course instance/term | Full platform for that cohort size; no limit on number of terms |
| PrairieLearn Basic | $8 per student per course | Paid hosted plan; code autograding and workspaces are not included in Basic |
| PrairieLearn Premium | $16 per student per course | Hosted code autograding and workspaces; LMS/SSO availability should be confirmed from the live plan matrix / vendor |
| PrairieLearn self-hosted | Software is open source; infrastructure and operations are additional | No operational support from PrairieLearn for self-hosted installs; AGPL-3.0 review and own backup/HA/scale/security plan |

### Indicative course totals

Assuming one course, a single billing cycle/course term, and the price displayed on vendor pages:

| Students | CodeGrade Free | CodeGrade Starter | CodeGrade Advanced | PrairieLearn Basic | PrairieLearn Premium |
|---:|---:|---:|---:|---:|---:|
| 20 | $0 | $480 | $780 | $0 | $0 |
| 30 | $0 | $720 | $1,170 | $240 | $480 |
| 50 | $0 | $1,200 | $1,950 | $400 | $800 |
| 100 | — | $2,400 | $3,900 | $800 | $1,600 |

These are simple arithmetic illustrations, not quotes. CodeGrade Free is limited to 50. PrairieLearn's first-20-free rule does not apply once a course exceeds 20; vendor FAQ says every student is charged in an oversized course. The table does not include CodeGrade AI add-on (add $15 × enrolled students), tax, institution discounts, currency conversion or other negotiated services. Confirm billing cadence and currency before procurement.

## 3. Feature and fit comparison

| Requirement | CodeGrade | PrairieLearn hosted | Custom thin companion |
|---|---|---|---|
| Student browser editor | Yes | File editor; optional workspace | Reuse existing platform editor |
| C compilation/autograding | GCC C guide, compile + I/O + Semgrep structure tests | Maintained C/C++ autograder, GCC/Clang, I/O, unit tests, multi-file | Use selected platform judge; do not build judge first |
| Instant iterative feedback | AutoTest/inline feedback; unlimited resubmission by default where assignment permits | Immediate feedback and repeated attempts; teacher controls assessment | Add only a missing personalized learning layer |
| Question bank/versioning | Copy assignment; GitHub integration | Strong Git-backed reusable course question model | Keep content in platform Git/version model |
| Random/generated variants | Not yet established as comparable to PrairieLearn question parameters | Strong server-side question generation and variants | Only if a validated gap remains |
| Teacher/TA grading | Rubrics, inline comments, analytics, collaboration features | Auto/manual rubrics, gradebook, course-instance permissions | Integrate, do not recreate |
| AI student tutor | Learning/Feedback/Coding assistants, currently documented as Beta; paid add-on | AI rubric grader, not same as student tutor | Custom tutor only after privacy/cost/pedagogy validation |
| AI style grading | AI Feedback assistant; details require live verification | Rubric-based AI grading with teacher review/override | Use a separate advisory reviewer, not final authority |
| Execution terminal | Advanced plan | VS Code workspace option | Later only |
| Mermaid | Not verified as built-in | Can be added in question HTML/client extension | Small renderer integration if needed |
| Actual C trace | Not verified as built-in | Not verified as built-in | Link/iframe Python Tutor for opt-in synthetic/small code after data review |
| LMS integration | Advanced/Institutional | Hosted paid plans include LMS/SSO options; confirm | LTI companion only if institution requires |
| Self-host/data control | Vendor hosted | Community Edition can be self-hosted; operational complexity/AGPL | Custom operation burden remains |
| Vendor operational assurance | Trust Center lists ISO 27001:2022, GDPR, FERPA; AWS regions Ireland/Germany visible | Hosted plan operated by PrairieLearn; security/scale/upgrades provided | Team owns the entire operational and compliance stack |

## 4. Three architecture paths

### Path A — Adopt CodeGrade as the classroom system (first pilot)

Best when:
- one cohort is 50 students or fewer;
- school accepts vendor-hosted service;
- no LMS integration is immediately required;
- the priority is testing browser C coding, test feedback, rubrics and teacher workflows;
- students/instructors can use the external platform without a custom sign-on integration.

Advantages:
- lowest first-pilot cost (currently published Free plan);
- no app server, database, worker fleet or judge to operate;
- real C assignment workflow exists;
- frees product effort for learning outcomes and content quality.

Gaps:
- free tier has feature limits; AI assistant and LMS are paid add-ons/tiers;
- no evidence yet of Mermaid, actual trace, adaptive mastery graph or custom telemetry;
- AI assistant is documented as Beta;
- data processing / AI provider / region / school approval must be confirmed, especially for Vietnam/Singapore and minors.

**Disposition:** recommended first live product pilot if institutional/legal review approves.

### Path B — Adopt PrairieLearn hosted

Best when:
- reusable, randomized or server-generated question banks are important;
- C autograding and course question customization are central;
- Git-native content authoring/review is desired;
- cohort is above 50 or CodeGrade's workflow is too restrictive;
- hosted operational responsibility is preferred over self-host.

Advantages:
- a stronger question-bank and assessment architecture;
- C/C++ grading and browser file editor/workspaces;
- hosted provider handles platform operations, upgrades, security and scaling;
- Premium pricing gives a published baseline for code autograding/workspaces.

Gaps:
- no conversational student AI tutor was verified as a native platform feature;
- self-hosting remains non-trivial and unsupported operationally by the hosted provider;
- question content/AI/hint/analytics work still needs product-specific extension and evaluation;
- hosted privacy, region and contractual fit must be checked.

**Disposition:** keep as an alternative pilot and likely best foundation if deeper question model extensibility is decisive.

### Path C — Build a thin companion, not a new platform

Best when validated pilots demonstrate a small number of product-specific needs that existing platforms cannot meet, for example:
- adaptive mastery/prerequisite dashboard across assignments;
- independent learning profile and spaced practice;
- Mermaid diagram hint layer with strict rendering safety;
- contestable AI code-quality review;
- privacy-governed learning analytics;
- integration of multiple execution/trace providers.

Boundary:
- keep course roster, assignment lifecycle, submissions, gradebook and ordinary C judging in the selected platform;
- use LTI/API or supported extension points for identity/context/grades, with provider-specific adapters;
- persist only additional learning evidence that cannot be represented by the platform;
- do not mirror student/source data unnecessarily;
- no second editor, judge, gradebook or course manager unless pilot evidence proves it is necessary.

**Disposition:** preferred long-term custom strategy only after Path A/B pilot and an institution-approved privacy model.

## 5. Recommended decision sequence

1. **Choose a small pilot cohort and owner.** The target class size, school/institution, student age group and LMS are prerequisites for the platform decision.
2. **Check institutional approval and data-flow.** Review vendor terms, DPA, subprocessors, AI provider, region, retention/deletion, student notices and cross-border implications before student code is uploaded.
3. **Start with CodeGrade Free if the cohort is ≤50 and the institution accepts it.** Build a 10–12 exercise test set from independently authored or individually rights-cleared C problems. No AI add-on initially.
4. **Use the same exercise subset to inspect PrairieLearn hosted demo and course/question model.** If question generation, course authoring, grading or role boundaries are materially better for the target class, test a PrairieLearn hosted trial.
5. **Compare outcomes, not feature count:** student onboarding time, edit/run/submit flow, C compiler diagnostics, feedback quality, TA setup/grading time, accessibility, student return-to-practice, teacher visibility, export/data portability and vendor support.
6. **Only then make keep/adopt/extend/build decision.** If core workflows are covered, stop; if there are gaps, classify as native configuration, supported extension, companion service or true build gap.

## 6. Minimum non-production pilot matrix

Use 10–12 teacher-reviewed tasks selected from the user-confirmed public/no-copyright 1,000-exercise corpus, plus optional original transfer tasks. See 2026-12-04-content-rights-assessment.md:
- 2 input/output and expressions;
- 2 conditions/loops;
- 2 arrays/strings;
- 2 functions/recursion;
- 2 pointers/memory;
- 1 file or multi-file problem only where a platform supports it;
- 1 transfer/problem-solving challenge.

For each platform, test:
- teacher creates assignment and test cases from scratch;
- student opens editor, compiles/submits and reads diagnostics;
- student resubmits after correction;
- test failure messages do not disclose hidden tests;
- rubric score, inline feedback and manual override;
- TA role permissions and access to student data;
- course duplication/term rollover and question versioning;
- export source/submissions/grades for institution's records;
- accessibility, mobile use and Vietnamese text;
- AI off by default; if later tested, use only synthetic data and formative feedback;
- Mermaid and Python Tutor external link only with synthetic examples;
- measured teacher setup time and student completion friction.

Do not use real student identifiers or live student submissions until the school/vendor privacy agreement and legal review are complete.

## 7. Procurement / privacy gate

CodeGrade vendor pages currently state that it is ISO 27001 certified, GDPR/FERPA aligned, and that AWS hosting subprocessors are located in Ireland and Germany. Its price page states course data, code and submissions belong to the customer, and that it can help with institutional privacy/security assessments.

These are vendor statements, not an independent determination of compliance with Vietnam Law 91/2025 and Decree 356/2025, Singapore PDPA or a particular school's procurement requirements. Before adoption:
- retrieve Trust Center evidence, current DPA and actual subprocessor list;
- confirm AI add-on uses, provider(s), prompts/logs, data location and retention;
- identify whether student code or course content is used for model training;
- confirm deletion/export at contract end;
- confirm support access controls, incident response, breach notice and audit evidence;
- determine whether data transfer to EU or other regions is legally acceptable to the institution.

PrairieLearn hosted service should be assessed on the same questions. Do not assume that being an open-source product or being hosted by an education-focused company automatically resolves privacy obligations.

## 8. Historical classroom decisions (superseded)

- **No standalone platform build authorized.**
- **CodeGrade Free is the provisional first pilot candidate for a ≤50-student course**, conditional on school/privacy approval and successful C workflow trial.
- **PrairieLearn hosted is the alternative pilot candidate** where rich question-bank extensibility and C autograding/workspaces justify its paid plan.
- **Self-host PrairieLearn is not the initial recommendation** given operational support, backup/HA, identity, sandbox-host and AGPL responsibilities.
- **A thin companion is the only custom path currently justified**, and only after a pilot demonstrates gaps.
- **The 1,000-exercise corpus is user-confirmed as publicly shared by the teacher without copyright restrictions.** A candidate PDF has been downloaded and hashed; AES-128/P=-1340 flags disallow copy/extraction while allowing accessibility extraction. Use it as the seed corpus with attribution, but obtain an accessible/unprotected or authorized export before normalization; do not bypass the PDF permissions.
- **No AI grade-bearing assessment or behavioral integrity score** until separate validity and legal gates pass.
- **No Mermaid/trace/debugger custom engine** beyond a small Mermaid renderer until the visualization pilot demonstrates a gap.
- **No product repo, issue, worker, deployment or runtime has been created or changed.**

## 9. Sources reviewed

### CodeGrade
- [Pricing and plans](https://www.codegrade.com/pricing) — current published Free/Starter/Advanced/AI add-on pricing and feature boundaries.
- [Free autograder](https://www.codegrade.com/landing/free) — up to 50 students, editor, autograder, inline feedback and rubric claims.
- [Trust Center](https://security.codegrade.com/) — ISO 27001:2022, GDPR, FERPA, AWS Ireland/Germany hosting subprocessor listing.
- [C automatic grading guide](https://help.codegrade.com/automatic-grading-guides/c/create-your-first-c-assignment) — GCC compile, I/O tests and Semgrep code structure tests.
- [AI Assistant guide](https://help.codegrade.com/setup-assignment/other-features/ai-assistant) — Learning, Feedback and Coding assistants; Beta; teacher controls and conversation review.
- [GDPR page](https://www.codegrade.com/company/gdpr) — vendor statement about EU storage and ISO certification.
- [Terms and Conditions](https://www.codegrade.com/company/terms-and-conditions) — LMS data categories, submissions, feedback and log handling.

### PrairieLearn
- [Hosted pricing](https://www.prairielearn.com/pricing) — Free (20 students), Basic $8, Premium $16 per student/course, one-term trial above free threshold, feature matrix.
- [About PrairieLearn](https://www.prairielearn.com/about) — managed hosted operations/security/upgrades/support vs self-hosting.
- [Production deployment](https://docs.prairielearn.com/running-in-production/setup/) — deployment, scaling, grader/workspace fleets, backup/HA limitations and support caveats.
- [Course request](https://docs.prairielearn.com/requestCourse/) — access to course space and dedicated GitHub content repository.

### Institutional privacy guidance
- [US Department of Education — use of online tools and FERPA](https://studentprivacy.ed.gov/faq/i-want-use-online-tool-or-application-part-my-course-however-i-am-worried-it-violation-ferpa) — school approval and direct-control conditions; applicability only in relevant US contexts.
- [Prior Privacy & Integrity Governance report](./2026-12-04-privacy-integrity-governance.md) — Vietnam/Singapore data protection and platform data-flow issues.

---
This report is a desk-research decision proposal only. No CodeGrade/PrairieLearn account, test course, contract or student record was created, and no vendor service was accessed using student data.

---

## Scope supersession — 2026-12-04

This report was researched for a classroom/LMS procurement decision. The user has since changed the product to a public, self-paced code-practice platform with one administrator (the owner) and individual learners. CodeGrade Free/PrairieLearn hosted are no longer default pilot/architecture candidates. Retain their C grading, question authoring and feedback capabilities as reference material only. The classroom pilot matrix and institution procurement gate are not launch prerequisites. See `2026-12-04-public-self-learning-scope-decision.md` for the canonical scope and new benchmark set.
