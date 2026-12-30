# Product Scope Decision — Public Self-Learning Code Practice Platform

- Decision date: 2026-12-04
- Status: USER-CONFIRMED SCOPE; updated with admin, ranking, age and hosting constraints
- Owner: single platform administrator (the user)
- Product mode: public, self-paced code practice for individual learners
- First language: C
- Source of truth: KitControl filesystem
- Implementation: NOT AUTHORIZED by this decision
- Target learners: beginners aged 12–20
- Initial deployment hypothesis: one KitMCP Docker container, maximum 1 CPU core and a user-defined RAM cap; initially one learner

## 1. Scope decision

This is not a classroom, LMS, school deployment or teacher-managed course product. It is a platform where anyone can independently learn and practise programming. There is one platform administrator: the owner. There are no teacher, teaching-assistant, school, organization, cohort or classroom operator roles in the initial product. The only administrator is the owner, with full platform-level management access.

The platform supports self-directed learners at different levels. Guided paths are available but do not force every learner into a single linear curriculum. A learner may follow a recommended path, browse the exercise bank, revisit completed problems, or choose a focused practice session.

## 2. Product promise

A learner can choose a goal, write and run C code in the browser, receive reliable feedback, understand program behavior, and build demonstrable programming competence without needing a teacher to manage the process.

The differentiator is the combination of:
- a carefully normalized, Vietnamese-first C exercise corpus;
- deterministic compile/run/test feedback;
- progressive AI hints that preserve learner agency;
- conceptual algorithm diagrams via user-specified Memmaid (package/API identity unresolved; adapter required);
- execution-state traces for variables, stack, heap and pointers;
- an interactive debugger as a later capability;
- an evidence-based personal mastery profile and useful next-practice recommendations.

## 3. Roles and permissions

| Role | Initial scope |
|---|---|
| Visitor | Browse public catalogue and learning material; optionally try a tightly rate-limited ephemeral compiler session if abuse controls allow |
| Registered learner | Own profile, preferences, saved code, runs, submissions, hints, progress and learning history |
| Administrator | Sole owner/operator; manage users, content, tests, reference solutions, AI policies, runtime quotas, abuse controls, retention and operational health |

No teacher/TA role, class membership, roster, enrollment, school tenant, gradebook, assignment due date, attendance, term or course administration in the initial scope. Do not create a multi-tenant organization model speculatively. The admin can list/search/suspend/restore learner accounts, inspect each learner’s submissions, execution results, progress, mastery evidence and ranking history, reset/adjust ranking with an audit reason, and manage content/runtime quotas. Admin access is private, MFA-protected and audited; it does not make learner data public.

## 4. Learner journeys

### First visit
1. Understand the platform and currently supported language.
2. Choose a goal or starting level; optionally take a short diagnostic.
3. Start a small exercise without lengthy setup.
4. Create an account when saving progress or personalized features becomes valuable; do not require registration just to read the catalogue.

### Practice session
1. Pick a recommended task or browse by concept, difficulty, prerequisite or estimated effort.
2. Read a precise statement, examples and constraints.
3. Predict/plan where useful, then write C code in the browser.
4. Run sample input and inspect compiler/runtime diagnostics.
5. Submit to deterministic public and hidden tests.
6. Request progressive hints or an optional Memmaid conceptual diagram (identity pending).
7. Review the result, compare attempts and explain the key idea.
8. Receive one relevant next step, not an endless feed.

### Return and mastery
1. See a concise personal dashboard: current path, recently practised skills, due reviews and next suggested task.
2. Revisit weak concepts through spaced retrieval.
3. Solve a structurally related task without hints to verify transfer.
4. Inspect why the mastery estimate changed and which evidence supports it.
5. Export or delete personal data through account controls.

### Single administrator
1. Curate/version exercises, tests, hints, reference solutions and attribution.
2. Review content QA, duplicate candidates and user-reported defects.
3. Set execution quotas, abuse/rate limits, AI spend limits and retention policy.
4. Monitor aggregate service health, costs, queue latency and safety events.
5. Review user reports and moderation actions with an audit trail.

## 5. Product surfaces

Learner: landing/catalogue, learning paths/concept map, exercise detail and integrated C workspace, compile/run/test results, attempt history, progressive hint panel and AI tutor, Memmaid diagram panel (identity pending), later execution trace, personal dashboard/mastery map, spaced review queue, account/privacy/export/deletion settings.

Single-admin console: exercise CMS with immutable published versions, corpus ingestion/review queue, test-suite/reference-solution management, AI model/prompt/policy and spend controls, user support/abuse reports/account actions, runtime capacity/quotas/operational metrics/audit log, retention/export/deletion controls.

No class dashboard, assignment builder, gradebook, roster, term rollover, LMS/LTI configuration or teacher intervention queue.

## 6. Learning model

Keep three independent dimensions:
1. Correctness: deterministic result against versioned tests.
2. Code quality: explainable static checks and optional AI critique, separate from correctness.
3. Mastery: an estimate based on repeated evidence across varied tasks, time and hint conditions.

Hint use is a learning signal, not a penalty. Record which hint level was exposed and whether the learner later succeeds on a related hint-free transfer task. Do not equate fast completion, few attempts or no hints with competence. Do not reward unnecessary submissions or time spent.

Use retrieval, spacing, interleaving, worked-example fading and debugging scaffolds. Let learners choose guided path or open practice mode. Retain competitive ranking as an explicit product feature. Keep competitive rank separate from mastery. Ranking rules must be visible, deterministic and resistant to farming: award points for first accepted solutions and meaningful difficulty progression; cap repeat/retry farming; do not rank primarily by raw submission count, time-on-task or speed. Hint use is not a direct penalty. Use seasonal or rolling windows and personal-best/micro-category views so beginners can find attainable goals. Public profiles use pseudonyms by default; never expose real name, email, exact age, school, source code, hint history or private learning analytics. Learners should be able to opt out of public listing while retaining private progress.

## 7. Content model

Separate canonical source exercise and attribution; normalized statement and translations; concept/prerequisite tags and difficulty rationale; public examples and hidden tests; reference and alternative solutions; progressive hints; Memmaid diagram payloads; trace/debugger fixtures; learner attempts and source snapshots; QA evidence and immutable versions.

The 1,000-exercise corpus is the primary seed source, but no item is published merely because it was extracted. Preserve source page/exercise identity, verify transcription, define I/O and constraints, author boundary tests, and review correctness. The downloaded PDF is preserved with its recorded hash; extraction remains blocked pending the user's accessible/text export. Do not bypass technical permissions.

## 8. Architecture implications

- Prefer a modular monolith for identity, catalogue, learner progress, content and admin workflows.
- Keep untrusted C compilation/execution in a separate sandboxed service/worker boundary.
- Use quotas, per-user and anonymous rate limits, execution time/memory/output caps, queue admission and cancellation.
- Separate public sample runs from hidden-test submissions; protect reference solutions and hidden tests.
- PostgreSQL is the likely canonical store; add a queue only when async execution/AI jobs require it.
- Avoid school/tenant hierarchy, gradebook, LTI, multi-role RBAC, microservices and bespoke analytics infrastructure absent evidence.
- Bound AI calls with per-user quotas, safe caching, prompt/version tracking and operator-set spend ceiling.
- Make account creation progressive; anonymous sessions must be disposable and unable to consume unbounded compute.
- Treat linked source code, AI context and learning history as personal data; define retention, export, deletion and provider controls before launch.

Public access changes the risk profile: abuse prevention, anonymous resource exhaustion, account spam, malicious source, prompt injection, cost runaway, public content quality and user support become first-class concerns.

## 9. Copy-first benchmark set

- Exercism: structured language tracks, learning mode vs practice mode, in-browser editor, automated analysis and mentoring. Its documentation distinguishes sequential unlocking from open practice mode.
- Codewars: searchable kata catalogue, personal trainer, TDD-style test loop, rank/progress and past solutions. Study navigation and practice loop; do not copy activity-based honor/leaderboard mechanics uncritically.
- freeCodeCamp: self-paced curriculum, project progression and certification journeys.
- Programiz: compact browser compiler and visualizer interaction.
- Python Tutor: execution trace visualization, especially C memory/pointer teaching, subject to limits and external-data review.
- OnlineGDB: conventional breakpoint debugger reference.
- Judge0 CE / Piston: candidate execution backends only; no selection until security, operating-cost and load benchmark.
- Memmaid: conceptual diagrams only; exact package/API unresolved, use a validated adapter and text fallback.

## 10. MVP boundary (proposed, not approved for implementation)

1. Public catalogue with a small curated C subset.
2. Guest read access and bounded try-it session, or account-first if abuse analysis makes guest execution uneconomic.
3. Registered account and personal progress.
4. C editor, compile/run, sample tests and hidden tests in an isolated sandbox.
5. Versioned exercise, test and reference-solution data.
6. Progressive non-spoiling hints; AI hints may follow deterministic hints after cost/privacy gates.
7. Basic mastery evidence and next-task recommendation based on transparent rules.
8. Single-admin content/runtime/user operations.

Defer multi-language support, public community solutions, social feeds, user-authored public exercises, competition events, badges, certificates, paid plans, custom debugger and custom trace engine until usage validates them. Competitive ranking remains in scope under the separate ranking policy.

## 11. Success metrics

Learning: delayed retention and hint-free transfer; concept mastery supported by multiple tasks; reduction in repeated misconceptions; learner-reported autonomy/confidence; meaningful return-to-practice.

Product: time from landing to first successful run; first-week activation and meaningful return; abandonment due to unclear specs/tooling; curated-path completion; accessibility/mobile friction.

Operations: cost per 1,000 compile/test runs; p95 queue wait and execution latency; sandbox incidents (target zero); abuse and throttle false-positive rates; AI spend per active learner and useful hint; support burden per 1,000 active users.

Do not optimize page views, time spent, submissions, hint avoidance or leaderboard position.

## 12. Age, child safety and privacy

The intended audience is beginners aged 12–20. This spans children/minors and adults; it is not safe to treat all accounts as ordinary adult accounts. Launch jurisdiction is still undecided, so legal review must be repeated for the actual operator, users and hosting region. For a Vietnam-facing service, note that the Law on Children defines a child as under 16, and Law 91/2025/QH15 on Personal Data Protection (effective 2026-01-01) contains child-data rules in Article 24. For Singapore, PDPC guidance (revised 4 October 2021) treats minors with additional care and indicates that a minor aged 13 or above will generally have sufficient understanding to consent in typical circumstances, but this is not a blanket exemption from safeguards. Vietnam Decree 356/2025/NĐ-CP lists scoring/ranking of data subjects and certain education-monitoring/AI services among personal-data-processing services; obtain legal advice to determine whether the actual product/business falls within those categories. Do not add attendance, recording, behavior scoring or emotion recognition. Also screen Decree 147/2024/NĐ-CP if the product later adds social-network-like publishing/messaging or game-like mechanics; a read-only ranking page does not automatically establish that classification.

Design defaults: collect an age band rather than full date of birth unless a verified legal need exists; do not expose age on public profiles; separate consent by purpose; provide age-readable privacy explanations; obtain parent/legal-representative involvement where applicable; support withdrawal, deletion and account recovery; do not use behavioral ads or public social messaging in MVP; do not expose children to unsolicited direct messages; moderate user reports; and keep public ranking pseudonymous and opt-out. Do not claim that a checkbox alone establishes compliance.

The admin can inspect learner data for platform operations and support, but access must be authenticated, private, purpose-limited and audited. Aggregate analytics should be preferred over unnecessary per-user surveillance.

## 13. Initial deployment and capacity assumptions

The user intends to create one Docker container on KitMCP, capped at 1 CPU core and a RAM limit to be set by the user. Initial expected concurrency is one learner. This is a constrained single-instance deployment, not a horizontally scaled service. Start with one execution queue and one active compile/run job; reject or queue excess work rather than claiming load balancing can create capacity. Separate web requests from execution scheduling so a long-running compile cannot starve the UI. Enforce per-job wall-clock, CPU, memory, process, filesystem and output caps.

Important security boundary: a Docker container hosting the web app is not, by itself, a sufficient sandbox for arbitrary learner C programs. Do not execute untrusted C with the same privileges, filesystem access, secrets or network as the application. Prefer a hardened per-job isolation boundary with no network and no secrets. Do not mount the host Docker socket into the application as a shortcut; it grants powerful host control. If the initial one-container constraint cannot safely provide this boundary, keep execution disabled or use an isolated execution service rather than weakening isolation.

At one learner, load balancing is not required. A bounded FIFO queue, one worker slot, cancellation, fair quotas and a global kill switch are simpler and measurable. Revisit multi-worker scheduling only after real concurrent demand.

## 14. Decisions and open questions

Decided: public self-learning platform; one administrator (owner) with full learner-management capability; ranking retained and separate from mastery; beginner audience aged 12–20; C first; guest access with limited capabilities; teacher-shared exercise corpus as primary seed with attribution (current PDF exposes 929 numbered items; count reconciliation pending); Memmaid conceptual diagrams distinct from trace/debugger (library identity unresolved); research-first; local POC implementation authorized on 2026-12-04; production/public deployment remains gated; user-provided PDF text is extracted at raw block level, but visual QA and normalization are pending; initial hosting hypothesis is one Docker container capped at 1 CPU and a yet-to-be-specified RAM limit, initially one learner.

Open: exact guest feature quotas; launch geography and hosting/data region; exact RAM cap; expected future concurrency; free/donation/sponsorship/paid model; public solutions/community features; C11 vs C17; editor/mobile requirements; AI hints in MVP or later; whether mobile editing is first-class; child-consent and age-assurance workflow after jurisdiction is fixed.

## 15. Research sources

- https://exercism.org/tracks
- https://exercism.org/docs/building/product/unlocking-exercises/
- https://exercism.org/
- https://docs.codewars.com/getting-started/finding-kata/
- https://docs.codewars.com/gamification/
- https://docs.codewars.com/references/kata-trainer/
- https://www.freecodecamp.org/


## Corpus evidence update — 2026-12-04

The supplied 70-page PDF currently exposes exactly 929 numbered markers (1–929), with a continuous sequence. The remaining 71 implied by the filename are not present in this detected sequence. Chapters 1–8 and 10–13 were found; Chapter 9 was not detected. All entries remain `NUMBERED_ITEM_LOCATED`, not ready for publication. See `2026-12-04-pdf-extraction-audit.md` and `2026-12-04-corpus-ingestion-workflow.md`.
