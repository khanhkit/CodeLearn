# MVP Implementation Backlog — Public Self-Learning Code Practice

- Date: 2026-12-04 ICT
- Status: ACTIVE LOCAL POC IMPLEMENTATION; no KitControl issues/tasks/claims/workers created
- Canonical requirements: `2026-12-04-public-self-learning-mvp-requirements.md`
- API/state contract: `2026-12-04-api-and-state-contracts.md`
- Roadmap: `2026-12-04-self-learning-roadmap-and-gates.md`

This backlog is organized around the smallest useful learner loop. Build only after the relevant content, privacy and execution gates pass. The one-CPU initial deployment and single-admin model should constrain scope, not motivate premature infrastructure.

## 0. Release gates before implementation starts

| Gate | Required decision/evidence | Current state |
|---|---|---|
| G0.1 Source integrity | Canonical source, cover/rights attribution and 929 vs 1,000 reconciliation | OPEN |
| G0.2 Content pilot | 10–12 fully specified, tested beginner C problems; no task silently converted from C++ | OPEN |
| G0.3 User policy | Launch jurisdiction, under-16 handling, rank visibility/consent and privacy notice | OPEN |
| G0.4 Runtime feasibility | Exact host/kernel/container capability profile and a safe per-job boundary | BLOCKER |
| G0.5 Capacity | RAM cap, storage/backup model and one-core service objective | OPEN |
| G0.6 Dependency | Confirm the exact Memmaid library package/repository/API | OPEN; P1, not a blocker for the first compile/judge loop |

No public compile/run is enabled until G0.4 passes. No public learner accounts/ranking launch until G0.3 passes. Do not select production framework/database based only on preference; check G0.5 and actual build/test resource use first.

## 1. EPIC A — Source corpus and content authoring

**Priority:** P0. **Dependencies:** G0.1. **Owner:** sole admin. **No public release until approved.**

Tasks:
1. Confirm canonical cover, teacher attribution, rights/acknowledgement and version identifier.
2. Reconcile 929 numbered items, 1,000 title and absent Chapter 9; keep the current PDF and old mirror as separate sources.
3. Visual QA selected pages and validate text, Vietnamese diacritics, math, code blocks, tables and diagrams.
4. Review each candidate's language; explicitly exclude C++ operator-overload items from the C17 track.
5. Normalize 30 representative source items, with at least 10–12 fully specified and independently tested.
6. Create immutable `ProblemVersion` / `TestSuiteVersion` / `ReferenceSolutionVersion` records.
7. Implement admin-only draft/review/publish/deprecate workflow and reviewer audit.

Definition of Done:
- Every published item has source hash, source item ID/page, attribution, language, standard, statement, I/O, constraints, examples, skill/prerequisite, tests, reference solution and reviewer state.
- No ambiguous expected behavior remains.
- Published versions cannot mutate in place.
- The public API never returns hidden tests, reference solutions or private reviewer notes.

Candidate seed sequence: 77, 82, 88, 122 as the first four only after transcription/specification review; see `2026-12-04-first-batch-candidate-map.md`.

## 2. EPIC B — Identity, public catalogue and account lifecycle

**Priority:** P0. **Dependencies:** G0.3; G0.5 for persistence.

Reuse: port POC0.4 Fastify/domain patterns for authentication, object ownership, safe public projections and draft CAS. Do not reuse its `parent` role or one-time URL-fragment code as production authentication.

Tasks:
1. Public topic/path/problem catalogue and problem details.
2. Guest session creation/expiry, server-side quota and abuse protection.
3. Registered learner account signup/sign-in/recovery and privacy preferences.
4. Guest-to-account history claim flow only where ownership can be verified; guest remains ephemeral by default.
5. One owner-admin identity path, MFA/passkey and no public role self-assignment.
6. Account suspend/reactivate, export and deletion workflow.

Definition of Done:
- Guest can browse without registration but cannot read another user's data.
- Guest quota is enforced by the server, not client state.
- Learner A cannot enumerate/read/change learner B's records.
- Admin-only controls require an MFA-protected session and are not discoverable as learner actions.
- Data export/deletion covers source snapshots, hints, derived mastery and processor/backup retention under approved policy.

## 3. EPIC C — C editor, compiler and deterministic judge

**Priority:** P0. **Dependencies:** G0.2, G0.4 and pinned toolchain. **Largest security risk.**

Reuse: port POC0.4's versioned content import, hash immutability, bounded source, asynchronous job-state and fail-closed `DisabledEngineAdapter` patterns. The POC0.1 local server only runs fixed trusted references; it is not a learner-code runner.

Tasks:
1. Browser editor and accessible plain-text fallback; persist registered learner drafts.
2. Server-owned C17 toolchain profile and immutable toolchain image digest.
3. Bounded source snapshot and stdin submission API.
4. Non-blocking execution job queue; one active slot globally; bounded queue and expiry.
5. Separate compile, run and test phases with stdout/stderr/diagnostic normalization.
6. Hidden-test execution with server-only test data and result aggregation.
7. Per-job resource enforcement and output truncation.
8. Cancellation, timeout, process-tree termination and workspace cleanup.
9. Reproducible results pinned to problem/test/toolchain/policy/source versions.
10. Runner crash recovery and a global execution kill switch.

Definition of Done:
- Same source/test/toolchain/policy produces a deterministic result within documented tolerance.
- No hidden test or reference solution leaks to learner-visible APIs/assets.
- Every job has a terminal state; no untracked process or workspace survives timeout/cancel.
- No network, secrets, host mounts, Docker socket or app database access are available to submitted code.
- Isolation boundary is independently reviewed and tested in a disposable environment with the actual kernel/container capability profile.
- Queue saturation is bounded and returns an explicit retryable rejection.

If the one-container host cannot meet these conditions safely, split the execution worker into a separately isolated trust boundary or leave public execution disabled. Do not weaken isolation for convenience.

## 4. EPIC D — Attempts, history and learning progress

**Priority:** P0/P1. **Dependencies:** B, C and versioned content.

Reuse: port POC0.4 Attempt/SourceSnapshot/Draft and compare-and-swap design; preserve immutable source and revision-conflict semantics.

Tasks:
1. Attempt lifecycle per learner/problem version.
2. Immutable source snapshots and run/submission event history.
3. Personal accepted/failed status by exact problem version.
4. Skill taxonomy linked to reviewed problem versions.
5. Evidence events for correctness, transfer, delayed retrieval and hint exposure.
6. Simple, explainable mastery projection with confidence/recency and “insufficient evidence”.
7. Guided path plus unrestricted catalogue; visible recommendation reason and skip.

Definition of Done:
- Process execution is not conflated with accepted solution.
- Retry creates a new event/snapshot, never overwrites old evidence.
- Mastery is distinct from points/rank and is explainable from evidence IDs.
- Repeated identical retries do not falsely inflate mastery.
- No mastery percentage is shown when evidence is too sparse.

## 5. EPIC E — Owner-admin operations

**Priority:** P0. **Dependencies:** B, A, D.

Tasks:
1. Learner directory with search/filter/account status.
2. Private learner detail: progress, attempt outcomes, submissions and evidence with retention-aware source access.
3. Content QA/import/review/publish/version operations.
4. Account suspension/reactivation, export/deletion handling.
5. Quota, execution pause and AI spend controls.
6. Audit log for sensitive learner record access, export, content changes, policy changes and ranking corrections.
7. Backup/restore and documented admin recovery.

Definition of Done:
- Every sensitive read/export/mutation records actor, target, purpose/reason and time.
- No password, auth secret or provider key is visible in the admin UI.
- Owner-admin can restore service without relying on one live browser session.
- Backups are restore-tested against a clean environment.

## 6. EPIC F — Competitive ranking

**Priority:** P1 after G0.3. **Dependencies:** D, E, ranking rule approval.

No ranking code is present in recovered POCs; use the current immutable ScoreEvent design rather than trying to extend the old `parent/learner` schema.

Tasks:
1. Versioned scoring-rule definition and season model.
2. Immutable score-event ledger, dedupe keys and derived leaderboard projection.
3. Pseudonym and opt-out preferences.
4. Eligibility threshold and age-sensitive default visibility policy.
5. Admin correction as compensating event with reason/audit.
6. Empty/single-learner board behavior; no fake competitive rank.

Definition of Done:
- Only verified eligible achievements award points.
- Page views, run count, time-on-site, retries and hint avoidance earn no points.
- Public payload contains no legal name, exact age, email, school, location, source code or private mastery evidence.
- Opt-out does not remove private progress.
- Scoring rules are published before the season; corrections are reproducible.

## 7. EPIC G — Progressive hints, AI feedback and Memmaid diagrams

**Priority:** P1/P2. **Dependencies:** stable problem versions, attempt context, privacy/provider review, exact Memmaid identity.

Reuse: archived `.mmd` and `flowchart_nodes.json` are conceptual diagram source/graph assets for selected problems; they are not evidence of a Memmaid renderer.

Tasks:
1. Deterministic non-AI hint ladder first: orientation → guiding question → subgoal/invariant → pseudocode → partial structure.
2. AI hint endpoint with per-learner quota, context-size cap, global spend ceiling and kill switch.
3. Evidence contract: exact problem/source version, attempt state, prompt/model version and advisory status.
4. Output validation and no hidden-test/reference-solution context leakage.
5. Confirm exact Memmaid package/repository/API; implement a renderer adapter only after verification.
6. Validate bounded structured diagram payload and safe rendering; retain text fallback.
7. Formative code-style feedback with precise source evidence; no correctness override.

Definition of Done:
- AI cannot change deterministic judge result or score ledger directly.
- AI response is grounded in a published problem version and visible learner context.
- Hints do not penalize ranking or mastery automatically.
- Diagram is optional, generated only when useful, cannot emit arbitrary HTML/JS/external URLs and never masquerades as a runtime trace.
- Provider failure leaves the editor/judge loop usable.

## 8. EPIC H — Privacy, safeguarding, abuse and operations

**Priority:** P0 release gate. **Dependencies:** chosen geography/operator/hosting.

Tasks:
1. Legal classification and child-safety assessment for ages 12–20.
2. Data inventory/flow map, regional transfers, processor list and retention schedule.
3. Privacy notice and age-appropriate UI; representative consent workflow where required.
4. Guest abuse controls, account throttles and global compute budget.
5. Incident runbooks: pause execution, disable guests, disable AI, revoke secrets, quarantine runner, restore backups.
6. Queue/latency/resource/cost dashboard without invasive user surveillance.
7. Dependency pinning, image provenance/SBOM and update/rollback policy.
8. Accessibility, responsive use and Vietnamese typography review.

Definition of Done:
- Jurisdiction/operator/data region and legal processing basis are documented.
- Under-16 public ranking defaults are reviewed and enabled only under the approved consent/safeguarding policy.
- Account export/deletion and processor/backups lifecycle are tested.
- Resource abuse, hidden-test isolation and cross-user access tests pass.
- Admin recovery and incident runbooks are exercised.

## 9. Recommended implementation order

1. G0.1 source validation and G0.2 content pilot.
2. G0.3 privacy/age launch policy and G0.4 isolated execution feasibility in parallel.
3. B minimal identity/catalogue + A admin content workflow.
4. C compile/run/judge in a disposable isolated environment, then integrate.
5. D attempt/history/progress.
6. E admin monitoring/operations/backup.
7. F public ranking only after child/privacy gate.
8. G AI hints/Memmaid after exact library identity and provider review.
9. H public-beta cutover only after all P0 gates.

## 10. Non-goals and scope guard

- No classroom/LMS, teachers, TAs, classes, roster, gradebook or LTI.
- No microservices, Kubernetes, Redis, Kafka, multi-region or load balancer in the initial one-core release.
- No custom trace engine/debugger until real user demand is established.
- No public feed, DMs, public code, comments, social graph or user-generated exercises in MVP.
- No C++ path until a separate language/curriculum/toolchain/security decision.
- No automatic AI grading or AI-authored hidden tests as correctness authority.
- No new worker/claim/lease/issue is created by this planning document.


## 11. Recovered POC reuse decision

See `poc-reuse/POC-REUSE-AUDIT.md` and `poc-reuse/task-evidence-overlay.csv`. Reuse POC0.4 as a candidate app/domain baseline, POC0.1 as a local UX/reference fixture, and the catalog/batch records as versioned content/test candidates. The current POC archive contains 417 task packages with trusted reference/test assets (346 source-derived plus71 authored); only 101 are integrated in catalog v3, and 316 source tasks remain standalone batch artifacts. No task has been published. Re-run the subset in C17 and the new runner before current product acceptance.
