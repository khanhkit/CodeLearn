# Beginner Learning Experience — Ages 12–20, C-First

- Date: 2026-12-04
- Status: RESEARCH SYNTHESIS / DESIGN PROPOSAL
- Audience: people new to programming, ages 12–20
- Product: public self-paced practice; one administrator; C first

## 1. Design implication

The product must not assume prior programming knowledge, command-line familiarity, mathematical confidence or knowledge of English programming terminology. It should teach the learner how to start, how to interpret an error, and how to reason about a small program before expecting independent problem solving.

Do not make the UI childish. Use a clear, respectful, modern interface suitable for a 12-year-old beginner and a 20-year-old learner. Keep instructions plain-language and progressively introduce technical vocabulary.

## 2. A staged practice progression

### Stage A — recognize and predict
- Read a tiny C program with line numbers and syntax highlighting.
- Predict the output or next variable value before running it.
- See one concept at a time: statement, variable, expression, input/output.
- Use a short trace to show how values change.

### Stage B — complete and arrange
- Fill one missing expression/statement in a working program.
- Arrange code blocks (Parsons-style) into a correct sequence.
- Explain why a line belongs before/after another line.
- Use this as optional scaffolding, not a permanent replacement for writing code.

### Stage C — modify a worked example
- Start with a complete example and change one requirement.
- Ask the learner to predict what will change.
- Fade provided code in steps as the learner demonstrates competence.
- Prompt a short self-explanation about the key step or invariant.

### Stage D — write independently
- Present a small, precise problem with examples, constraints and I/O format.
- Provide an optional plan/subgoal checklist before code.
- Compile/run sample tests; then submit to hidden tests.
- Give feedback that distinguishes syntax, compile, runtime, logic and edge-case failures.

### Stage E — transfer and debug
- Give a structurally similar task with different surface wording/data.
- Ask the learner to inspect a failing trace or repair a bug.
- Revisit later with a spaced retrieval task.
- Use hint-free transfer as one evidence source, not as a punishment or ranking penalty.

## 3. Error feedback contract

For every compiler/runtime/test failure, present:
1. **What happened:** plain-language classification (syntax/compile, runtime, wrong output, timeout, resource limit).
2. **Where:** file and line/column where reliable; do not invent a location for runtime/logic failures.
3. **Why it may happen:** one likely cause tied to the actual diagnostic/test evidence.
4. **Next action:** one concrete check or question, not the full solution.
5. **Learn more:** optional explanation, glossary and progressive hint.

Avoid generic “wrong answer” where a safe, useful distinction is available. Do not expose hidden test input/output. Avoid AI feedback that fabricates compiler diagnostics or claims a fix is guaranteed.

## 4. Beginner-specific content design

- Keep first exercises short and narrowly scoped; introduce one new concept at a time.
- State preconditions, input format, constraints and expected output explicitly.
- Include examples that expose common boundary cases without leaking all hidden tests.
- Teach debugging and reading diagnostics as first-class skills.
- Include traceable examples for loops, arrays, function calls, recursion, pointers and structs.
- Explain memory/pointer concepts with diagrams before expecting complex pointer code.
- Keep mathematical prerequisites explicit; do not make hidden algebra difficulty the real challenge of a C exercise.
- Use Vietnamese-first explanations with consistent English terms in parentheses where helpful.
- Offer optional keyboard/editor help; do not assume desktop keyboard shortcuts on mobile.

## 5. Use hints without shame

A progressive hint ladder should move from orientation to a stronger scaffold:
1. Restate the goal and identify the concept.
2. Ask a guiding question about inputs/state/loop condition.
3. Suggest a subgoal or invariant.
4. Show a partial structure or pseudocode.
5. Reveal a worked example or solution explanation only when requested.

Hints should be available on demand. Record hint exposure only as learning context. Do not subtract ranking points or mastery automatically because a learner asked for help.

## 6. Evidence base and limits

- A 2023 study with 126 undergraduates found faded worked examples plus metacognitive scaffolding most effective among the tested conditions for programming problem solving and self-regulation. This supports testing fading/scaffolding, but the sample was undergraduate and Python-based; it is not direct proof for C learners aged 12–20.
- A 2020 open-access study on subgoal-labeled worked examples reports that explicit functional subgoals can reduce novice cognitive load and help transfer, while acknowledging context and design effects.
- A 2022 ACM study of adaptive Parsons problems found they can help novices decide where to start, get unstuck and debug; its later classroom study did not show a significant pre/post learning gain, so treat Parsons tasks as optional scaffolds rather than a universal solution.
- A 2026 preregistered experiment (N=250) reported practice-based programming instruction with immediate feedback outperformed video watching on a novel code-generation test; code-writing practice produced the highest performance among the tested conditions. Do not infer that AI feedback itself caused the gain; the treatment bundled practice and feedback.
- A 2019 systematic review of introductory programming research identified problem-solving, motivation/engagement and syntax as recurring novice challenges; its evidence base focused on higher education.

## 7. MVP recommendations

Include in MVP:
- tiny predict-the-output and variable-trace items;
- a few fill-in-the-gap / code-ordering scaffolds;
- worked examples with faded steps;
- independent write-code problems;
- specific compiler/test feedback;
- optional progressive hints;
- a “why did this fail?” explanation tied to real evidence.

Defer:
- a full block-based programming language;
- a full visual no-code editor;
- adaptive AI curriculum generation;
- psychometric learner profiling;
- automated age-based difficulty classification.

## 8. Sources

- Shin et al. (2023), Effects of Worked-Out Example and Metacognitive Scaffolding: https://doi.org/10.1177/07356331231174454
- Margulieux et al. (2020), Reducing withdrawal and failure rates with subgoal-labeled worked examples: https://doi.org/10.1186/s40594-020-00222-7
- Ericson et al. (2022), Using Adaptive Parsons Problems to Scaffold Write-Code Problems: https://doi.org/10.1145/3501385.3543977
- Gold, Gill & Tjaden (2026), Less Talk, More Code: https://escholarship.org/uc/item/6vq9j198
- Medeiros et al. (2019), Systematic Literature Review on Introductory Programming: https://eric.ed.gov/?id=EJ1214650
- Cognitive Load Theory in Computing Education Research (2022): https://doi.org/10.1109/TE.2021.3127215
