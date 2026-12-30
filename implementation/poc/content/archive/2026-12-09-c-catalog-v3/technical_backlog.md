# v3 progress note

Catalog inventory is complete and 101 content tasks have local reference evidence. The application, runner adapter, worker, browser, backup and release tasks are NOT marked complete. The 30 normalized source tasks are mathematical exercises 1-30, not the original MVP topic mix. Full-bank normalization still has 899 source drafts. Keep the baseline acceptance criteria below unchanged.

---

# Technical Backlog v2

**Date:** 2026-11-06 | **State:** Proposed plan, no implementation executed.  
**Baseline:** architecture_design.md v2.0.0 and research_info.json v2.0.0.  
**Audience:** Developer/parent. Task paths are proposed, not existing repository files.  
**Scope:** P0-P5 deliver a private 30-exercise MVP. P6 expands the bank and task types.  
**Estimates:** S/M/L indicate relative scope only, not days or cost. All execution tests are not_run.

## Tóm tắt backlog bằng tiếng Việt

**Đây là kế hoạch triển khai, chưa phải các task đã thực hiện.** Phạm vi MVP là 30 bài C chạy theo input/output, có cả tự giải và xem flowchart. Mục tiêu toàn bộ ngân hàng 1000 bài nằm ở giai đoạn mở rộng, sau khi kiểm kê nguồn thực tế.

| Phase | Nội dung | Điều kiện kết thúc chính |
|---|---|---|
| P0 | Chốt máy chủ, engine và hợp đồng dữ liệu | Có báo cáo tương thích, runtime và tiêu chí nền tảng |
| P1 | Schema, validator và nội dung | Có 30 gói bài đã duyệt; tham chiếu/test/flowchart được kiểm chứng |
| P2 | Backend, tài khoản và API | Phân quyền đúng, submission/job lưu nguyên tử, chống nộp trùng |
| P3 | Runner và chấm bài | Cách ly, giới hạn tài nguyên, checker và phục hồi worker qua kiểm thử |
| P4 | Trải nghiệm học và công cụ cho bố | Hai mode, gợi ý, lưu nháp, tiến độ và duyệt bài chạy end-to-end |
| P5 | Nghiệm thu và pilot riêng | Đạt AC01–AC12, diễn tập restore/rollback, có phê duyệt mở pilot |
| P6 | Mở rộng ngân hàng | Kiểm kê nguồn, nhập theo lô, không tạo bản ghi giả cho đủ 1000 |

Các phase không bắt buộc chạy tuần tự hoàn toàn: runner T09 là điều kiện để hoàn tất kiểm chứng nội dung T04. Dependency của từng task là nguồn tham chiếu chính. Mỗi task có đầu ra, đường dẫn dự kiến, dependency, tiêu chí AC, cách kiểm chứng, năng lực cần có và yêu cầu phê duyệt.

**Điểm dừng bắt buộc:** chưa đạt cách ly runner, lộ test ẩn, phục hồi gây cộng tiến độ trùng, hoặc restore thất bại thì chưa được mở pilot. Các thao tác hạ tầng/quyền truy cập/release cần phê duyệt riêng; tài liệu này không thay thế phê duyệt.

Phần task card kỹ thuật bên dưới dùng tiếng Anh để bàn giao developer.

---

## 1. Definition of done

A task is done only when its output exists, its listed verification has actual evidence, its acceptance IDs are covered, and no dependent gate is silently waived. Documentation completion is not runtime completion. Preserve AC01-AC12 unless an explicit versioned scope decision changes them. Security, privileges, infrastructure and release actions require authorization where marked.

Reuse order: omit deferred features; reuse execution engine, editor and diagram library; use PostgreSQL transactions/constraints for queue and idempotency; reuse maintained auth primitives; write only the learning layer, bounded adapter, checkers and content validator that are missing. No extra framework for a one-file concern.

## 2. Phase overview and dependencies

Phases are workstreams, not a strict waterfall. T09 can start after T01 and is required to finish T04 reference verification. App foundations can proceed while content is authored. The task dependency DAG is authoritative.

| Phase | Purpose | Exit gate |
|---|---|---|
| P0 | Capability and contract baseline | Host/engine capability report and v2 contracts accepted; no provisioning before authorization. |
| P1 | Catalog and reviewed content | Schema/semantic validator, immutable publication and 30 reviewed packages ready; content runtime verification waits for T09. |
| P2 | Application foundation and APIs | Auth/ownership, Evaluation migrations and idempotent submission/job transaction tests pass. |
| P3 | Isolated execution and grading | Isolation, units/status mapping, deterministic checkers and crash/uncertainty tests pass. |
| P4 | Learning experience and parent tools | Desktop E2E for both modes, drafts, hints, progress and parent import passes on all 30 packages. |
| P5 | Acceptance, operations and private pilot | AC01-AC12 pass with evidence; restore/rollback and benchmark recorded; parent authorizes private pilot. |
| P6 | Post-MVP full-bank expansion | Actual source count reconciled; each batch reviewed; future task types gated separately, no fake rows. |

## 3. Immutable acceptance baseline

- **AC01 Catalog contract:** Strict schema supports all four task types, source/rights, versions, tests, hints, flowcharts, publication evidence; malformed fixtures rejected.
- **AC02 Semantic integrity:** Unique id/version, acyclic prerequisites, valid hint/node/group/source links, correct counts and immutable hashes verified before publish.
- **AC03 Content:** 30 reviewed program_io tasks: 10 IO/arithmetic, 10 selection, 10 loops; public examples, private tests, verified reference and guided diagram for every task.
- **AC04 Isolation:** Dedicated runner VM, no app credentials/mounts, private authenticated API; network/filesystem/resource controls demonstrated.
- **AC05 Execution contract:** Runtime fingerprint and units recorded; deterministic mapping; engine errors never become learner WA.
- **AC06 Reliability:** Duplicate requests and finalization award once; worker restart resumes known tokens; uncertain dispatch terminates visibly within deadline.
- **AC07 Checkers:** Integer/exact/float semantics pass boundary and malformed-output tests; NaN/Inf and extra tokens rejected unless explicit contract.
- **AC08 Data protection:** No hidden inputs/answers/raw hidden stdout/reference code/engine tokens in learner responses, browser assets or general logs.
- **AC09 Learning UX:** Independent/guided mode, hint events, draft recovery and separate completion states pass desktop E2E.
- **AC10 Access:** Provisioned accounts only; parent/learner separation, ownership, session, CSRF and rate-limit tests pass.
- **AC11 Operations:** Encrypted backup restored to clean environment; rollback rehearsed; no public engine ports or floating approved images.
- **AC12 Pilot release:** All required gates pass; 30-task pilot smoke, failure drills and proposed latency benchmark recorded; parent authorizes private pilot.

## 4. Task cards

### P0: Capability and contract baseline

#### T01: Freeze host and engine capability decision

- **Procedure:** analysis; status planned, execution not_run; size S.
- **Depends on:** none.
- **Affected paths/components:** `infra/runner`, `docs/runtime-profile`.
- **Output:** Compatibility report with OS/arch/cgroup and candidate release/digest.
- **Acceptance:** AC04, AC05.
- **Verification:** Inspect target host read-only; verify runtime/version/advisory baseline before provisioning.
- **Capabilities:** Read-only host access; current official engine documentation.
- **Approval:** not required for planning/development scope; No consequential action in planning

#### T02: Freeze schema/API and MVP baseline

- **Procedure:** analysis; status planned, execution not_run; size S.
- **Depends on:** T01.
- **Affected paths/components:** `schemas/`, `docs/contracts/`.
- **Output:** Versioned contracts and fixture inventory.
- **Acceptance:** AC01, AC02, AC05.
- **Verification:** Review four task variants, canonical units, error taxonomy and pilot cut.
- **Capabilities:** Development repository and local test environment.
- **Approval:** not required for planning/development scope; No consequential action in planning

### P1: Catalog and reviewed content

#### T03: Implement catalog validator and semantic checks

- **Procedure:** implementation; status planned, execution not_run; size M.
- **Depends on:** T02.
- **Affected paths/components:** `packages/content/`, `schemas/`.
- **Output:** Importer validator and machine-readable error report.
- **Acceptance:** AC01, AC02.
- **Verification:** Run positive/negative fixtures; reject cycles, duplicate IDs, bad hint/group links, false counts and missing publish evidence.
- **Capabilities:** Development repository and local test environment.
- **Approval:** not required for planning/development scope; No consequential action in planning

#### T04: Normalize and verify starter bank

- **Procedure:** implementation; status planned, execution not_run; size L.
- **Depends on:** T03, T09.
- **Affected paths/components:** `content/private/`, `content/public/`.
- **Output:** 30 parent-approved program_io packages.
- **Acceptance:** AC03, AC07.
- **Verification:** Compile references on selected runtime after T09; verify expected outputs independently; render and trace all diagrams.
- **Capabilities:** Parent content review, compiler/runtime and Mermaid renderer.
- **Approval:** not required for planning/development scope; No consequential action in planning

#### T05: Implement publication and public projection

- **Procedure:** implementation; status planned, execution not_run; size M.
- **Depends on:** T03.
- **Affected paths/components:** `packages/content/publish`, `apps/api/serializers`.
- **Output:** Immutable content publish and allowlisted learner DTO.
- **Acceptance:** AC02, AC08.
- **Verification:** Tampered hash/version, draft publish and secret sentinel tests; public DTO never serializes private package.
- **Capabilities:** Development repository and local test environment.
- **Approval:** not required for planning/development scope; No consequential action in planning

### P2: Application foundation and APIs

#### T06: Bootstrap app, migrations and Evaluation model

- **Procedure:** implementation; status planned, execution not_run; size M.
- **Depends on:** T02.
- **Affected paths/components:** `apps/api/`, `apps/worker/`, `db/migrations/`.
- **Output:** Runnable app skeleton, DB schema and migration tests.
- **Acceptance:** AC06.
- **Verification:** Test Evaluation isolation, idempotency uniqueness, lease fencing and transaction boundaries.
- **Capabilities:** Development repository and local test environment.
- **Approval:** not required for planning/development scope; No consequential action in planning

#### T07: Provisioned login, sessions and ownership

- **Procedure:** implementation; status planned, execution not_run; size M.
- **Depends on:** T06.
- **Affected paths/components:** `apps/api/auth/`.
- **Output:** Parent/learner authentication without signup.
- **Acceptance:** AC10.
- **Verification:** Session rotation, CSRF, cross-user reads, parent route denial and login throttling tests.
- **Capabilities:** Development repository and local test environment.
- **Approval:** not required for planning/development scope; No consequential action in planning

#### T08: Implement Run/Submit API and durable job creation

- **Procedure:** implementation; status planned, execution not_run; size M.
- **Depends on:** T05, T06, T07.
- **Affected paths/components:** `apps/api/submissions/`, `apps/api/runs/`.
- **Output:** Validated APIs with 202 and idempotent submission creation.
- **Acceptance:** AC06, AC08, AC10.
- **Verification:** Unknown fields/oversize source rejected; duplicate key same payload reused, different payload 409; outbox/job atomicity tests.
- **Capabilities:** Development repository and local test environment.
- **Approval:** not required for planning/development scope; No consequential action in planning

### P3: Isolated execution and grading

#### T09: Provision isolated non-production runner

- **Procedure:** implementation; status planned, execution not_run; size L.
- **Depends on:** T01.
- **Affected paths/components:** `infra/runner/`.
- **Output:** Pinned runner and private connectivity report.
- **Acceptance:** AC04, AC05, AC11.
- **Verification:** Verify cgroup, auth, network denial, no sensitive mounts and compiler/runtime limits.
- **Capabilities:** Disposable VM, admin/network permissions, container runtime.
- **Approval:** required; Provisioning, privileges and network changes require explicit approval.

#### T10: Implement engine adapter and status/units mapping

- **Procedure:** implementation; status planned, execution not_run; size M.
- **Depends on:** T08, T09.
- **Affected paths/components:** `packages/engine-adapter/`.
- **Output:** Judge0 adapter contract tests and runtime fingerprint.
- **Acceptance:** AC05, AC07.
- **Verification:** Test installed C profile, units, compile diagnostics, timeouts, output cap and batch partial errors.
- **Capabilities:** Development repository and local test environment.
- **Approval:** not required for planning/development scope; No consequential action in planning

#### T11: Implement worker state machine and recovery

- **Procedure:** implementation; status planned, execution not_run; size L.
- **Depends on:** T10.
- **Affected paths/components:** `apps/worker/`.
- **Output:** Leased worker, bounded polling and uncertainty handling.
- **Acceptance:** AC06.
- **Verification:** Inject crashes before/after dispatch and token persistence, stale lease, engine outage and duplicate finalization; assert one progress award.
- **Capabilities:** Development repository and local test environment.
- **Approval:** not required for planning/development scope; No consequential action in planning

#### T12: Implement deterministic checkers and private feedback

- **Procedure:** implementation; status planned, execution not_run; size M.
- **Depends on:** T10.
- **Affected paths/components:** `packages/checkers/`, `apps/api/feedback/`.
- **Output:** Three checker implementations and safe feedback DTO.
- **Acceptance:** AC07, AC08.
- **Verification:** Golden/negative fixtures: extra tokens, CRLF, shape spaces, tolerances, NaN/Inf, malformed output and hidden input echo.
- **Capabilities:** Development repository and local test environment.
- **Approval:** not required for planning/development scope; No consequential action in planning

### P4: Learning experience and parent tools

#### T13: Build desktop editor, drafts and Run/Submit UI

- **Procedure:** implementation; status planned, execution not_run; size M.
- **Depends on:** T08, T11, T12.
- **Affected paths/components:** `apps/web/`.
- **Output:** Usable desktop learning screen.
- **Acceptance:** AC09.
- **Verification:** Desktop browser E2E: type, reload, recover draft, Run, Submit, error and queue states; keyboard access.
- **Capabilities:** Development repository and local test environment.
- **Approval:** not required for planning/development scope; No consequential action in planning

#### T14: Guided flowchart, hints and progress projection

- **Procedure:** implementation; status planned, execution not_run; size M.
- **Depends on:** T13, T05.
- **Affected paths/components:** `apps/web/learning/`, `apps/api/progress/`.
- **Output:** Two modes with server-recorded help and completion history.
- **Acceptance:** AC09, AC08.
- **Verification:** Hint unlock changes help classification only; guided AC not independent; later attempt preserves history; no live-trace claims.
- **Capabilities:** Development repository and local test environment.
- **Approval:** not required for planning/development scope; No consequential action in planning

#### T15: Parent CLI import, publish and inspection

- **Procedure:** implementation; status planned, execution not_run; size M.
- **Depends on:** T04, T05, T07, T14.
- **Affected paths/components:** `tools/content-cli/`, `apps/api/admin/`.
- **Output:** Parent-only import/publish and private evaluation inspection.
- **Acceptance:** AC02, AC03, AC08, AC10.
- **Verification:** Import 30 packages, reject malformed package atomically, inspect hidden details as parent only; no full admin CMS.
- **Capabilities:** Development repository and local test environment.
- **Approval:** not required for planning/development scope; No consequential action in planning

### P5: Acceptance, operations and private pilot

#### T16: Security and failure-path acceptance

- **Procedure:** verification_release_gate; status planned, execution not_run; size L.
- **Depends on:** T11, T12, T14, T15.
- **Affected paths/components:** `tests/security/`, `tests/integration/`.
- **Output:** Evidence report for auth, leakage, isolation and crash recovery.
- **Acceptance:** AC04, AC05, AC06, AC08, AC10.
- **Verification:** Run sentinel, resource, engine outage and crash tests in disposable environment; document every failed/not_run gate.
- **Capabilities:** Test host, browser runner, disposable runner; reviewer.
- **Approval:** not required for planning/development scope; No consequential action in planning

#### T17: Backup, restore, rollback and capacity rehearsal

- **Procedure:** verification_release_gate; status planned, execution not_run; size M.
- **Depends on:** T09, T15.
- **Affected paths/components:** `infra/backup/`, `docs/runbooks/`.
- **Output:** Restore/rollback runbook and benchmark report.
- **Acceptance:** AC11, AC12.
- **Verification:** Restore clean app/content, rebuild runner, roll back app without data loss; benchmark frozen pilot workload.
- **Capabilities:** Backup storage, clean environment, deployment operator.
- **Approval:** required; Backup destinations and deployment/rollback actions require explicit approval.

#### T18: Authorize and release private family pilot

- **Procedure:** verification_release_gate; status planned, execution not_run; size S.
- **Depends on:** T16, T17.
- **Affected paths/components:** `docs/release/`.
- **Output:** Signed gate checklist and private pilot release record.
- **Acceptance:** AC01, AC02, AC03, AC04, AC05, AC06, AC07, AC08, AC09, AC10, AC11, AC12.
- **Verification:** All gates pass; parent walkthrough on 30 tasks; no public signup or engine exposure.
- **Capabilities:** Approved private host and explicit parent release authorization.
- **Approval:** required; Release changes a running environment; plan is not authorization.

### P6: Post-MVP full-bank expansion

#### T19: Reconcile full source inventory and rights

- **Procedure:** implementation; status planned, execution not_run; size L.
- **Depends on:** T18.
- **Affected paths/components:** `tools/import/`, `content/source-manifest/`.
- **Output:** Verified source inventory, duplicates and missing-number report.
- **Acceptance:** AC01, AC02.
- **Verification:** Count actual source items, distinguish exercise labels from unique tasks; no fabricated rows to reach 1000.
- **Capabilities:** PDF text/visual inspection and rights evidence.
- **Approval:** not required for planning/development scope; No consequential action in planning

#### T20: Expand catalog in reviewed batches

- **Procedure:** implementation; status planned, execution not_run; size L.
- **Depends on:** T19.
- **Affected paths/components:** `content/`.
- **Output:** Versioned import batches up to verified inventory.
- **Acceptance:** AC02, AC03.
- **Verification:** Each batch passes source/reference/tests/checker/diagram/parent gates; 1000 target only complete if supported by inventory.
- **Capabilities:** Development repository and local test environment.
- **Approval:** not required for planning/development scope; No consequential action in planning

#### T21: Enable function, quiz and manual task execution/UI

- **Procedure:** implementation; status planned, execution not_run; size L.
- **Depends on:** T18, T03.
- **Affected paths/components:** `packages/harness/`, `apps/web/tasks/`.
- **Output:** Separate extensions with revised acceptance baseline.
- **Acceptance:** AC01, AC07, AC08, AC09.
- **Verification:** Signature/harness isolation, quiz answer privacy and manual rubric workflows tested; feature flags default off.
- **Capabilities:** Development repository and local test environment.
- **Approval:** not required for planning/development scope; No consequential action in planning

## 5. Critical path and stop conditions

Primary product path: T01 -> T02 -> T06 -> T07 -> T08 -> T10 -> T11/T12 -> T13 -> T14 -> T15 -> T16 -> T18. T03/T05 and T09 are additional prerequisites on this path; T04/T17 also gate release. This is a dependency explanation, not a duration estimate.

Stop if runner cannot enforce isolation/limits, source rights block intended publication, hidden-data tests fail, dispatch recovery can duplicate credit, or restore cannot recover state. Record failed/not_run gates; do not mark the pilot ready. Exactly-once engine execution is not an acceptance claim; idempotent finalization and one learning award are.

## 6. Evidence required at private-pilot handoff

- Runtime/host fingerprint, pinned release/commit/image digests and advisory review.
- Schema and semantic validation report for the actual 30 packages.
- Reference/test/checker/flowchart approval evidence for every package.
- Auth/ownership/CSRF/rate-limit and hidden-data sentinel reports.
- Worker restart, stale lease, uncertain dispatch, partial batch and engine-outage results.
- Resource/network/filesystem isolation report from disposable environment.
- Desktop E2E and draft-recovery results.
- Benchmark report, backup restore and rollback rehearsal.
- Parent authorization, private access instructions and incident/runbook owner.

## 7. Full-bank completion rule

Do not create placeholder exercises numbered 1-1000 and label them imported. T19 reconciles actual source labels, unique normalized tasks, duplicates and missing content. T20 imports reviewed batches. If the source yields fewer than 1000 unique suitable tasks, report the shortfall and propose separately authored extensions with explicit provenance; do not silently invent source content. Schema capacity and imported content are different deliverables.

## 8. Verification limitations

This backlog is not a ticket-system import, deployment authorization or executed implementation. Current file checks only cover schema/fixtures, IDs, acceptance traceability and dependency DAG. No live engine, browser, compiler, restore or security tests have been run by this document task.
