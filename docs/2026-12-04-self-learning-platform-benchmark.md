# Self-Learning Platform Benchmark — Exercism, Codewars, freeCodeCamp

- Research date: 2026-12-04
- Status: DESK RESEARCH; no accounts, scraping, code reuse or live experiments
- Product scope: public self-paced code practice; one administrator; C-first
- Canonical scope: `2026-12-04-public-self-learning-scope-decision.md`

## 1. Executive conclusion

Do not copy any one incumbent end-to-end. The strongest product direction is a focused hybrid:
- Exercism's language-track and learning-vs-practice choice;
- Codewars' low-friction personal trainer, searchable kata catalogue and tight edit/test loop;
- freeCodeCamp's coherent self-paced curriculum and meaningful project milestones;
- Programiz/Python Tutor/OnlineGDB's visualization and debugging references;
- a distinct C-first, Vietnamese-first exercise corpus with unusually clear execution-state teaching.

The platform should not compete on number of languages or raw exercise count. Exercism already reports 85 language tracks and over 8,953 exercises; a new platform cannot win that breadth early. A credible wedge is excellent C fundamentals, Vietnamese explanations, precise tests, pointers/memory visualization, and a mastery loop that helps learners understand *why* code works.

## 2. Benchmark matrix

| Dimension | Exercism | Codewars | freeCodeCamp | Product implication |
|---|---|---|---|---|
| Learning structure | Language tracks; Learning Mode unlocks staged exercises; Practice Mode opens all exercises | Kata catalogue and personal trainer; select focus and difficulty | Structured self-paced curriculum with projects/certifications | Offer both guided path and open practice; do not lock all content behind linear progression |
| First action | Choose a language track and solve an exercise | Personal trainer suggests a kata or browse catalogue | Start a curriculum/certification path | Make first C exercise runnable within minutes; avoid forced diagnostic/onboarding wall |
| Exercise loop | Stub + test suite, submit solution, automated analysis, optional mentor | Browser kata trainer, edit code, run sample tests, submit | Interactive challenges and project tests | Editor/run/test loop must be central and fast |
| Feedback | Automated analysis and human mentoring | Tests and community feedback/solutions | Test pass/fail and curriculum progression | Deterministic feedback first; AI critique should be evidence-based and optional |
| Progress | Track completion and unlocked exercises | Rank and Honor are distinct progress/reputation systems | Curriculum/project/certification completion | Personal mastery should distinguish skill evidence from activity/reputation |
| Recommendation | Track structure guides next exercise | Personal trainer uses selected language/focus; skip is allowed | Curriculum sequence | Recommend one next exercise with reason; learner can skip/search freely |
| Community | Human mentoring and contributions | Community kata, comments, voting, leaderboards | Large learner community | Defer social/community moderation; it is expensive and not core to first learning loop |
| Breadth | 85 languages / 8,953+ exercises reported on current site | 55+ languages claimed on current homepage | Broad multi-domain curriculum | Do not chase breadth; start with one high-quality language vertical |
| Business model | Independent, community-funded, free forever | Commercial/community platform with optional progression mechanics | Donor-supported nonprofit and free curriculum | Keep monetization undecided; avoid copying economics before cost per run is measured |

## 3. Detailed findings

### 3.1 Exercism — strongest learning-structure reference

Exercism's documentation explicitly distinguishes Learning Mode from Practice Mode. In Learning Mode, concept exercises unlock later learning and practice exercises; Practice Mode makes exercises available from the start. The learner can switch modes. The site describes tracks across 85 languages and reports more than 8,953 exercises, browser editor support, automated analysis and optional human mentoring.

Copy:
- a track is a coherent progression, not just a tag filter;
- explain the purpose and prerequisite of each exercise;
- allow a learner to opt into guided unlocking or unrestricted practice;
- make feedback and mentoring/hints attached to a specific attempt;
- keep track completion distinct from proven mastery.

Do not copy blindly:
- a large multi-language track maintenance burden;
- assuming every learner wants CLI-first workflows;
- requiring a mentor/community to make the product useful.

### 3.2 Codewars — strongest discovery and practice-loop reference

Codewars documents a Personal Trainer that recommends a kata based on language and focus area. Learners can skip a suggestion without penalty and can search the full catalogue by difficulty, tags and progress. The kata trainer combines the statement, editor, sample tests, output and past solutions. Its gamification separates Rank (kata-solving proficiency) from Honor (activity/contribution/reputation).

Copy:
- a one-click “next practice” entry point;
- explicit focus modes (fundamentals, topic practice, challenge) rather than a random feed;
- fast sample-test iteration;
- searchable catalogue with status filters;
- visible prior attempts and a clear skip path.

Adapt:
- use evidence-based skill mastery, not rank as a single proxy;
- keep activity/reputation separate from competence;
- retain competitive ranking, but make it pseudonymous, opt-out and separate from private mastery;
- do not reward volume, voting or social activity in a way that displaces learning.

### 3.3 freeCodeCamp — strongest curriculum and milestone reference

freeCodeCamp presents a self-paced curriculum, interactive challenges, projects and certifications. It is free and supported as a nonprofit/donor-funded initiative. Its public materials emphasize that meaningful progress requires sustained practice and project completion.

Copy:
- clear curriculum maps and milestones;
- projects that require integration of several concepts;
- visible completion criteria;
- a distinction between isolated drills and larger transfer tasks.

Do not copy blindly:
- a large certification framework before the content and assessment validity are proven;
- broad domain expansion beyond C;
- treating course completion as equivalent to job readiness.

## 4. Recommended product differentiation

1. **C-first depth:** arrays, strings, functions, recursion, pointers, structs, memory and undefined behavior explained accurately.
2. **Vietnamese-first clarity:** precise Vietnamese statements and explanations, with English terminology/code vocabulary alongside where useful.
3. **Three visualization layers:** Memmaid for conceptual algorithm diagrams (library identity pending); trace for actual variable/stack/heap state; debugger for interactive control. Keep their semantics distinct.
4. **Progressive hints:** learner chooses when to reveal; hint level informs later transfer measurement but never becomes a penalty.
5. **Mastery transparency:** show skill evidence, confidence/recency and what would improve the estimate; avoid opaque AI scores.
6. **Personal next step:** one recommendation plus a reason and a skip/search alternative.

## 5. Proposed discovery and recommendation design

Candidate filters: language, topic, prerequisite, difficulty, estimated duration, new/in-progress/solved/needs-review, and visualization availability.

Recommendation priority (initial rules, not ML):
1. due spaced-retrieval review for a weak/recently forgotten concept;
2. prerequisite gap blocking the learner's selected path;
3. next item in guided path;
4. a near-transfer item after a recent successful solve;
5. learner-selected focus or challenge.

Always display the reason, permit skip, and preserve open search. Avoid a black-box feed and avoid repeatedly recommending a task the learner skipped.

## 6. First release recommendation

Start with a narrow C fundamentals track and open-practice catalogue. A small number of thoroughly reviewed tasks is preferable to publishing all 1,000 items before tests, difficulty and prerequisite metadata are validated. Provide:
- first-session run without account for catalogue/sample code;
- save-progress account gate before durable submissions/history;
- curated guided path plus unrestricted catalogue;
- deterministic test loop;
- static progressive hints first; AI hints behind quotas and safety gates;
- mastery profile only after enough repeated evidence exists;
- no public solution forum, social feed, badges or certificates in MVP; ranking remains in scope under the separate ranking policy.

## 7. Open research questions (updated after user scope decisions)

Resolved by the user: public self-paced (not classroom); audience beginners aged 12–20; one owner-admin; C first; ranking retained; guest allowed with limited features; one initial container at 1 CPU with RAM cap TBD and one expected learner. Launch language is expected to be Vietnamese-first, but bilingual UI/terminology scope is not yet pinned.

Still open:
- Exact guest compile/run quota and abuse policy; whether guest execution should be disabled at launch.
- RAM cap and acceptable queue/compile latency under one CPU.
- Whether the first C path assumes basic computer literacy or starts with very small computer/algorithm concepts.
- Which source exercises should become the first C17 learning path after visual/spec review; current supplied PDF has 929 numbered items and 12 C++-only operator-overload tasks, not a verified set of 1,000 C exercises.
- Which tasks genuinely benefit from a conceptual Memmaid diagram (library identity pending), execution trace or debugger.
- Launch geography/data region and final under-16 consent/public-ranking safeguards.
- Future concurrency and whether the single-instance design should remain after usage evidence.
- Exact monetization/support model; defer until cost per learner/run is measured.

## 8. Sources

- Exercism track list and current claims: https://exercism.org/tracks
- Exercism Learning Mode / Practice Mode: https://exercism.org/docs/building/product/unlocking-exercises/
- Exercism product overview: https://exercism.org/
- Codewars personal trainer and kata discovery: https://docs.codewars.com/getting-started/finding-kata/
- Codewars kata trainer: https://docs.codewars.com/references/kata-trainer/
- Codewars rank and Honor model: https://docs.codewars.com/gamification/
- freeCodeCamp curriculum and self-paced model: https://www.freecodecamp.org/
