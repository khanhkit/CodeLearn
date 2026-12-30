# Self-Learning Domain Model — Minimal Canonical Records

- Date: 2026-12-04
- Status: DOMAIN DESIGN PROPOSAL; no schema or code implemented
- Scope: public self-paced code practice, one administrator, C-first

## 1. Design principles

- Model a learner and their learning evidence, not a student enrolled in a course.
- Keep content versions immutable once published.
- Keep code execution records separate from learning interpretations.
- A hint event is context/evidence, not a negative score.
- Mastery is derived and explainable; raw evidence is canonical.
- Avoid speculative school/tenant, course, assignment, gradebook and teacher entities.
- Avoid storing the same source code in multiple tables; reference immutable snapshots by ID/hash.

## 2. Core entities

| Entity | Purpose | Important fields / relations |
|---|---|---|
| User | Registered learner or administrator identity | id, status, created_at, locale, age/consent state only if legally required |
| UserPreference | Learner-controlled preferences | language, guided/open mode, difficulty, accessibility, notification settings |
| LearningPath | Curated progression | id, title, version, language, published status |
| PathStep | Ordered or optional exercise/skill link | path_version, position, problem_version, prerequisite rule |
| Skill | Canonical concept taxonomy | id, parent_skill, description, language, version |
| Problem | Stable exercise identity | id, source provenance, canonical source key |
| ProblemVersion | Immutable published content | statement, I/O contract, constraints, examples, difficulty rationale, language standard, version |
| ProblemSkill | Exercise-to-skill mapping | problem_version, skill_id, role (primary/supporting), confidence |
| TestSuiteVersion | Deterministic grader contract | public tests, hidden tests, resource profile, version/hash |
| ReferenceSolutionVersion | Admin-owned reference implementation | problem_version, source hash, compiler profile, review status |
| HintVersion | Progressive hint ladder | problem_version, level, content, reveal policy, optional diagram source |
| Attempt | Learner's work episode on one problem | user_id or guest_session_id, problem_version, status, started_at, completed_at |
| SourceSnapshot | Immutable code state | attempt_id, content hash, bounded source files, created_at, origin (run/submit/save) |
| ExecutionJob | One compile/run/test operation | source_snapshot_id, policy_version, provider/toolchain, state, timestamps |
| ExecutionResult | Normalized deterministic result | compile status, test outcomes, bounded diagnostics, exit/signal, resource measurements |
| HintEvent | What help was revealed | attempt_id, hint_version, level, timestamp, optional follow-up outcome |
| LearningEvidence | Evidence for a skill | user_id, skill_id, source attempt/result, evidence type, outcome, hint condition, timestamp |
| MasteryEstimate | Derived current estimate | user_id, skill_id, estimate, confidence, recency, evidence_count, algorithm_version |
| ReviewSchedule | Next retrieval opportunity | user_id, skill_id, due_at, interval, scheduling_version |
| AdminAuditEvent | Operator actions and sensitive learner-data access | admin_id, action, learner/object/version, purpose/reason, timestamp, before/after hash |
| RankingEvent | Immutable score ledger | learner_id, event_type, problem_version, verified result, points, rule_version, timestamp |
| RankingSeason | Published competitive period/rules | season_id, starts_at, ends_at, eligibility, scoring_rule_version |
| RankingSnapshot | Cached public/private leaderboard view | season_id, learner_id, pseudonym, score, rank, visibility/opt-out state |
| ConsentRecord | Purpose-specific notice/consent evidence | subject/representative, purpose, notice version, timestamp, jurisdiction, withdrawal state |
| AgeBand | Minimum age-safety routing metadata | coarse band only (e.g. 12–15, 16–17, 18–20); avoid exact DOB unless required |
| AbuseEvent | Operational abuse/rate-limit evidence | account/session, quota, policy, decision, expiry; minimize personal data |

## 3. Key boundaries

### Content plane
Problem, test, reference solution, hint and learning-path versions are authored/admin-controlled. Learners can report issues but cannot publish content in MVP. A published version is immutable; corrections create a new version. Attempts pin the exact problem/test/compiler profile versions used.

### Execution plane
An Attempt may contain multiple SourceSnapshots and ExecutionJobs. A Run is not automatically a Submission or a completed learning outcome. ExecutionResult is deterministic evidence; AI feedback must never overwrite it.

### Learning plane
LearningEvidence is derived from a defined event or assessment and references the source evidence. MasteryEstimate is recalculable and versioned. ReviewSchedule is a recommendation, not a deadline or penalty. Keep the algorithm simple and inspectable until calibration data exists.

### Identity plane
Guest activity should use an expiring opaque session and strict quotas. On account creation, allow an explicit claim/merge of guest history after verifying ownership; do not merge based only on a browser-generated ID. Do not require a social graph or organization membership.

## 4. Important invariants

1. A published ProblemVersion and TestSuiteVersion never change in place.
2. Every ExecutionResult references immutable source, test, compiler and policy versions.
3. Hidden tests and reference solutions are never returned in learner APIs.
4. AI feedback references the exact source snapshot and rubric/prompt/model version.
5. A mastery update must reference evidence IDs and an algorithm version.
6. Hint use does not subtract points or automatically reduce mastery.
7. A correctness pass does not automatically imply mastery; require transfer/recency evidence.
8. Re-running identical code creates a new execution event, not a mutation of the old result.
9. Account deletion must cascade/anonymize linked personal data according to retention policy without corrupting shared content provenance.
10. Admin content edits and policy changes are auditable.

## 5. Guest vs account design

Recommended default: public browsing and read-only examples without account; allow a small anonymous try-run budget only if measured cost and abuse controls support it. Require an account before durable progress, saved history, AI quota, or repeated hidden-test use.

Benefits: low first-use friction and better discovery. Risks: anonymous compute abuse, guest history loss, bot traffic and harder per-user quotas. If abuse controls are weak or costs are high, launch with account-required execution but keep catalogue and sample code public.

Do not decide this from UX preference alone; run an isolated load/cost model and test the abuse response.

## 6. Mastery and review model

Do not build an opaque AI-generated skill score. Initial mastery can be rule-based:
- evidence types: guided practice, independent solve, delayed retrieval, near-transfer, explanation/debugging;
- evidence attributes: correctness, problem difficulty, skill coverage, hint level, time since last evidence, attempt count;
- confidence increases with repeated varied evidence, not repeated identical retries;
- recent contradictory evidence can lower confidence or mark “needs review” without shaming the learner;
- show “not enough evidence yet” instead of fabricating a percentage.

Review scheduling may start with configurable intervals and learner choice. Tune from delayed retrieval outcomes; do not claim fixed 1/3/7/14-day intervals are universally optimal.

## 7. Admin and ranking invariants

- Admin learner access is private and audited; there is no public admin data surface.
- Admin may inspect learner attempts/results/progress and manage account status, but every sensitive access/export and ranking override records a purpose/reason.
- Competitive score is an immutable event ledger with a versioned rule; never directly overwrite a total without a correction event.
- MasteryEstimate and competitive ranking are separate projections.
- Public ranking uses pseudonyms, supports opt-out and does not expose exact age or personal profile fields.
- Ranking calculations ignore raw page views, repeated identical submissions and hint-click volume.
- Consent is purpose-specific and versioned; withdrawing an optional purpose must not silently disable unrelated essential processing.
- Store coarse age band only where necessary; do not collect full DOB by default.

## 8. Defer

No Course, Section, Enrollment, Assignment, Gradebook, Teacher, TA, OrganizationTenant, LTI, CohortLeaderboard, Certificate, SocialPost, PublicSolution or UserGeneratedProblem entities in MVP. Competitive ranking is in scope through RankingEvent, RankingSeason and RankingSnapshot; it is not a classroom cohort leaderboard. Add only after a real product requirement and a privacy/abuse review.
