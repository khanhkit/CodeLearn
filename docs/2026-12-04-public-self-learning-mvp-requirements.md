# Public Self-Learning Code Practice Platform — MVP Requirements

- Date: 2026-12-04 ICT
- Status: PRODUCT REQUIREMENTS BASELINE; LOCAL POC IMPLEMENTATION IN PROGRESS; PUBLIC/PRODUCTION RELEASE NOT APPROVED
- Product: public self-paced C practice for beginners aged 12–20
- Operator: one administrator (owner)
- Hosting constraint: one owner-created KitMCP Docker container, 1 CPU core ceiling, RAM cap TBD; expected first use is one learner
- Source of truth: KitControl project filesystem

## 1. Product boundary

A learner can discover a C topic, practise a carefully specified problem in the browser, compile/run and submit it, understand the result, request progressive help, and track their own progress. A single owner-admin can manage every learner account and review private learner results/progress.

This is not a classroom/LMS product. Exclude teachers, TAs, school tenants, classes, cohorts, assignments/gradebook, attendance, LTI and institutional rosters from MVP. Also exclude social feeds, DMs, public code publishing, community submissions, peer review, certificates, webcam/proctoring and device-wide behavior surveillance.

## 2. User types and access matrix

| Capability | Visitor / guest | Registered learner | Owner-admin |
|---|---|---|---|
| Browse public topics and exercise catalogue | Yes | Yes | Yes |
| Read public lesson/exercise statements | Yes | Yes | Yes |
| Open a transient code try-run | Proposed: tiny quota only | Yes, policy quota | Yes, test content only |
| Submit for accepted/hidden-test result | No by default | Yes | Through content QA tools |
| Save code, attempts and history | No | Own records | Review all accounts under audit |
| View own progress/mastery | No durable profile | Yes | Yes, all learners |
| Request AI hint | No by default | Yes, bounded quota | Preview/review only |
| See public ranking | Yes, pseudonyms only | Yes | Yes |
| Appear on public ranking | No | Explicit opt-in and eligibility rules | No admin score |
| Manage account and privacy preferences | Temporary guest session only | Own account | All learner accounts |
| Edit/publish problem content | No | No | Yes, versioned and audited |
| Inspect learner submissions/results | No | Own only | Yes, purpose-logged and audited |
| Change rank rules/correct score events | No | No | Yes, reason required and audit logged |
| Change roles/admin access | No | No | Owner-only recovery procedure; never public self-signup |

**Guest defaults are proposals, not user-confirmed quotas:** browse/read without login; optional small anonymous compile budget only if abuse protection is effective; no AI hints, saved history, hidden-test eligibility or ranking. Keep a low-friction upgrade to an account, but do not silently merge guest activity into an account without an explicit ownership-confirmed claim flow.

Only one admin role exists. Admin access uses MFA, is never publicly self-assignable, and is not shared with learner accounts. Admin must not be able to view passwords, authentication secrets or raw provider credentials. Sensitive learner-data access, export, deletion, account suspension and ranking correction are audit events with purpose/reason.

## 3. Core learner journeys

### 3.1 Guest discovery

1. Land on a public home/catalogue page.
2. Browse a topic/path and read a sample problem.
3. Optionally use a rate-limited ephemeral try-run.
4. See an honest quota message and create an account to retain progress or submit.

### 3.2 Registered practice

1. Register and complete the required age/privacy/consent flow for the launch jurisdiction.
2. Choose a guided path or browse a topic; never force a single linear course.
3. Read a problem with explicit input, output, constraints and examples.
4. Start from a blank editor or optional worked example; write C code.
5. Run with sample input; see compile/runtime output and diagnostics.
6. Submit against the exact published test-suite version; see accepted/failed status and safe feedback.
7. Request a progressive hint. An optional conceptual algorithm diagram may accompany a hint when it materially helps.
8. Review the attempt, save progress and receive one evidence-based next-practice suggestion.
9. View personal progress/mastery separately from competition ranking.

### 3.3 Admin operations

1. Sign in through the non-public owner-admin path with MFA.
2. Inspect account status, learner progress and attempt/result history.
3. Suspend/reactivate or process account deletion under the retention policy.
4. Import/normalize source problems; review statement, language, I/O, constraints, reference solution and tests.
5. Publish immutable problem/test/hint versions after required gates pass.
6. Review ranking events/snapshots and issue a correction event with reason instead of overwriting the score total.
7. Access/export learner records only for a documented purpose; all sensitive actions are logged.

## 4. Functional requirements and priorities

### P0 — must work before a usable public beta

- Public catalogue and topic navigation.
- Versioned problem statement with explicit C language/toolchain profile, input/output, constraints and examples.
- Browser editor with source persistence for registered learners; guest work is ephemeral.
- Deterministic compile/run path with bounded stdin, stdout, stderr, files and execution time.
- Server-owned test runner; hidden tests and reference solutions never leave the backend.
- Immutable attempt/source snapshot/execution result linkage.
- Registered learner identity, recovery and privacy controls; no public admin registration.
- Owner-admin account management and private progress/results view with MFA and audit trail.
- Personal attempt history and honest progress indicators.
- Public ranking only after privacy/eligibility/consent policy gates; pseudonymous display and opt-out.
- Backup/restore for content, accounts, attempts, ranking event ledger and audit records.
- Global execution kill switch and safe failure behavior if sandbox health cannot be proven.

### P1 — after deterministic learning loop is reliable

- Progressive AI hints grounded in the exact problem version and current learner context.
- Optional algorithm diagram generated only for hints that need a visual explanation; use the user-specified Memmaid integration behind an adapter after its package/source identity is resolved.
- Formative clean-code/style feedback, clearly separated from compile/test correctness.
- Skill-level mastery estimates with evidence links, confidence and recency; “not enough evidence” is a valid state.
- Spaced review and near-transfer recommendations.
- Controlled performance/optimization feedback under pinned toolchain and workload profiles.

### Deferred

- Community/social features, messaging, public solutions, user-generated content, tournaments with prizes, paid marketplace, certificates, multi-admin/teacher roles, multi-tenant schools, mobile native apps, large-scale adaptive AI curriculum and advanced debugger.

## 5. Problem and grading contract

The first C track should use explicit ISO C17 mode with a pinned compiler image; see `2026-12-04-c-toolchain-decision.md`. The current source PDF contains 12 explicitly C++-only operator-overload items (491–492, 501–504, 516–521); the other 917 are not yet classified. The first C release must exclude the 12 C++-only items unless a separately reviewed C adaptation is created. Never infer a problem's language from its chapter alone.

Every published `ProblemVersion` must be immutable and identify its source/provenance, source page, normalized language, C standard/compiler image, I/O contract, constraints, public examples, hidden-test suite version, reference solution version, skill tags, prerequisite rationale and reviewer state.

The judge returns deterministic evidence:

- compile result and bounded compiler diagnostics;
- runtime exit/signal and bounded output;
- per-test pass/fail without disclosing hidden inputs/expected outputs;
- timeout/resource-limit status;
- measured CPU/wall/memory where the execution provider can report them reliably;
- exact source, test-suite, compiler and execution-policy version IDs.

Never use AI as the source of truth for accepted/rejected status. AI may explain evidence, identify plausible style issues or offer hints; it must not fabricate compiler output, leak hidden tests or claim a solution passes when the judge did not confirm it. A code-style review is formative and non-blocking until calibrated; it must not override correctness.

Performance/optimization scores require pinned architecture, compiler, flags, input set, warm-up and repeated measurement with robust statistics. Do not score students on tiny noisy timing differences or compare runs from different hardware/loads.

## 6. Diagram and execution-visualization contract

The user specified **Memmaid** as the library for showing an algorithm diagram when an AI hint needs it. The exact public package/repository identity has not been independently verified; previous project notes incorrectly equated the name with Mermaid.js. The recovered POC contains 417 renderer-neutral `flowchart_nodes.json` graph maps tied to reference hashes, but all archived renderer states are `not_run`; use them as unrendered adapter inputs only. Keep the requirement as Memmaid and do not install/substitute another renderer until the identity is resolved.

Define an application-level diagram payload/adapter boundary independent of renderer:

- `diagram_kind`: allowlisted conceptual type (initially flowchart only);
- `nodes`: bounded stable IDs and plain-text labels;
- `edges`: bounded source/target relationships and optional plain-text labels;
- `learner_hint_level`: which hint rung permits the diagram;
- `provenance`: AI-proposed conceptual explanation, not runtime evidence;
- `problem_version`, model/prompt version and timestamp.

AI must return structured data, not arbitrary HTML/SVG/JavaScript. Validate node/edge counts, IDs and references; reject raw HTML, scripts, external URLs, data URLs, event handlers and unsupported renderer directives. Render in an isolated, least-privilege component with a text-only fallback. Do not reveal the complete algorithm prematurely if the learner requested only a light hint.

Keep three different capabilities distinct:

1. Conceptual algorithm diagram (Memmaid integration): a proposed algorithm/branch/loop.
2. Runtime trace: actual execution state for variables, stack, heap and pointers.
3. Debugger: user-controlled breakpoints, stepping and watches.

A correct-looking diagram is not proof that the learner's program executes correctly. A runtime trace is not proof that the algorithm solves the requirement.

## 7. Learning evidence and ranking

Maintain separate views:

- **Attempt evidence:** source snapshot, compile/run/test outcomes, hints seen, timestamps and resource results.
- **Mastery:** explainable per-skill estimate derived from varied evidence, delayed retrieval and transfer; low confidence or insufficient evidence is displayed honestly.
- **Competition:** immutable, versioned point events and season snapshots. Points come from verified accepted work and reviewed difficulty/milestones; not clicks, time-on-site, raw retries, typing speed or hint avoidance.

Hint use does not deduct points or automatically lower mastery. Repeated identical submissions are not new competitive achievements. Public display uses pseudonyms and opt-out; never expose legal name, exact age, school, location, private code or assessment evidence. A one-learner leaderboard must show points/personal milestones, not manufacture meaningful competitive rank.

## 8. One-core service and execution capacity

The 1 CPU ceiling is shared by HTTP/API, database, queue, compiler and execution. It is not a reserved physical core. Initial policy proposal:

- one active compile/run job globally;
- bounded FIFO queue and short queue-expiry;
- one active job per registered learner; guests have lower priority and smaller quota;
- small API concurrency cap so compile activity cannot starve the UI;
- reject excess jobs clearly rather than accept an unbounded backlog;
- hard per-job wall time, CPU time, memory, PID/process, file, temporary-storage and output limits;
- cancellation kills the complete process tree and removes the job workspace;
- no outbound network from submitted code; no credentials/secrets, Docker socket or host data mounts.

RAM cap remains user-defined and is not guessed here. Measure idle API RAM, compiler peak RSS, runner overhead, queue wait, compile/run p50/p95, API p95 during compilation, job cleanup and OOM behavior before selecting a limit.

**Release blocker:** an outer app Docker container is not by itself a demonstrated sandbox for arbitrary C. If untrusted programs cannot be isolated without unsafe host privileges or access to unrelated KitMCP workloads, keep public code execution disabled. Do not copy a `--privileged` example or mount the host Docker socket to make a demo work.

At first deployment, one instance and one execution slot need no load balancer. Add workers only after demand and isolation requirements are measured; an extra load balancer cannot create CPU capacity.

## 9. Data and service architecture proposal

Use a modular monolith for account, catalogue, learning, admin, ranking, API and audit flows. Keep an execution-provider interface and isolate job execution from request handlers. Avoid microservices, Redis, Kafka and multi-node infrastructure until measured needs justify them.

Canonical data boundaries:

- identity/account/preferences/age-consent evidence;
- immutable source corpus, problem versions, tests, reference solutions, hints and learning-path versions;
- attempts/source snapshots/execution jobs/results;
- learning evidence/mastery/review schedule;
- ranking events/seasons/snapshots;
- admin/security audit and abuse/quota events.

Persist user data outside the disposable container layer and verify backup restore. A lightweight single-instance database is a candidate, but choose only after checking expected concurrent writes, backup/restore, storage mount guarantees and migration path. Keep code/source and test assets versioned and content-addressed; do not put hidden test data in public static assets.

## 10. Privacy, safeguarding and administration

- The age range includes children under 16. Do not infer legal consent from a user merely entering an age band.
- Before public registration/ranking, confirm launch jurisdiction, operator, data region, age-assurance/guardian-consent and public-profile rules with qualified counsel.
- Minimize exact birth date and personal profile fields; use coarse age/consent state only if legally and operationally required.
- No public profile by default for younger learners until the safeguarding/legal policy is approved.
- No behavior scoring, webcam, keystroke capture, clipboard capture or device-wide telemetry.
- AI provider requests must use data minimization, purpose-specific retention settings and approved regional transfer controls.
- Admin exports, account actions, content publication, ranking overrides and learner-record access are audited.
- A safe deletion flow must remove/anonymize personal records without corrupting shared problem provenance or score-event integrity.

## 11. MVP acceptance checklist

A public beta is not ready until all applicable checks pass:

- [ ] Guest catalogue access works without exposing private learner data.
- [ ] Guest quota is enforced server-side and cannot be bypassed by refreshing/changing client state.
- [ ] Learner account flows, age/privacy notice, recovery and account deletion work for the chosen jurisdiction.
- [ ] Owner-admin is not self-assignable by learners; MFA and audit events are verified.
- [ ] Learners can edit, run, submit, review attempts and revisit saved progress.
- [ ] Judge outcome is deterministic for the same source/test/compiler/policy versions.
- [ ] Hidden tests, reference solutions, environment secrets and other users' source are inaccessible.
- [ ] C execution has a demonstrated isolation boundary, no network, hard resource caps and reliable cleanup.
- [ ] Queue capacity and overload rejection are measured on the actual 1-core/RAM-capped container.
- [ ] Backups can be restored into a clean environment.
- [ ] Ranking is pseudonymous, opt-out, anti-farming, age-safe and jurisdiction-approved.
- [ ] AI output is advisory, evidence-grounded, versioned and never overrides the judge.
- [ ] Diagram output passes schema validation and safe rendering; text fallback is usable.
- [ ] All published tasks have source attribution, reviewed statement, I/O/constraints, tests and approved release status.

## 12. Current unresolved gates

1. The supplied PDF yields 929 numbered items, not 1,000; reconcile the 71-item difference and missing Chapter 9 heading.
2. The first PDF page/rights acknowledgement is image-only and has not undergone visual/OCR review.
3. The embedded PDF Author metadata (“Gia Lộc Tấn”) differs from the user's earlier teacher attribution; verify the canonical source and preserve the right attribution.
4. Extracted text has not undergone visual layout/diacritic/formula/code QA; no problem is release-ready.
5. Exact Memmaid source/package and API contract are unknown; no renderer dependency selected.
6. RAM limit is not specified.
7. One-container untrusted-C isolation feasibility on KitMCP is unproven; execution is a public-beta blocker.
8. Launch jurisdiction, hosting/data region and under-16 consent/public ranking policy require a final legal assessment.
9. Database, compiler standard/version and AI provider are not selected.

## 13. Next execution order

1. Obtain a PDF renderer or visual source pages, verify cover/rights and sample statements; reconcile the 929/1,000 count.
2. Normalize a 30-item sample and fully specify/test 10–12 beginner C problems.
3. Decide exact Memmaid integration from the user's source/package; retain a renderer adapter and fallback.
4. Prove safe C isolation and resource enforcement in a disposable environment before enabling any public code execution.
5. Confirm RAM budget, database/storage and backup/restore on the user's newly created container only after they provide the environment boundary.
6. Build/compare the thin platform core only after the copy-first and security gates pass.

This document is a requirements proposal. It does not authorize code implementation, container creation/modification, deployment or changes to existing KitMCP workloads.


## Recovered POC reuse baseline — 2026-12-04

The project already has a recovered local POC, a recreated web/API skeleton and reusable content/test batches. Prefer adapting rather than rebuilding: POC0.4 for Fastify/domain/session/ownership/draft CAS/content-version patterns; POC0.1 for local catalogue/editor UX; v3 + batches3.2–3.5 for source inventory, normalized task contracts, references, fixtures and diagram source. Current audit: `poc-reuse/POC-REUSE-AUDIT.md`.

Important boundaries: POC0.4 is recreated rather than historic audited source; its catalog is empty, roles are parent/learner, login is local-only, and Run/Submit are deliberately disabled. POC0.1 runs fixed trusted reference binaries only. Archived batch evidence is historical C11/GCC13.2.0 evidence, not current C17 validation or sandbox proof. The 316 standalone source tasks are not merged into v3; all 417 reference/task packages remain unpublished and must be imported/reviewed in the current model.
