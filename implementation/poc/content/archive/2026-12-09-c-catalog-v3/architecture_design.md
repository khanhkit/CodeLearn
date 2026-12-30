# Architecture v3 progress addendum

**Status:** proposed application architecture plus observed local content-verification progress. No web/engine deployment performed.

- Catalog now has 929 source + 71 original-authored records, with typed provenance and readiness_profile.
- 101 tasks have local C/Python verification; 899 source tasks remain drafts. This does not complete the original 30-task MVP, which specified a different topic mix and an actual app.
- The offline verification suite contains more cases per task than the v2 online default max_cases_per_task=12. That online default is NOT silently increased or the suite silently trimmed. Online publication is blocked until a versioned, benchmarked case-budget decision is made.
- Local harness timeouts and sanitizers are not the dedicated runner VM or an untrusted-code sandbox. CPU/memory enforcement, API auth, queue recovery, browser and restore gates remain not_run.
- AST-derived Mermaid sources are available for 101 references, but render and teaching-diagram approval remain not_run.
- Original-authored records have no invented PDF pages/labels. Source raw text/offsets are preserved.
- Schema supports publication only with fully_verified readiness; no delivered record is published.

The v2 architecture is preserved below as the baseline. Its acceptance criteria are not weakened by this content-only progress.

---

# C Learning Web: Architecture Design v2

**Version:** 2.0.0 | **Date:** 2026-11-06  
**State:** Implementation-ready proposal with explicit gates; not implemented, deployed or runtime-verified.  
**Baseline:** v1.0.0 reviewed in the same conversation; SHA-256 recorded in `research_info.json`.  
**Companions:** `research_info.json`, `exercise_catalog.schema.json`, `technical_backlog.md`.  
**Language:** Technical specification in English; Vietnamese overview retained below. New defaults are proposed acceptance criteria, not previously approved user requirements.

## Tóm tắt thiết kế bằng tiếng Việt

**Đây là kiến trúc đề xuất, chưa phải hệ thống đã triển khai.** Bản đầu phục vụ bé trong gia đình, dùng laptop/desktop; bố quản lý và duyệt nội dung.

- **Hướng chọn:** tự xây web học tập, tái sử dụng engine chấm qua adapter. Ưu tiên khảo sát tích hợp Judge0 nhưng chỉ sau khi đáp ứng điều kiện VM riêng, tương thích hệ điều hành/cgroup và kiểm thử bảo mật. Hydro là phương án thay thế nếu muốn tận dụng nền tảng quản lý bài có sẵn.
- **Hai mode:** tự giải và code theo flowchart Mermaid soạn sẵn. Lưu riêng hoàn thành có hướng dẫn và hoàn thành độc lập; không trừ điểm vì xem gợi ý.
- **Chấm bài:** compiler, test và checker quyết định đúng/sai. Kết quả đúng không chứng minh bé đã dùng vòng lặp, đệ quy hoặc làm theo sơ đồ.
- **Điểm cần tránh:** không coi batch là biên dịch một lần; không coi sơ đồ mẫu là debugger; không gửi test ẩn hoặc đáp án mẫu xuống browser.
- **Nội dung:** chuẩn hóa đề, input/output, giới hạn, test, lời giải tham chiếu và flowchart thành gói bài có phiên bản, được bố duyệt trước khi xuất bản.
- **An toàn:** runner trong VM riêng, API nội bộ có xác thực, giới hạn tài nguyên và không truy cập dữ liệu gia đình. Không triển khai nguyên trạng cấu hình mẫu lên máy dùng chung.
- **Giới hạn xác minh:** đã nghiên cứu tài liệu và kiểm tra cấu trúc file; chưa cài engine, chạy compiler, render Mermaid, benchmark hay kiểm thử bảo mật.

Phần đặc tả kỹ thuật bên dưới dùng tiếng Anh để thuận tiện bàn giao cho developer. Các mã nguồn bằng chứng liên kết với `research_info.json` và phụ lục cuối tài liệu.

---


### Phạm vi MVP v2 đã cụ thể hóa

- **30 bài đầu:** 10 bài nhập/xuất và số học, 10 bài điều kiện, 10 bài vòng lặp. Đây là phạm vi đề xuất, chưa phải nội dung đã soạn xong.
- **Bổ sung sau rà soát:** thực thể Evaluation tách khỏi Submission; state DISPATCH_UNCERTAIN; lease fencing; DTO riêng cho bé và bố; giới hạn hàng đợi và thời hạn xử lý.
- **Chưa đưa vào MVP:** nhập đủ 1000 bài, chạy bài viết hàm, giao diện quiz/chấm tay, AI, debugger và đăng ký công khai. Schema vẫn hỗ trợ các loại bài này cho giai đoạn sau.
- **Điều kiện triển khai còn thiếu:** thông tin máy chủ/cgroup, runtime và image digest chính xác, cấu hình truy cập riêng/TLS, nơi backup và phê duyệt hạ tầng.

## 1. Review of v1 and changes in v2

Same-agent document review only, not independent assurance. The v1 design is a useful direction but does not establish deployment readiness. Findings below are addressed in this proposed design; runtime acceptance remains not_run.

| ID | Severity | Baseline locator | Finding | v2 resolution / future proof |
|---|---|---|---|---|
| RV01 | high | Sections 6, 8 | Rejudge/evaluation attempt is described but no Evaluation entity exists; engine rows keyed only to submission can mix retries. | Add Evaluation and key jobs/executions/results to it; freeze versions and enforce unique terminal finalization. Verification: Migration/integration tests prove rejudge isolation and one progress award. |
| RV02 | high | Sections 8, 14 | Dispatch uncertainty is acknowledged but not a bounded executable state machine; recovery can stall or duplicate work. | Add DISPATCH_UNCERTAIN, lease fencing, finite deadlines and manual rejudge path; never claim exactly-once remote execution. Verification: Crash before/after token persistence, lease expiry and duplicate finalization tests. |
| RV03 | high | Sections 7, 9 | Learner-safe DTO described but not explicit field allowlist; raw hidden stdout can echo hidden input. | Separate learner/parent serializers; hidden raw output, engine tokens and expected answers excluded by construction. Verification: Sentinel secret tests across HTTP, logs, assets and source maps. |
| RV04 | medium | Sections 4, 15, 16 | No concrete MVP cut, starter-bank size or phase exit criteria; implementers cannot distinguish pilot from future scope. | Freeze 30 program_io exercises, 3 deterministic checker kinds, desktop/private access; defer harness/quiz/manual UI and full bank import. Verification: Phase gate matrix and end-to-end pilot acceptance. |
| RV05 | high | Sections 12, 14 | Runner host/cgroup, exact runtime/image and enforced limits remain unresolved. This blocks deployment, not document delivery. | Capability gate before any provisioning; pin tested versions/digests and isolate runner VM. Verification: Recorded runtime fingerprint, compatibility report and isolation/resource-limit tests. |
| RV06 | medium | Sections 6, 11 | Problem package is a field list, not a strict schema; published content could lack tests, evidence or valid hint links. | Draft 2020-12 schema plus semantic validator and publication gates; do not generate fake 1000 rows. Verification: Positive/negative schema tests and cross-record validation. |
| RV07 | medium | Sections 7, 12 | Login, parent-only provisioning, backup retention and rollback are not operationally specified. | Private provisioned accounts, secure sessions, daily encrypted backup, restore drill and rollback runbook. Verification: Auth/CSRF/ownership tests, backup restore and rollback rehearsal. |
| RV08 | medium | Sections 8, 13 | No numerical request/queue bounds or acceptance benchmark target. | Define proposed bounded defaults and pilot performance target; tune only via versioned change. Verification: Limit tests and recorded benchmark on selected host; no present latency claim. |

## 2. Frozen MVP cut

**Private desktop family pilot with 30 program_io exercises:** 10 IO/arithmetic, 10 selection, 10 loops. Each has a normalized statement, public examples, private tests, verified reference, graduated hints and a reviewed Mermaid flowchart. These 30 packages are planned, not authored by this document.

Included: provisioned parent/learner accounts, C11 runtime after compatibility gate, desktop editor, autosaved drafts, Run, Submit, integer/exact/float checkers, independent/guided modes, safe feedback, immutable evaluation history, parent CLI import/publish and basic parent inspection.

Deferred: full-bank import, function-harness execution, quiz/manual UI, live debugger, code-to-flowchart conversion, WASM local Run, AI explanations, public signup, competitions, full admin CMS and mobile editor. The catalog schema supports future task types without enabling their runtime routes.

The 1000-item target is a capacity/content goal, not a claim of 1000 verified source exercises. Real catalog records remain empty until import. The illustrative sample is outside the catalog and cannot be published automatically.

## 3. Concrete stack and reuse decisions

Proposed monorepo: React/TypeScript frontend; Monaco editor; Mermaid for authored diagrams; Fastify/TypeScript API; Node.js TypeScript worker; PostgreSQL application DB and leased job table. Reuse a maintained password-hashing/session implementation rather than custom cryptography. Exact supported versions and image digests are selected at the capability gate and pinned in lockfiles/manifests; this document does not invent them.

Judge0 is the first engine adapter candidate, not an unconditional deployment choice. Its documented API and batch behavior are reusable, but the app owns test orchestration, deterministic checkers and learning UX. Batch creates separate submissions and does not guarantee compile-once. `number_of_runs` is not a multi-input test suite. [S04, S18, S19]

No application Redis, Kubernetes, vector store or event bus in MVP. Judge0's own PostgreSQL/Redis remain separate engine services. Hydro remains the full-platform fallback if maintaining authoring/admin features becomes the larger burden. [S09, S10]

## 4. Deployment topology and capability gate

**App host:** reverse proxy/TLS, static web, API, worker, application PostgreSQL and read-only private content mount for the worker. Only the proxy is reachable by provisioned family clients over a private access path. No public signup.

**Runner VM:** dedicated disposable Linux VM with engine API, engine workers and engine DB/Redis. No application DB credentials, family folders, cloud admin credentials or app-host Docker socket. Runner engine API is authenticated and firewall-restricted to the app worker. Engine DB/Redis are internal only. Runner has no route to the application DB or backup store.

Upstream Judge0 compose uses privileged containers and floating image tags. Its inspected v1.13.1 deployment guide assumes a cgroup-v1 setup, while Piston documents cgroup v2. Never change a shared host's boot settings merely to satisfy an engine example. [S06, S14, S21]

**Gate G0 before provisioning:** record host OS, architecture, cgroup mode, candidate engine release/commit/digest, compiler identity, current advisories and actual privilege requirements. Reject affected historical releases; the cited v1.13.1 fixes are a floor for those issues only, not proof of latest or secure deployment. [S14-S17]

If the chosen engine cannot enforce limits on the available host, stop that deployment path and evaluate another adapter. Do not silently relax isolation or limits. Provisioning, privilege/network changes and release require explicit authorization. No such action was performed here.

Logical flow, expressed as a component list rather than a rendered visual:

1. Browser -> HTTPS API -> application DB/job transaction.
2. Worker -> private package store -> private authenticated engine API.
3. Engine -> sandboxed compilation and execution -> bounded raw results.
4. Worker -> trusted checker outside learner sandbox -> Evaluation/TestResult.
5. API -> allowlisted learner DTO; parent-only inspection uses a separate serializer.

## 5. Repository layout and deliverable contracts

```text
apps/web/                  desktop learning UI
apps/api/                  auth, catalog, attempts, submissions, progress
apps/worker/               leases, dispatch, polling, finalization
packages/content/          schema and semantic validation, public projection
packages/engine-adapter/   engine-specific IDs, tokens, units and statuses
packages/checkers/         deterministic bounded-output comparison
schemas/                   versioned JSON Schema
content/private/           references, tests, expected outputs, manifests
content/public/            generated allowlisted projection only
db/migrations/             schema and constraints
tools/content-cli/         parent import, validate, publish
infra/app/                 pinned app deployment manifest
infra/runner/              separately approved runner manifest
infra/backup/              encrypted backup/restore configuration
tests/                     unit, integration, E2E, leakage and recovery
```

These are proposed paths, not an existing code repository. `research_info.json` is developer/parent-private and must never be served directly to the learner.

## 6. Catalog schema, publication and migration

Use JSON Schema Draft 2020-12 from `exercise_catalog.schema.json`. The research envelope remains extensible; `exercise_catalog` and nested exercise records reject unknown properties. Every exercise has stable ID/version, kind, status, provenance/rights, public statement, learning metadata, type-specific private grading contracts, validation evidence and revision information.

Supported kinds: program_io, function_harness, quiz and manual_review. Published code tasks require non-null runtime, limits, checker, test bundle and reference solution. Published guided tasks require a rendered/reviewed authored flowchart. Published records require evidence-bearing publication checks. A schema can validate the shape of an evidence claim; it cannot prove the claim is true.

**Semantic publication checks, outside JSON Schema:** unique ID/version; source/skill references; prerequisite DAG; hint/flowchart/node links; test-case/group links; file existence and hashes; manifest counts; correct type-specific review evidence; no in-place published edits; public projection leakage tests. `duplicate_of` and source exercise labels preserve provenance without padding counts.

**Migration:** preserve v1 research sources/repositories/findings; mark its old sample deprecated; add v2 illustrative sample outside real exercises; do not auto-publish; recompute counts from actual records; reset dependent checks. A new content version never changes old Evaluation provenance.

**Hash rules:** UTF-8 canonical JSON with sorted keys and compact separators, no NaN/Infinity; omit `revision.content_sha256` from its own hash input. Hash the immutable package manifest plus referenced asset hashes, not mutable storage URLs. Test-bundle manifest hash omits its own hash field. The implementation must use one versioned canonicalization helper and golden fixtures. A hash is not evidence of redistribution rights.

## 7. Database model and invariants

| Entity | Key fields / invariants |
|---|---|
| User | provisioned role, pseudonym, password hash, disabled_at; no public signup |
| Session | hashed session token, user, expiry; rotation on login; revocation on disable |
| Problem / ProblemVersion | stable ID, immutable version, active published pointer, package hash |
| Draft | learner/problem-version, revision, source; optimistic concurrency |
| AttemptSession / HintEvent | server-owned mode/help history, immutable hint events |
| Submission | immutable source snapshot/hash, attempt, request hash, idempotency key; unique learner/key |
| Evaluation | submission FK, evaluation sequence, frozen content/test/checker/runtime/limits, state, verdict; unique submission/sequence |
| Job | evaluation FK, lease owner, lease generation, expiry, next_poll_at; one active job/evaluation |
| EngineExecution | evaluation FK, case ID, dispatch attempt, token, raw status; unique evaluation/case/attempt |
| TestResult | evaluation FK, case ID, checker version, verdict, bounded private output; unique evaluation/case |
| ProgressEvent | unique learner/submission/completion-kind; prevents duplicate credit on retries/rejudge |
| ProgressProjection | derived guided/independent completion and review_due; rebuildable |
| AuditEvent | actor, action, object/version, timestamp; no secrets |

Submission and Evaluation are separate: rejudge creates a new Evaluation, never overwrites old results. Parent rejudge is explicit. A rejudge does not create a second learning completion event. All finalization writes are transactional and compare the current lease generation; a stale worker cannot finalize.

## 8. API and authorization contract

Provision parent and learner accounts through an operator-only CLI. No browser account-creation endpoint. Use secure HttpOnly SameSite cookies over TLS, bounded session expiry, CSRF protection on state changes, password hashing from a maintained library and login throttling. No custom password crypto. Parent reset is an authenticated operator action.

| Route | Contract |
|---|---|
| POST /api/auth/login, POST /api/auth/logout | session creation/rotation/revocation; no signup |
| GET /api/problems, GET /api/problems/{id}/versions/{version} | published public projection only |
| PUT /api/drafts/{problemVersion} | owner only, expected revision; 409 on conflict |
| POST /api/attempts | freeze problem version and initial mode |
| POST /api/attempts/{id}/hints/{level} | record unlock server-side; return only authorized hint |
| POST /api/runs | public/custom input; same execution isolation; no progress award |
| POST /api/submissions | source + attempt + runtime profile + idempotency key; 202 |
| GET /api/submissions/{id} | owner or parent; learner-safe evaluation summary |
| GET /api/progress | owner or parent |
| GET /api/admin/evaluations/{id} | parent-only private details |
| POST /api/admin/submissions/{id}/rejudge | parent-only new Evaluation; audit record |

Publication is through the parent CLI in MVP, not an unaudited public upload route. Unknown request fields are rejected. Server derives identity, test version, flags, limits and hint usage. No learner-supplied language IDs, archives, callbacks, commands or resource overrides.

Idempotency: same learner/key and same request hash returns the original submission; same key with different payload returns 409. A Run has no learning credit and its input is never mistaken for a private test bundle.

**Learner response allowlist:** submission/evaluation ID, state, functional verdict, version labels, public-case input/expected/actual, public compiler diagnostics after escaping, aggregate hidden-case status, curated feedback, help classification. Exclude private case IDs/inputs/expected answers/raw hidden stdout/stderr, reference code, engine tokens, storage keys and internal errors. Even hidden stdout can echo its input. Parent details use a separate serializer. General logs never include these secrets.

## 9. Worker state machine and failure handling

States: QUEUED -> DISPATCHING -> RUNNING -> CHECKING -> COMPLETED. Infrastructure failures -> SYSTEM_ERROR. An outbound timeout without a persisted token -> DISPATCH_UNCERTAIN -> SYSTEM_ERROR after the uncertainty deadline. Terminal functional verdicts are separate from job states.

1. Persist Submission + initial Evaluation + Job in one transaction.
2. Lease job with a generation/fencing token; do not hold DB transaction across network calls.
3. Persist dispatch-intent row before sending to engine. Dispatch bounded case batches; save every returned token and per-item validation error.
4. Poll persisted tokens with bounded backoff. Engine queued/running is not a final verdict.
5. Run trusted checker only after successful execution; process exit success alone is not answer correctness.
6. Finalize Evaluation and ProgressEvent transactionally with lease-generation check and uniqueness constraints.

**No blind redispatch in MVP:** max one engine dispatch attempt per case/evaluation. If request acceptance is uncertain, retain visible uncertainty, stop automatic resubmission and terminate as SYSTEM_ERROR by deadline. Parent may start a new Evaluation. Orphan engine executions are bounded by engine limits and cleanup policy. Exactly-once remote execution is not promised.

Worker restart resumes known tokens. A lease-expired job with an intent but no token is uncertain, not automatically safe to resend. A stale worker may finish remote work but cannot commit final results. A partial batch validation error or engine outage produces SYSTEM_ERROR, not WA. Compiler CE can end the evaluation early. Other cases can continue within limits to provide bounded feedback; any infrastructure error prevents a misleading aggregate learner failure.

A total deadline applies to all tests, queue time and polling. If it expires, finalize SYSTEM_ERROR and stop polling; do not mark the learner TLE unless the engine reported program runtime exhaustion. TLE/MLE/OLE mappings require actual engine evidence.

## 10. Resource policy and adapter

The following are proposed defaults, not measured capabilities. Version and revalidate any change.

| Setting | Proposed value |
|---|---|
| `source_bytes` | 32768 |
| `custom_stdin_bytes` | 16384 |
| `output_bytes` | 65536 |
| `runtime_cpu_ms` | 1000 |
| `runtime_wall_ms` | 5000 |
| `runtime_memory_bytes` | 134217728 |
| `compile_wall_ms` | 20000 |
| `max_cases_per_task` | 12 |
| `active_evaluations_per_learner` | 1 |
| `queue_capacity` | 20 |
| `max_engine_inflight` | 2 |
| `poll_interval_ms` | 1000 |
| `poll_max_interval_ms` | 3000 |
| `evaluation_deadline_ms` | 180000 |
| `uncertain_dispatch_deadline_ms` | 30000 |
| `max_engine_dispatch_attempts` | 1 |
| `login_attempts_per_ip_per_15min` | 10 |
| `run_submit_requests_per_learner_per_min` | 6 |

Runtime memory is 128 MiB and output cap 64 KiB. Compiler resource profile is separate: it needs compiler subprocesses and may need more memory than the learner program. Do not apply the learner one-process policy to compiler internals. Select and test compile limits at G0.

Canonical app units are bytes/ms. Judge0 documents kilobytes/seconds; the adapter records conversion semantics and validates them against the installed runtime. Never hard-code a language ID copied from an example. Fixed compiler flags and C standard are server-owned. [S04, S20]

Keep `number_of_runs=1`; MVP accepts per-case compilation. Do not enable archive/project mode merely to optimize compile reuse. Engine queue saturation maps to a visible infrastructure state. Run and Submit share per-user quotas and bounded output handling. Limit login attempts and return 429/Retry-After for request throttling.

Engine hardening proposals: disable program networking and request overrides, callbacks, additional archives and command-line arguments; require authentication; allow only the selected C runtime. Verify exact supported config keys against the pinned release. These are not applied settings. [S20]

## 11. Checker and feedback semantics

- **Integer tokens:** parse signed decimal integer tokens; exact token count and values; reject extra text/tokens. Use arbitrary-precision parsing in the checker to avoid JavaScript Number rounding.
- **Exact text:** normalize CRLF only if configured; preserve shape spaces; trailing-newline/space behavior is explicit per task.
- **Float tokens:** equal token count; finite values only in MVP; reject NaN/Infinity and malformed tokens. Compare `abs(actual-expected) <= max(abs_tol, rel_tol*abs(expected))`. Tolerances are versioned per task.
- Custom validators and function harnesses are deferred; schema support is not runtime support.

Compiler diagnostics are preserved and escaped, with short authored Vietnamese explanations. WA details are shown only for public cases; hidden feedback is a curated category. TLE/RE suggestions are possibilities, not fabricated diagnoses. SYSTEM_ERROR never penalizes the learner.

Functional acceptance does not prove use of loops/recursion or equivalence to a flowchart. Technique rules are parent-review only in MVP and never silently change functional verdicts.

## 12. Learning UX and content workflow

Desktop editor with statement/examples, Run/Submit, queue state and readable diagnostics. Autosave draft with revision checks and local recovery; warn on conflict rather than overwrite silently. Monaco is an editor, not a compiler, and mobile is not the MVP target. [S13]

Independent mode starts without algorithm display. Hint unlocks are server-recorded. Guided mode shows an authored Mermaid algorithm with initialization, conditions, updates and termination. It is not a live trace of the learner's program. Help use changes classification, not correctness.

Track completed_guided and completed_independent separately; a later qualifying attempt can add independent completion without erasing history. Review delays are configurable heuristics, not a validated measure of mastery. PRIMM-inspired prediction/modification activities can be authored without claiming child-specific efficacy. [S28, S29]

Content pipeline: draft -> normalize source/IO -> verify reference -> verify tests/checker -> render and manually trace flowchart -> parent approval -> immutable publish. Every pilot task must support both modes. The bank's underspecified tasks and C++-only requests need adaptation, not blind import. [S01]

Mermaid uses strict mode plus restricted directives/links/assets, sanitized Markdown and CSP. Rendering is a publication test, not a claim made by including Mermaid source in a document. [S22]

## 13. Operations, backup and rollout

Private access path and TLS must be approved before pilot. Only proxy ingress; engine API/DB/Redis and app DB are not publicly exposed. Runner egress to application/backup networks denied; runtime networking disabled. Dependencies/images pinned after compatibility tests; no approved floating latest tags. Review engine telemetry settings. [S20, S21]

Proposed backup policy: daily encrypted app DB and private content backup, 7 daily and 4 weekly copies outside runner. Target RPO 24h, RTO 4h; these are untested acceptance targets. Restore to a clean environment and verify hashes and evaluation history. Runner is rebuilt from pinned manifests, not treated as a source of truth.

Retention proposal: raw hidden outputs 7 days; operational logs 14 days; source/history until parent deletion. Backups expire on their documented schedule; deletion does not promise immediate erasure from retained backups. No ads, analytics or external AI service by default.

Rollout: local app tests -> disposable runner tests -> private staging with 30 packages -> failure/security/restore gates -> parent authorization -> family pilot. Rollback uses previous app image with compatible migrations; no destructive down migration on learner data. Restore only after explicit operator decision and preserve an incident record.

Monitor queue depth, wait/compile/run/check durations, system-error rate, worker leases, disk and backup freshness. General logs carry IDs/versions, not source, hidden IO, expected answers or secrets.

## 14. Acceptance baseline and verification status

AC01-AC12 are proposed frozen v2 criteria, shared verbatim with the JSON and backlog. They are not evidence that the product exists.

- **AC01 Catalog contract:** Strict schema supports all four task types, source/rights, versions, tests, hints, flowcharts, publication evidence; malformed fixtures rejected. Status: not_run.
- **AC02 Semantic integrity:** Unique id/version, acyclic prerequisites, valid hint/node/group/source links, correct counts and immutable hashes verified before publish. Status: not_run.
- **AC03 Content:** 30 reviewed program_io tasks: 10 IO/arithmetic, 10 selection, 10 loops; public examples, private tests, verified reference and guided diagram for every task. Status: not_run.
- **AC04 Isolation:** Dedicated runner VM, no app credentials/mounts, private authenticated API; network/filesystem/resource controls demonstrated. Status: not_run.
- **AC05 Execution contract:** Runtime fingerprint and units recorded; deterministic mapping; engine errors never become learner WA. Status: not_run.
- **AC06 Reliability:** Duplicate requests and finalization award once; worker restart resumes known tokens; uncertain dispatch terminates visibly within deadline. Status: not_run.
- **AC07 Checkers:** Integer/exact/float semantics pass boundary and malformed-output tests; NaN/Inf and extra tokens rejected unless explicit contract. Status: not_run.
- **AC08 Data protection:** No hidden inputs/answers/raw hidden stdout/reference code/engine tokens in learner responses, browser assets or general logs. Status: not_run.
- **AC09 Learning UX:** Independent/guided mode, hint events, draft recovery and separate completion states pass desktop E2E. Status: not_run.
- **AC10 Access:** Provisioned accounts only; parent/learner separation, ownership, session, CSRF and rate-limit tests pass. Status: not_run.
- **AC11 Operations:** Encrypted backup restored to clean environment; rollback rehearsed; no public engine ports or floating approved images. Status: not_run.
- **AC12 Pilot release:** All required gates pass; 30-task pilot smoke, failure drills and proposed latency benchmark recorded; parent authorizes private pilot. Status: not_run.

**Performance target, not a measured claim:** On selected host, 20 sequential submissions of a frozen 5-case small-integer fixture: p95 <= 30s, no system errors; repeat with two provisioned test accounts submitting concurrently and record queue delay. Target is unmeasured; failing it blocks pilot gate until optimized or explicitly rebaselined.

Document-generation checks validate schema, fixtures, references and dependency consistency only. They do not establish compiler correctness, sandbox isolation, browser behavior, backup success or independent review. Every edit invalidates dependent checks until rerun.

## 15. Open deployment decisions and authorization

Still required: actual host/cgroup/architecture; exact supported runtime and image digest; current advisory check; private access/TLS choice; backup destination; parent account provisioning; rights evidence for any public content release. No host configuration, engine install, production release or issue creation is performed by this work.

Start implementation with T01/T02. If the dedicated runner gate fails, re-evaluate the adapter; do not silently weaken AC04. The full 1000-item target is post-MVP and must be reconciled with actual source inventory before declaring completion.

## 17. Source appendix

Sources were inspected as mutable web pages or supplied extracted text. The research date is not an immutable source snapshot. Full dependency audits, live deployment, API execution, load tests and Mermaid rendering were not performed.

- **S01** 1000 bai tap lap trinh.pdf: user-supplied PDF in this conversation. Coverage: User-supplied extracted PDF text, pages 1-70; not a visual/formula audit.
- **S02** Judge0 repository: [Judge0 repository](https://github.com/judge0/judge0?tab=readme-ov-file). Coverage: README and repository metadata.
- **S03** Judge0 license: [Judge0 license](https://github.com/judge0/judge0/blob/master/LICENSE). Coverage: GPL-3.0 license identification.
- **S04** Judge0 CE API documentation: [Judge0 CE API documentation](https://ce.judge0.com/). Coverage: Submission fields, units, limits, statuses, async API.
- **S05** Judge0 IDE: [Judge0 IDE](https://github.com/judge0/ide). Coverage: README, MIT license, editor and execution integration.
- **S06** Piston: [Piston](https://github.com/engineer-man/piston). Coverage: README: public API policy, deployment, cgroup requirements, MIT.
- **S07** DMOJ online judge: [DMOJ online judge](https://github.com/DMOJ/online-judge). Coverage: README: platform features and AGPL-3.0.
- **S08** DMOJ judge server: [DMOJ judge server](https://github.com/DMOJ/judge-server). Coverage: README: task types, C99/11, Linux, CLI, platform prerequisites.
- **S09** Hydro features: [Hydro features](https://github.com/hydro-dev/Hydro/blob/master/README.md). Coverage: README: plugins, domains, imports, assignments, language configuration.
- **S10** Hydro English README: [Hydro English README](https://github.com/hydro-dev/Hydro/blob/master/README-EN.md). Coverage: README: hosting option and AGPLv3 additional terms.
- **S11** QingdaoU OnlineJudge: [QingdaoU OnlineJudge](https://github.com/QingdaoU/OnlineJudge). Coverage: README and visible source tree; dependency compatibility not executed.
- **S12** Mermaid README: [Mermaid README](https://github.com/mermaid-js/mermaid/blob/develop/README.md). Coverage: Text-based diagrams, MIT license.
- **S13** Monaco Editor: [Monaco Editor](https://github.com/microsoft/monaco-editor). Coverage: README: editor, MIT, mobile not supported, extensions not automatically portable.
- **S14** Judge0 changelog: [Judge0 changelog](https://github.com/judge0/judge0/blob/master/CHANGELOG.md). Coverage: v1.13.1 fixes and deployment prerequisites.
- **S15** Judge0 symlink advisory: [Judge0 symlink advisory](https://github.com/judge0/judge0/security/advisories/GHSA-h9g2-45c8-89cf). Coverage: Affected <=1.13.0; patched >=1.13.1; defensive summary only.
- **S16** Judge0 SSRF advisory: [Judge0 SSRF advisory](https://github.com/judge0/judge0/security/advisories/GHSA-q7vg-26pg-v5hr). Coverage: Affected <=1.13.0; patched >=1.13.1; defensive summary only.
- **S17** Judge0 patch-bypass advisory: [Judge0 patch-bypass advisory](https://github.com/judge0/judge0/security/advisories/GHSA-3xpw-36v7-2cmg). Coverage: Affected <=1.13.0; patched >=1.13.1; defensive summary only.
- **S18** Judge0 batch API: [Judge0 batch API](https://github.com/judge0/judge0/blob/master/docs/api/submissions/create_a_submission_batch.md). Coverage: Batch creates separate submissions, including per-item validation errors.
- **S19** Judge0 job implementation: [Judge0 job implementation](https://github.com/judge0/judge0/blob/master/app/jobs/isolate_job.rb). Coverage: Bounded source inspection: perform, initialize_workdir, compile; not full audit.
- **S20** Judge0 configuration: [Judge0 configuration](https://github.com/judge0/judge0/blob/master/judge0.conf). Coverage: Config flags, defaults, resource units and security controls.
- **S21** Judge0 compose: [Judge0 compose](https://github.com/judge0/judge0/blob/master/docker-compose.yml). Coverage: Visible compose uses privileged server/worker and latest image tags.
- **S22** Mermaid security configuration: [Mermaid security configuration](https://github.com/mermaid-js/mermaid/blob/develop/docs/config/usage.md?id=usage). Coverage: strict default, HTML encoding and disabled click behavior.
- **S23** Mermaid CLI: [Mermaid CLI](https://github.com/mermaid-js/mermaid-cli). Coverage: Repository inventory; CLI purpose verified, no rendering executed.
- **S24** browsercc: [browsercc](https://github.com/BertalanD/browsercc). Coverage: README: in-browser C/C++ to WASM/WASI, MIT wrapper, large toolchain assets.
- **S25** TraceCC: [TraceCC](https://github.com/tracecodeapp/tracecc). Coverage: README: C17/C++23 compiler, AGPL-3.0, pre-release, host must supply execution sandbox.
- **S26** go-judge: [go-judge](https://github.com/criyle/go-judge). Coverage: README: REST/gRPC, file cache, cgroups, privileged Docker example, statuses.
- **S27** go-judge license: [go-judge license](https://github.com/criyle/go-judge/blob/master/LICENSE). Coverage: Visible permissive MIT-form license text; full dependency license audit not performed.
- **S28** PRIMM project research: [PRIMM project research](https://computingeducationresearch.org/projects/primm/). Coverage: Primary project description, stages, study designs; no child-specific efficacy guarantee.
- **S29** PRIMM classroom guidance: [PRIMM classroom guidance](https://www.cambridge.org/rs/education/blog/2023/07/18/downloadable-primm-lesson-plan-and-ideas/). Coverage: Lesson structure and algorithm/flowchart use.
- **S30** Judge0 submissions controller: [Judge0 submissions controller](https://github.com/judge0/judge0/blob/master/app/controllers/submissions_controller.rb). Coverage: Bounded source inspection: batch guards, per-token retrieval; not complete security audit.
- **S31** live-codes clang-wasm: [live-codes clang-wasm](https://github.com/live-codes/clang-wasm/tree/main). Coverage: README feasibility demo; claims not independently executed.
- **S32** llvm-wasi: [llvm-wasi](https://github.com/msorvig/llvm-wasi/blob/main/README.md). Coverage: README: browser toolchain and worker pool; host build constraints.
- **S33** wasm-clang-runtime: [wasm-clang-runtime](https://github.com/cppstudio-io/wasm-clang-runtime/blob/main/README.md). Coverage: README claims C++ runtime, dual builds, license notices; not independently executed.
- **S34** minimal C to WASM demo: [minimal C to WASM demo](https://github.com/peterc/webassembly-simplest-demo). Coverage: Example pipeline requires external compiler; not an in-browser compiler service.