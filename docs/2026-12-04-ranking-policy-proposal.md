# Competitive Ranking Policy Proposal

- Date: 2026-12-04
- Status: PROPOSAL; user has confirmed ranking must remain, but has not approved a formula
- Audience: beginner learners aged 12–20

## 1. Purpose

Ranking is a motivation and progress mechanic, not the platform's definition of a learner's ability or worth. It should reward demonstrated programming achievement while leaving room for beginners, learners using hints and people with different typing speed/accessibility needs.

## 2. Separate dimensions

- **Competitive points/rank:** public-facing game score based on eligible, verified learning achievements.
- **Mastery profile:** private skill-by-skill evidence and confidence.
- **Personal progress:** private record of improvement against the learner's own baseline.

These are separate views and separate data projections. Do not calculate mastery from leaderboard position.

## 3. Candidate score events

Eligible positive events:
- first accepted solution for a problem version;
- accepted solution to a reviewed higher-difficulty problem;
- accepted near-transfer variant after a prior task;
- completion of a curated milestone with verified tasks.

Do not award points for:
- page views, time-on-site, opening exercises or clicking UI;
- raw compile/run/submission count;
- repeated identical accepted solutions or trivial edits;
- hint avoidance;
- speed alone or fast typing;
- activity unrelated to programming learning.

Hint use does not subtract points. If a hint-assisted solve is not eligible for a competitive bonus, make the rule clear and keep the solve's correctness/progress intact; do not hide or shame hint usage. Prefer not to make hint level a direct ranking multiplier at all.

## 4. Anti-farming and fairness

- Immutable score-event ledger with problem, version, result, rule version and timestamp.
- One primary award per learner/problem/version; explicit capped transfer bonus if later approved.
- Difficulty values are admin-reviewed and versioned.
- Duplicate accounts and suspicious patterns can be reviewed, but do not auto-accuse a learner based on telemetry.
- Admin score corrections require reason and audit record.
- Tie-breaking must not depend on raw typing speed; use shared rank or a neutral deterministic rule.
- Publish scoring rules before a season begins; changes create a new rule version.

## 5. Leaderboard UX

- Season-based global board for eligible opt-in accounts.
- Topic/skill micro-boards and beginner-level categories to create attainable goals.
- Personal best and progress-versus-self views.
- No public last-place shaming, no real-name display, no exact age/school/location.
- Learner can opt out of public ranking without losing private progress.
- For under-16 learners, default public ranking off until jurisdiction-specific legal and safeguarding review establishes an appropriate opt-in/representative-consent process.
- If only one learner exists, show their points and personal milestones; do not fabricate a meaningful competitive rank or imply a field of competitors.

## 6. Admin operations

Admin may view all score events and ranking history, inspect learner result evidence, publish a new scoring-rule version, correct invalid awards, suspend eligibility during a documented abuse review, and restore eligibility after review. Every manual adjustment is auditable. Admin-only details never appear on public ranking pages.

## 7. Research limitation

The 2024 systematic review of educational leaderboards synthesized 20 articles (22 studies, 29 interventions) but all included studies were in higher education; its findings cannot be assumed to generalize to 12–20-year-old beginners. Run a small opt-in usability/learning evaluation and monitor whether ranking increases meaningful practice or merely submissions.

## 8. Open decisions

- Exact points formula and difficulty weights.
- Season length and reset/rollover behavior.
- Minimum eligibility threshold.
- Whether under-16 accounts may opt into public listing after required safeguards.
- Whether ranking is visible to guests at all (current default: public board visible, guests cannot earn rank).
- Whether ranking is global only or includes topic micro-boards in MVP.

Sources:
- https://doi.org/10.1111/jcal.13077
- https://pmc.ncbi.nlm.nih.gov/articles/PMC8097522/
