# Learning Design & Motivation Research — Classroom C Practice

- Research date: 2026-12-04 ICT
- Status: RESEARCH / DESIGN RECOMMENDATIONS; no implementation authorized
- Scope: Beginner/intermediate C programming in a teacher-managed classroom
- Product principle: optimize retention, transfer and independent problem solving, not raw activity volume
- Evidence note: Findings summarize selected research. Product schedules, thresholds and pilot metrics are hypotheses to test, not universal pedagogical constants.

## 1. Executive synthesis

The platform should act as a structured practice coach, not a points-and-compiler website. Its main learning loop should be:

1. Retrieve: recall a concept or predict the result before revealing a worked example.
2. Plan: state input/output, constraints, edge cases and a short algorithm.
3. Construct: write or complete code.
4. Execute: compile/run and receive deterministic diagnostics.
5. Debug: identify the error class, propose a cause and test a correction.
6. Explain: summarize why the solution works and its complexity/limitations.
7. Transfer: solve a structurally related but non-identical problem without step-by-step help.
8. Revisit: retrieve the concept again after a delay and interleave it with related skills.

**Core recommendation:** make deterministic feedback immediate, hints progressive, worked examples fade away as competence grows, and mastery depend on repeated evidence across different tasks and time—not one score, one submission or one long session.

Gamification should support autonomy, competence and relatedness. Personal skill progress, useful feedback, learner choice and small-team collaboration are safer starting points than public absolute leaderboards, punitive streaks or XP per click/compile.

## 2. Research evidence

### 2.1 Retrieval, spacing and interleaving

Ruitenburg et al. (2026), a meta-analysis of 53 studies in authentic school classrooms (7,303 participants; 233 effect sizes), reported average positive effects:
- retrieval/testing practice: Hedges' g = 0.37;
- distributed/spacing practice: g = 0.20;
- interleaved practice: g = 0.40.

Effects were moderated by knowledge type, assessment format, feedback, retention interval and the spacing-to-retention interval. These are averages across classroom contexts, not guaranteed results for programming or a reason to force every learner onto one fixed timetable.

Design implications:
- Ask students to predict output, trace state, reconstruct a loop condition or recall a function contract before showing the answer.
- Revisit old topics in a later session rather than allowing a concept to disappear after a single assignment.
- After initial concept instruction, mix related problem types so the learner must decide which tool/algorithm applies.
- Keep immediate compiler/test feedback where it corrects a concrete coding error; do not interpret interleaving moderator findings as a reason to hide actionable diagnostics.

### 2.2 Worked examples and fading

Shin et al. (2023) randomly assigned 126 undergraduate novice programmers to four combinations of worked examples (traditional vs faded) and metacognitive scaffolding. The faded worked-example plus metacognitive-scaffolding group was most effective for programming problem-solving and self-regulation skills in that three-week study.

A 2023 review of programming worked examples identifies code tracing and code generation as two important example types, and discusses subgoals and incomplete examples as useful instructional patterns.

Design implications:
- Start a difficult concept with a complete, annotated example and a prediction question.
- Move to a partially completed program where the learner fills a missing branch, loop, function or pointer operation.
- Then ask for an independent solution to a related problem.
- Prompt the learner to plan, monitor and evaluate: “What do you expect?”, “What evidence contradicts that?”, “What will you test next?”
- Keep examples close to the problem's learning objective; do not overwhelm a beginner with full production-quality code before the underlying concept is understood.

### 2.3 Debugging interventions

A systematic review of debugging interventions in computing education reviewed 43 papers (2010–2022). Common intervention types included metacognitive scaffolding, simplifying tasks, constraints and hints. Scaffolding appeared in 28 papers (65%). Reported improvements often concerned debugging accuracy, efficiency and self-efficacy, but transfer after scaffolding removal and durable adoption of systematic debugging habits were less consistently demonstrated.

Design implications:
- Teach a repeatable debugging routine, not simply “ask AI”.
- Ask the learner to classify the failure: syntax/compile, input parsing, control flow, state/logic, bounds, pointer/lifetime, output contract, performance.
- Ask for a hypothesis and a minimal experiment before offering a fix.
- Give one actionable next step; avoid rewriting the whole solution.
- Gradually remove prompts and measure whether the learner can debug a new problem unaided.

### 2.4 Spaced practice in programming

A programming-practice study with 200 freshmen compared encouragement to practice at different intervals (three vs seven days) while holding the number of questions constant. The shorter-interval group performed better on the final exam and several intermediate indicators in that context. A separate online-programming study reported that self-selected spaced practice predicted quiz performance positively, while incentive-based spacing showed more complex within-person and between-person relationships.

Design implications:
- Make returning to old skills easy and visible.
- Let students choose a review window or accept a suggested one.
- Start the first pilot with configurable 1-, 3-, 7- and 14-day review prompts as a test schedule only. Do not claim these intervals are universally optimal.
- Measure whether learners return and whether they retain/transfer, not only whether they click a reminder.

### 2.5 Motivation and gamification

Li, Hew and Du (2024) meta-analysis covered 35 interventions and 2,500 participants. It found a small positive effect of gamification on intrinsic motivation (Hedges' g = 0.257). Effects were larger on perceived autonomy and relatedness, while perceived competence changed only minimally (g = 0.277, close to the significance boundary). The authors identify lack of perceived competence and lack of autonomy as challenges in gamified learning.

A separate 2024 systematic review of leaderboard studies in higher education (20 articles, 22 studies and 29 interventions) found that leaderboards can help motivation, engagement and performance, but outcomes depend heavily on design; many included studies were short, and results are not automatically generalizable to secondary-school contexts.

Design implications:
- Support autonomy through a choice of practice path, challenge level and optional challenge tasks.
- Support competence through visible skill progress, appropriately sized steps and informative feedback.
- Support relatedness with pair debugging, small cohort goals, peer explanations and teacher feedback.
- Do not assume XP, badges or a leaderboard itself produces programming competence.
- Keep public ranking optional/off by default; prefer personal improvement or small-team/cohort milestones.
- Avoid punitive streak loss and rewards that encourage unnecessary submissions or suppress help-seeking.

## 3. Proposed learning loop

### Phase A — before coding (retrieval and planning)

For each problem:
1. Display the objective, prerequisites, examples and constraints.
2. Ask one low-stakes recall/prediction prompt where appropriate.
3. Ask the learner to identify:
   - required input and output;
   - relevant data types and constraints;
   - likely edge cases;
   - one algorithm outline or pseudocode.
4. Allow “I need a worked example” without academic penalty in practice mode.

The learner should be able to skip the planning scaffold in advanced mode. Planning should teach a habit, not become mandatory bureaucracy on every trivial exercise.

### Phase B — code and run

Keep the C edit/compile/run flow short:
- compile output distinct from runtime output;
- stdin handling and sample cases visible;
- compiler warnings visible and explained;
- deterministic test result separated from style/AI commentary;
- no artificial delay before useful diagnostic feedback.

Expose one-click access to relevant reference material without replacing the student's own reasoning.

### Phase C — debug

For a failing submission, the default tutor sequence should be:
1. Name the failure category using compiler/test/runtime evidence.
2. Point to the smallest relevant location or condition.
3. Ask the student to predict what should happen.
4. Ask for one hypothesis.
5. Suggest a minimal experiment or boundary case.
6. Only then reveal a partial correction or worked example according to the hint policy.

A student may request a direct explanation, but practice mode should make the progressive path the default and exam mode must follow teacher policy.

### Phase D — reflection and transfer

After a successful solution:
- ask one short “why does this work?” or “what invariant is maintained?” question;
- record a concise learner-authored explanation, optionally using a template;
- ask a near-transfer question with a changed constraint/input size/data shape;
- revisit the skill later with a mixed retrieval item.

For C, transfer problems can vary:
- loop direction and boundary conditions;
- array traversal vs pointer arithmetic;
- return-value design vs mutation through pointer parameters;
- recursion base case or call-stack reasoning;
- safe allocation/free ownership;
- same algorithm with different input scale.

## 4. Progressive hint contract

Use a versioned hint ladder. The exact content and availability are teacher-controlled by practice/assignment/exam policy.

| Level | Hint form | Example purpose | Independence signal |
|---|---|---|---|
| H0 | Clarify statement | Explain an ambiguous term or input/output requirement | No algorithm help |
| H1 | Concept reminder / question | Recall a loop invariant, array index range or function contract | Student still selects approach |
| H2 | Diagnostic localization | Identify the failing test category, line/condition or suspicious state | Student forms a hypothesis |
| H3 | Decomposition | Break task into smaller steps or suggest pseudocode structure | Student implements algorithm |
| H4 | Partial worked example | Show analogous code or fill one missing block | Student adapts it |
| H5 | Full worked solution / detailed walkthrough | Reveal a full solution where teacher allows | Treat as study exposure, not independent mastery |

Policy:
- Practice: H0–H4 readily available; H5 allowed after a deliberate attempt or explicit request, with a later independent transfer task.
- Homework: teacher can cap hint depth, require a student hypothesis before H2/H3, and decide whether H5 is allowed.
- Exam/graded assessment: teacher defines whether AI and hints are disabled, narrowly enabled or explicitly permitted.
- Do not secretly penalize the academic grade simply because a learner asks for help.
- Record which level was exposed, not private conversation content unrelated to the task.
- A high-level hint should lower confidence in an “independent mastery” claim for that attempt, but it should not label the learner as weak or dishonest.
- Mastery can recover through later hint-free retrieval and transfer.

AI response contract:
- return the hint level and one objective;
- use only the current problem/version, allowed public tests and visible learner code/diagnostics;
- never expose hidden tests, answer keys, other students' work or teacher-only rubric notes;
- never assert a diagnosis that is not supported by code/compiler/test evidence;
- use the user-specified Memmaid integration only for conceptual flow diagrams after its package/API is verified, and clearly distinguish diagrams from actual execution traces;
- if unsure, ask the learner to run a discriminating test rather than hallucinating a cause.

## 5. Mastery model

Do not equate one accepted submission with durable mastery. Use a skill graph with prerequisite relationships and evidence over time.

### 5.1 Evidence dimensions

For each skill, aggregate evidence from:
- correctness on distinct problems;
- task difficulty and transfer distance;
- number and type of attempts;
- highest hint level exposed;
- ability to explain a solution or predict program behavior;
- delayed retrieval after a time gap;
- ability to debug an unseen failure category;
- consistency across more than one session.

Do not treat compile count, typing speed, time-on-task or a single error as an ability measure.

### 5.2 Provisional mastery states

| State | Meaning | Learner action |
|---|---|---|
| Introduced | Content seen, little independent evidence | Try a guided problem |
| Practicing | Some correctness, still needs scaffolding | Work another same-skill task |
| Provisional | Repeated independent correctness on distinct tasks | Attempt near transfer |
| Demonstrated | Correct on varied tasks and at least one transfer task | Schedule delayed retrieval |
| Retained | Later retrieval/transfer successful after delay | Move to maintenance/interleaving |
| Needs refresh | Delayed retrieval failed or misconception reappeared | Revisit prerequisite and practice |

These are product states, not validated psychological diagnoses. The pilot must test whether teachers and students find them understandable and useful.

### 5.3 Provisional evidence rule for pilot

A starting hypothesis, to be calibrated with teachers:
- at least three independent successful demonstrations across at least two distinct problems;
- at least one problem is a near-transfer task;
- at least one demonstration occurs in a later session (not a single long sitting);
- at least one later retrieval check occurs without H3–H5 assistance.

Do not convert this directly into an exam grade. Show the evidence trail and allow teacher correction. A skill can be “provisional” when the learner has not yet had a fair chance to demonstrate transfer.

## 6. Scheduling and interleaving

Suggested pilot policy (adjustable, not a universal optimum):
- First revisit: next day or next available session.
- Second revisit: around day 3.
- Third revisit: around day 7.
- Maintenance revisit: around day 14 or before the next related unit.

Schedule should adapt to actual recall:
- correct and confident: increase spacing;
- correct but slow/uncertain: keep moderate spacing;
- incorrect: show targeted explanation, then a near-term retry and later spaced revisit;
- high hint dependency: offer a simpler prerequisite task, then a later hint-free transfer;
- repeated misconception: teacher receives an intervention cue.

Interleave only after enough initial exposure. Example: introduce for loops and while loops separately, then later mix tasks where the learner must choose the construct; mix arrays and pointer-based traversal after each has been taught; combine functions, arrays and input constraints in later integrated problems.

## 7. Motivation mechanics

### Recommended first-release mechanics

1. **Personal skill map:** concepts and prerequisite path; student controls which optional practice path to take.
2. **Progress based on evidence:** unlock a new concept or show “retained” when evidence supports it, not when XP crosses an arbitrary number.
3. **Small milestones:** first independent solution, successful transfer, safe pointer handling, delayed retrieval recovered.
4. **Learner choice:** choose one of several equivalent practice tasks or a challenge level.
5. **Reflection and peer learning:** optional pair debugging, explanation sharing and small-team class goals.
6. **Visible next step:** explain why a review is suggested and let student choose from reasonable times.

### Avoid by default

- Public absolute leaderboard across the whole class.
- Loss-framed streaks or public shame for missed days.
- XP for every compile, run, hint click or time spent.
- Speed-only rankings that reward fast typing or prior experience.
- Badges for submitting many low-quality attempts.
- Hidden penalties for asking for help.
- AI-generated praise unsupported by evidence.
- A single global score presented as the learner's programming ability.

A leaderboard may be trialed later only when the teacher opts in, criteria are transparent, low performers are not exposed, the goal is collaborative or self-referenced, and the platform checks whether it harms motivation or participation.

## 8. Teacher intervention and class analytics

Teacher view should prioritize educationally actionable patterns:
- concept with many students failing the same hidden/public test category;
- common compile-time misconception;
- students who have not had another chance after a failed attempt;
- students with high hint use but no later transfer opportunity;
- students who repeatedly pass guided examples but fail mixed transfer;
- students whose performance has improved after a review.

Do not classify a student as disengaged or cheating from a long idle period, paste event, tab change, short completion time or a few edits. Present observations with uncertainty and context. A teacher should be able to inspect the evidence, add context and override the system's suggestion.

## 9. Evaluation and pilot design

### 9.1 Six-week classroom pilot

Use a 30-problem independently authored or rights-cleared corpus across four to six skill clusters.

- Week 0: baseline diagnostic on core C concepts; brief self-efficacy/self-regulation survey.
- Weeks 1–2: guided examples, planning prompts and deterministic feedback; introduce H0–H3.
- Weeks 3–4: fade examples, increase mixed practice and transfer tasks; add optional H4.
- Week 5: delayed retrieval and debugging task with fewer scaffolds.
- Week 6: post-test with unseen near-transfer problems and learner/teacher feedback.

This is a pilot schedule, not a claim that six weeks is the ideal duration. Use a comparison group or staggered rollout only if the class size and teaching context allow a fair design. Without an appropriate comparison, report feasibility and within-cohort change, not causal effectiveness.

### 9.2 Primary outcomes

- pre/post performance on aligned concept tests;
- delayed retention after 2–3 weeks;
- success on unseen near-transfer problems;
- independent correctness after hints are faded;
- debugging accuracy and time to a correct diagnosis;
- ability to explain a solution/invariant;
- teacher-rated code clarity using a shared rubric;
- student self-efficacy and perceived autonomy/competence.

### 9.3 Secondary operational outcomes

- practice return rate and spacing compliance;
- time from open to first successful run (descriptive, not ability score);
- compilation/test latency and queue wait;
- hints by level and subsequent transfer results;
- percentage of students who complete a review;
- teacher/TA grading and intervention time;
- support requests and accessibility issues.

Separate engagement metrics (sessions, runs, reminders opened) from learning-effectiveness metrics (retention, transfer, independent debugging). Engagement is an intermediate signal, not proof of learning.

### 9.4 Evaluation quality

- pre-register learning outcomes and scoring rubric before the pilot;
- use equivalent but non-identical pre/post and delayed tests;
- have at least two teachers double-score a subset of open-ended/code-quality work;
- report inter-rater agreement and disagreements;
- disaggregate by prior programming experience and accessibility needs where lawful/appropriate;
- inspect whether hint policy or gamification has different effects for beginners and advanced learners;
- document sample size and avoid overclaiming from small groups.

## 10. Privacy and data boundaries

This learning model does not require raw keystrokes or device-wide surveillance.

Collect only what is needed and explain it:
- submission snapshots and their timestamps;
- compile/run/test outcomes and compiler warnings;
- explicit hint-level exposure and learner actions within the task;
- coarse session activity sufficient to estimate task time, with idle periods treated cautiously;
- optional planning/reflection artifacts submitted by the learner;
- teacher feedback and mastery evidence.

Do not collect:
- raw key-by-key content or timing streams;
- clipboard contents;
- unrelated applications, browser tabs or device activity;
- screenshots or background webcam/microphone telemetry;
- secret behavioral scores that students and teachers cannot inspect.

Allow a learner to see the evidence contributing to a mastery label and request correction. Retain data only as long as required by the institution's educational purpose and policy.

## 11. Decisions for the product plan

1. Use a retrieval → plan → construct → debug → explain → transfer → revisit learning loop.
2. Start with worked examples and fade support toward independent C problem solving.
3. Use deterministic, prompt compile/test feedback and progressive diagnostic hints.
4. Track hint exposure as an independence context, never as a morality or misconduct marker.
5. Model mastery as multi-session, multi-problem evidence including delayed retrieval and transfer.
6. Make spaced/interleaved practice configurable and evidence-driven; start with a pilot schedule, then adapt.
7. Make gamification autonomy/competence/relatedness-oriented; do not reward clicks or speed.
8. Keep public leaderboards off by default.
9. Evaluate with delayed retention and unseen transfer, not engagement-only metrics.
10. Keep telemetry privacy-preserving and auditable.

## 12. Sources reviewed

- Ruitenburg et al. (2026), [A Meta-Analysis of the Effectiveness and Boundary Conditions of Retrieval Practice, Distributed Practice, and Interleaved Practice in Authentic School Classrooms](https://link.springer.com/article/10.1007/s10648-026-10207-x) — 53 studies, 7,303 participants, moderators.
- Li, Hew & Du (2024), [Gamification enhances student intrinsic motivation, perceptions of autonomy and relatedness, but minimal impact on competency](https://link.springer.com/article/10.1007/s11423-023-10337-7) — meta-analysis of 35 interventions.
- Shin et al. (2023), [The Effects of Worked-Out Example and Metacognitive Scaffolding on Problem-Solving Programming](https://journals.sagepub.com/doi/full/10.1177/07356331231174454) — randomized study of 126 novice programmers.
- Muldner, Jennings & Chiarelli (2023), [A Review of Worked Examples in Programming Activities](https://eric.ed.gov/?id=EJ1381113) — code-tracing, code-generation, subgoals and incomplete examples.
- Yang et al. (2024), [Decoding Debugging Instruction: A Systematic Literature Review of Debugging Interventions](https://dl.acm.org/doi/10.1145/3689124) — 43 papers, scaffolding, hints and transfer concerns.
- Li et al. (2021), [Evaluation of a Practice System Supporting Distributed Practice for Novice Programming Students](https://journals.sagepub.com/doi/10.1177/21582440211032130) — 200-freshman practice-spacing study.
- Zhang, Paquette & Hu (2024), [Academic procrastination, incentivized and self-selected spaced practice, and quiz performance in an online programming problem system](https://www.sciencedirect.com/science/article/pii/S0360131524001275).
- [The use of leaderboards in education: A systematic review of empirical evidence in higher education](https://onlinelibrary.wiley.com/doi/full/10.1111/jcal.13077) — 2024 review of 22 studies/29 interventions.
- Wang et al. (2024), [A systematic review and meta-analysis of self-determination-theory-based interventions in the education context](https://doi.org/10.1016/j.lmot.2024.102015).

---
This report records learning-design research and product recommendations only. No telemetry, grading, student data or product code was implemented or changed.

---

## Scope note — 2026-12-04

Apply this learning design to individual self-directed learners, not a teacher-managed classroom. Learners choose guided or open practice, and personal mastery/review replaces class-level progress and teacher intervention. The learning principles remain applicable; the original classroom cohort pilot assumptions are not current scope.

## Ranking scope supersession — 2026-12-04

Earlier recommendations to keep public leaderboards off by default were written for the classroom pilot and are superseded by the user's explicit requirement to retain competitive ranking. Ranking remains a first-class feature, but implement it as pseudonymous/opt-out and distinct from private mastery. Use topic/level micro-rankings and seasons; do not reward speed, raw submission volume, hint avoidance or time-on-site. The empirical leaderboard review cited in the new addendum is based on higher-education studies, so effectiveness for ages 12–20 must be validated rather than assumed. See `2026-12-04-deployment-ranking-child-safety.md`.
