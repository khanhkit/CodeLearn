# Self-Learning Roadmap & Decision Gates

- Date: 2026-12-04
- Status: ACTIVE LOCAL POC IMPLEMENTATION; public/production gates remain open
- Product: public self-learning code practice, single administrator, C-first

## 1. Delivery strategy

Build evidence in this order: content quality → first practice loop → safe execution → learner continuity → useful learning guidance → differentiation. Do not build every envisioned feature before confirming that learners return and learn from the core C practice loop.

## 2. Phase 0 — resolve product-critical unknowns

Required outputs:
- visually inspect the user-provided PDF (cover/rights page and representative text/code/formula pages); reconcile 929 numbered IDs against the 1,000 claim and missing Chapter 9;
- confirm launch geography, operator model, hosting/data region and legal classification for learner ranking/AI processing;
- estimate initial/peak concurrent runs and acceptable latency;
- define exact guest quotas and the guest-to-account history handoff;
- confirm the proposed C17 standard and pin an exact compiler image/version after disposable runner validation;
- define an operating-cost ceiling and whether the service is free, donation-supported or paid;
- decide whether mobile is read-only, lightweight edit, or full IDE at launch.

Gate: no production architecture commitment until these constraints are known. The original encrypted mirror remains restricted; the later user-provided PDF has a raw block extraction, but visual QA, OCR of the image-only cover, completeness reconciliation and exercise normalization remain open.

## 3. Phase 1 — content and learning design proof

- Import POC v3/standalone batch metadata through an adapter; preserve original PDF provenance, source hash, raw page offsets and duplicate links.
- Visually verify and review a representative subset (30 problems) from POC-normalized tasks and the raw PDF; seed candidates 77/82/88/122 already have archived C references/test assets but need C17 reruns and technique/rights review.
- Normalize source attribution, statement, I/O, constraints, examples, concepts and difficulty.
- Define public/hidden tests and independently verify reference solutions.
- Select 10–12 tasks across core C concepts and review them for clarity and test coverage.
- Create a short C fundamentals path plus open-practice catalogue.
- Draft progressive deterministic hints; AI hints remain optional/deferred.

Gate: every published exercise has a complete contract, tests, provenance, reviewer status and no unresolved ambiguity.

## 4. Phase 2 — core solo practice vertical slice

- Public catalogue and exercise detail.
- C editor and compile/run with stdin/stdout/stderr separation.
- Sample tests and private hidden-test execution.
- Immutable source snapshots and attempt history for registered users.
- Responsive layout and accessible editor/diagnostic fallback.
- Single-admin content publication and operational controls.
- Admin learner directory and private per-learner results/progress view.
- Competitive ranking event ledger and versioned scoring rules, separate from mastery.
- Guest mode with limited compile/run quota, no persistent history and no ranking eligibility.

Gate: complete practice loop is reproducible, usable and safe under isolated testing. Admin access is audited; ranking rules are published and abuse-resistant; guest limits are enforced. No public untrusted execution until threat-model release gates pass.

## 5. Phase 3 — learner continuity

- Personal dashboard and saved progress.
- Guided path and unrestricted practice mode.
- Skill taxonomy and transparent evidence timeline.
- Simple next-task rules with visible reason and skip option.
- Basic spaced review prompts with learner controls.

Gate: mastery does not display a false percentage when evidence is sparse; recommendation quality is tested against real learner outcomes.

## 6. Phase 4 — AI and visualization differentiation

- Progressive AI hints with strict non-spoiling policy, per-user quota and spend cap.
- AI code-quality feedback tied to exact source lines and rubric evidence; advisory only.
- Memmaid conceptual diagrams with strict rendering configuration and size/time limits.
- Optional execution trace for supported small C examples after external data/privacy review.
- Interactive debugger only after users demonstrate demand and a supported engine can meet isolation/accessibility requirements.

Gate: AI feedback is useful, calibrated, safe, affordable and clearly separated from deterministic correctness. Diagram correctness is reviewed; trace semantics are not confused with debugger behavior.

## 7. Phase 5 — public beta and growth

- Public signup and abuse operations.
- Account export/deletion and retention workflows.
- Admin support/report queue and audit log.
- Observability for compute, cost, latency, abuse and incidents.
- User research on activation, return, retention and transfer.
- Child/minor safety and privacy review for ages 12–20; parent/legal-representative workflow where required.
- Ranking opt-in, pseudonym and age-sensitive visibility controls.
- Consider additional languages only after the C content/execution pipeline is repeatable.

Gate: support burden, cost per active learner and cost per 1,000 runs are sustainable; no unresolved critical sandbox/privacy findings.

## 8. Explicitly deferred

- Classroom/LMS, teachers, TAs, schools, rosters, gradebook and LTI.
- Multi-tenant organization model.
- Public discussion, user-generated exercises and community solutions.
- Social graph, public messaging, streak penalties and XP-for-clicks. Competitive ranking is retained under the separate ranking policy.
- Certificates, competitions and paid plans.
- Multiple languages before C quality gates pass.
- Custom trace engine or custom debugger before the core practice loop proves the need; custom judge code is deferred behind security/provider validation.
- AI-generated tests as the sole correctness authority.

## 9. Stop/go decision gates

| Gate | Required evidence | Stop condition |
|---|---|---|
| Content | Verified source, clear statements, tests, reviewed solutions | Ambiguous specs or unverified provenance |
| Learning | Delayed retrieval/transfer signal, learner usability | Activity rises but independent competence does not |
| Execution | Isolation, quotas, cleanup, reproducibility, load and cost | Sandbox or resource controls fail |
| AI | Rubric agreement, useful feedback, low harmful leakage, budget | Hallucinated grading, solution leakage or runaway spend |
| Privacy | Age/jurisdiction/data-flow/retention decisions | No lawful/transparent processing basis or deletion path |
| Operations | Admin recovery, monitoring, incident runbooks | Single-operator service cannot be recovered safely |

## 10. Current status

Local POC implementation is now authorized and in progress. No public deployment, production runtime, KitControl issue, worker, claim or lease was created or changed. The user-provided PDF has been extracted at raw block level and indexed to 929 numbered items; statements are not normalized or publication-ready, and visual review/cover OCR remain pending. The host filesystem was observed at 95% used; avoid large installs/builds on that host.


## Diagram dependency correction — 2026-12-04

The active requirement is the user-specified Memmaid library for optional AI-hint algorithm diagrams. The exact package/repository/API is not verified; Mermaid.js is not assumed to be the same library. Use a provider adapter and text fallback until identity is confirmed.


## POC reuse update — 2026-12-04

The current content proof should start from recovered POC packages rather than re-authoring all exercise metadata. The 1,000-record v3 index is 929 PDF source +71 original-authored; 101 catalog records have historical local reference evidence; 316 more source tasks have standalone batch evidence but are not merged into v3. A versioned schema adapter and C17 revalidation are required before treating any archived evidence as current product readiness. See `poc-reuse/POC-REUSE-AUDIT.md`.
