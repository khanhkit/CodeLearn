# Deployment, Ranking & Child-Safety Addendum

- Date: 2026-12-04
- Status: USER-CONFIRMED CONSTRAINTS + RESEARCH DESIGN; no implementation/deployment
- Canonical scope: `2026-12-04-public-self-learning-scope-decision.md`

## 1. User-confirmed requirements

- Target audience: beginner programmers aged 12–20.
- One administrator (the owner) can inspect learner results and manage every learner account.
- Competitive ranking is retained.
- Guests are allowed, but feature-limited.
- The user intends to create one Docker container on KitMCP with a ceiling of 1 CPU core and a RAM cap selected by the user.
- Initial expected load is one learner; future concurrency is unknown.
- The user-provided 70-page PDF has since been supplied and raw-extracted. It exposes 929 numbered markers (1–929), not yet visually verified or normalized; 12 explicit C++ operator-overload items were found and 917 items remain language-unclassified. See `2026-12-04-pdf-extraction-audit.md` and `2026-12-04-corpus-language-audit.md`.

## 2. Guest capability policy

Guest should be useful enough to try the product but deliberately non-persistent and low-cost.

| Capability | Guest | Registered learner |
|---|---|---|
| Browse catalogue and read statements | Yes | Yes |
| View public examples and public explanations | Yes | Yes |
| Use editor locally/in browser | Yes | Yes |
| Compile/run | Small, short-lived quota | Higher bounded quota |
| Hidden-test submission | No or very small trial allowance | Yes, quota-controlled |
| Save code/history across sessions | No | Yes |
| Learning path and mastery profile | Local/session-only preview | Persistent |
| AI hints | Off or one small demo | Per-user quota |
| Ranking | Not eligible | Eligible after minimum anti-abuse threshold |
| Public profile | No | Pseudonym, opt-in |
| Admin inspection | No durable learner record | Full private admin view with audit |

Do not collect a full date of birth simply to provide guest access. Guest sessions still create possible personal data through IP/security logs; minimize, shorten retention and disclose operational logging. Do not make anonymous compute a free public API.

## 3. Ranking design — keep it, but make it fair

### Separate score systems

1. **Competitive score/rank:** visible game layer, deterministic and explainable.
2. **Mastery profile:** private learning evidence by skill; not a public competition score.

Do not collapse them into one number. A learner may rank highly through consistent challenge completion while still having a skill gap; another may show strong mastery without wanting public competition.

### Candidate scoring rules for a first design

- Points for first accepted solution on a problem, weighted by reviewed difficulty.
- Smaller capped points for later independent transfer/challenge variants, not repeated identical submissions.
- No points for opening pages, running code, clicking hints, time spent or raw submission count.
- No direct hint penalty. Record hint exposure as context for mastery/transfer, not as a moral or ranking penalty.
- Speed may be a tie-breaker only within a generous correctness/resource-valid window; never reward unsafe rushed code or penalize accessibility needs.
- Deduplicate repeated problem versions and prevent score farming via trivial test edits or multiple accounts.
- Publish a clear score formula, season dates, eligibility and appeal/correction policy.

### Leaderboard surfaces

- Global/season ranking, with public pseudonyms only and opt-out.
- Beginner-friendly micro-rankings by topic or level, not a public “last place” wall.
- Personal best and personal progress as a noncompetitive alternative.
- Do not expose exact age, legal name, email, school, location, code, hints or private mastery evidence.
- Avoid displaying a minor's real-world identity or exact age. Consider excluding under-16 accounts from public ranking by default until jurisdiction-specific consent and safeguarding are resolved.
- Avoid direct messaging, public comments and social graph in MVP; they create moderation and child-safety burdens unrelated to core practice.

Research caveat: the 2024 systematic review of educational leaderboards found mixed but potentially positive effects depending on design; its included studies were all in higher education, so applying its conclusions to 12–20-year-olds is an extrapolation. Use a controlled pilot and learner feedback rather than claiming evidence of benefit for this exact age group.

## 4. Sole-admin control surface

Admin can:
- list/search/filter all learner accounts and guests only to the extent retained;
- view per-learner accepted/rejected submissions, test outcomes, source snapshots according to retention policy, progress, mastery evidence, hints revealed and ranking history;
- suspend/reactivate accounts, reset sessions, respond to reports and handle deletion/export requests;
- edit content, test suites, hints, reference solutions, ranking rules, quotas, AI budget and retention settings;
- adjust/correct ranking only with a recorded reason and before/after audit entry;
- view aggregate service health, queue and cost metrics.

Controls:
- MFA/passkey and short-lived admin session;
- admin interface/API separated from learner routes;
- private access only; never expose admin analytics via public endpoints;
- audit every access to source code, learner export, account suspension, deletion and ranking override;
- use purpose-limited access and avoid collecting information that the product does not need.

## 5. Child/minor safety — jurisdiction must be decided

### Vietnam

The Law on Children 102/2016/QH13 defines a child as a person below 16. Law 91/2025/QH15 on Personal Data Protection took effect 2026-01-01. Article 24 says legal representatives exercise children’s data-subject rights on their behalf (subject to the statutory exception) and that publishing/disclosing private-life or personal-secret information of a child aged 7+ requires both the child’s and legal representative’s consent. This is a targeted rule; do not overstate it as a blanket rule that every processing purpose always requires double consent. The actual legal basis, implementing decrees and service context need qualified review.

### Singapore

PDPC advisory guidance says a minor aged 13 or above will generally have sufficient understanding to consent on their own behalf in typical circumstances; it also recommends extra precautions for services directed at minors, including understandable notices and safeguards against unauthorized disclosure. This is guidance, not a universal age-of-majority rule. IMDA's designated social-media safety requirements have a specific scope and should not automatically be treated as applying to a code-practice platform.

### Additional Vietnam regulatory screening

Decree 356/2025/NĐ-CP, Article 21, lists services that process personal data, including scoring/ranking/evaluating data subjects (Clause 2), education software with monitoring elements such as attendance, recording, behavior scoring or emotion recognition (Clause 5), and automated AI/big-data processing (Clause 8). Articles 22–25 set conditions/certification requirements for organizations conducting business in personal-data-processing services. This does **not** by itself establish that an educational platform’s own internal learner leaderboard is a regulated standalone processing service; scope depends on the actual operator, business model and processing. However, because this product explicitly ranks learners and may use AI, obtain a qualified Vietnam legal assessment before public/commercial launch. Do not add attendance, webcam, behavior scoring or emotion recognition; they are outside the learning need and increase regulatory/privacy risk.

Decree 356 also specifies personal-data processing impact assessment and cross-border transfer assessment procedures. If learner data is collected in Vietnam and stored or processed on infrastructure/providers outside Vietnam (including external AI/trace services), map the full flow and have counsel determine the applicable assessment, filing, timing and exception requirements before launch.

Also screen Decree 147/2024/NĐ-CP on Internet services and cyber information. It contains specific rules for social-network services, including account information and parent/guardian registration for children under 16, and separate rules for online video games. A code-practice service with only an exercise catalogue and a read-only leaderboard is not automatically a social network or online game; classification depends on actual features and service model. Do not add public posting, sharing, messaging or community feeds without a legal classification review. Do not assume game-specific screen-time limits or account rules apply to this product without confirming its classification.

### Product controls independent of jurisdiction

- Age band only unless a legal requirement justifies exact DOB.
- Age-readable notice with plain language and clear purposes.
- Separate consent for optional AI processing, public ranking/profile and external code execution/trace providers.
- Parent/legal-representative workflow where required by applicable law.
- Public identity minimized: pseudonym, no age, school, contact or location.
- No direct messaging or open user-generated content in MVP.
- Report/block/appeal and account suspension tools for admin.
- Short retention for guest logs; defined retention for source snapshots and AI prompts.
- Data export/deletion and withdrawal flow that reaches backups/processor workflows as legally required.
- Child safety/privacy review before public launch; this addendum is not legal advice.

## 6. One-container / one-core capacity design

### What one core means

`--cpus=1` is a ceiling on CPU time, not a dedicated core guarantee or a load-balancing feature. All processes in the container share that budget: HTTP requests, DB work, compiler, test runner, AI orchestration and background tasks. A CPU-bound C loop can starve the UI unless execution is queued and tightly constrained.

### Initial scheduling model

- One app instance.
- One execution queue.
- One active compile/run/test job (`execution_concurrency=1`).
- FIFO or simple fair queue; one learner makes more elaborate scheduling unnecessary.
- Separate small request handling from execution process; never execute a job synchronously on the HTTP event loop.
- Queue timeout and cancellation; discard or terminate jobs exceeding hard wall/CPU limits.
- Cap source size, stdin, stdout/stderr, temporary disk, process count, memory and wall time.
- Set global stop switches for execution and AI independently.
- Record queue wait, job duration, timeout, memory peak, output truncation and worker crash.

### Container isolation warning

A Docker container is an outer deployment boundary, not automatically a safe sandbox for hostile C source. Do not run learner code as the app UID with access to app files, credentials, database sockets or host mounts. Do not expose `/var/run/docker.sock` to the app container to create job containers: Docker socket access is effectively host-level authority and would turn an app compromise into host control.

For one-container deployment, a same-container runner would still require strong per-job Linux isolation (dedicated unprivileged UID, user/mount/PID/network namespaces, seccomp, no capabilities, read-only base, bounded tmpfs, cgroup CPU/memory/PIDs, no network, no secrets, strict cleanup) and proof that the host kernel supports and enforces those controls. If this cannot be established, disable public compile/run rather than trusting a plain subprocess/container.

A safer later topology is app/control plane plus a separately isolated disposable execution worker boundary. It may be another container or VM, but must not share app secrets or writable volumes. This is a security boundary, not horizontal load balancing.

### RAM budget

The exact RAM cap is not yet specified. Do not guess it or set container limits now. Measure app baseline, compiler peak, test-runner overhead and DB/cache memory under the selected cap. Keep enough host headroom for KitMCP and other workloads. OOM kill behavior must not take down unrelated KitMCP services.

## 7. No Docker action in this research session

The user said they will create the container. This research does not create, start, stop, rebuild or reconfigure any Docker container/network/volume, and does not inspect or change unrelated KitMCP containers. No code implementation, public port, deployment, issue, claim or worker is created.

## 8. Sources

- Vietnam Law on Children 102/2016/QH13, Article 1: https://vbpl.moj.gov.vn/vanphongchinhphu/Pages/vbpqen-toanvan.aspx?ItemID=11044
- Vietnam Law on Personal Data Protection 91/2025/QH15, effective 2026-01-01: https://vanban.chinhphu.vn/?classid=1&docid=214590&pageid=27160
- Vietnam Decree 356/2025/NĐ-CP, Articles 18–25 (impact assessment, cross-border transfer, personal-data processing services): https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/01/356-nd.signed.pdf
- Vietnam Decree 147/2024/NĐ-CP (Internet services, social networks and online games): https://congbao.chinhphu.vn/tai-ve-van-ban-so-147-2024-nd-cp-43155-52693?format=pdf
- Article 24 child-data provisions: https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/91qh.signed.pdf
- Singapore PDPC Advisory Guidelines on PDPA for Selected Topics (revised 4 Oct 2021, minor data): https://www.pdpc.gov.sg/-/media/files/pdpc/pdf-files/advisory-guidelines/ag-on-selected-topics/advisory-guidelines-on-the-pdpa-for-selected-topics-4-oct-2021.ashx
- Docker Engine resource constraints: https://docs.docker.com/engine/containers/resource_constraints/
- Piston isolation model and Docker deployment notes: https://github.com/engineer-man/piston
- Isolate sandbox: https://github.com/ioi/isolate
- nsjail namespaces/seccomp/cgroup model: https://github.com/google/nsjail
- Leaderboards systematic review, Journal of Computer Assisted Learning (2024): https://doi.org/10.1111/jcal.13077
- Leaderboard design principles study: https://pmc.ncbi.nlm.nih.gov/articles/PMC8097522/
