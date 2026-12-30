# CodeLearn handoff — 2026-12-17

Date: 2026-12-17 (ICT)

## Outcome

This handoff is committed to the public repository branch `poc/initial-implementation`.

**The local uncommitted implementation WIP has NOT been committed by this operation.** The only CodeLearn checkout found in the available coding workspace is under the KitControl directory. The current instruction for this work explicitly excludes KitControl, so that checkout and its working tree were not opened, inspected, staged, or modified. No other CodeLearn checkout was found outside that directory. Consequently, this handoff does not claim that all local changes are represented on GitHub.

## GitHub state verified for this handoff

- Repository: `khanhkit/CodeLearn` (public).
- Working branch: `poc/initial-implementation`.
- PR: [#1 — POC: publish Code Practice Platform implementation](https://github.com/khanhkit/CodeLearn/pull/1).
- PR state before this handoff commit: **OPEN / DRAFT**, base `main`.
- PR head before this handoff commit: `ce482561b7154ffe54f5198edc47ef0183c4f797`.
- Default branch: `main`; no merge was performed.
- GitHub integration reports push permission for the authenticated account.
- This file is added directly to the existing PR branch. Its resulting commit SHA is recorded in the task completion report accompanying this handoff.

## Current product / architecture baseline from the latest committed readiness document

The latest readiness document available on the branch was updated 2026-12-11 against CI run #199.

- POC target: 0.7.0.
- PostgreSQL 18.7 is the only runtime database. No SQLite, Redis, or worker-local runtime database.
- Application role: `clab_app`; host execution adapter role: `codelearn_runner`.
- PostgreSQL migrations 009–011 cover runner result persistence, transactional dispatch, and lease-fenced background polling.
- LLM tutor/provider integration is deferred; any future provider key must remain in deployment secrets, never Git.
- Production execution flag remains `JUDGE0_EXECUTION_ENABLED=false`.
- The two current exercise candidates remain unpublished. The public repository contains testcase/reference material; learner API redaction does not make that material confidential from GitHub readers.

## Latest recorded CI evidence (not a fresh run)

The readiness document reports GitHub Actions run #199 as full SUCCESS:

- Native x64 and ARM64 PostgreSQL/Fastify: 208/208 each.
- Browser E2E: 25/25 each.
- Isolate 2.7 sandbox: 18/18 each.
- Adapter HTTP contract: 8/8 each.
- Unit tests: 34/34; production build and content validation passed.
- Official Judge0 GCC 9.2.0 compatibility checks passed for the two draft references and 24 authored testcase IO pairs.
- CodeQL, encrypted backup/restore checks, and native ARM64 image / Compose / SBOM / Trivy checks passed.
- This is disposable CI evidence, not a target-host deployment or independent security certification.

Evidence links:
- [CI run #199](https://github.com/khanhkit/CodeLearn/actions/runs/48819638876)
- [Private-beta readiness gate](https://github.com/khanhkit/CodeLearn/blob/poc/initial-implementation/docs/2026-12-09-private-beta-readiness.md)
- [Independent Isolate review request](https://github.com/khanhkit/CodeLearn/blob/poc/initial-implementation/docs/security/2026-12-11-isolate-independent-review-request.md)

## Readiness: NOT READY

The latest committed readiness gate explicitly blocks first deployment / real learner use. Outstanding gates include:

1. Independent review and disposition for the Isolate 2.7 setuid / direct CLI / seccomp / namespace / cgroup / mount / host-firewall boundary. The review request is a request, not an approval.
2. Dedicated disposable execution host, authenticated app-to-worker transport, deny-by-default ingress and egress, and target-kernel validation.
3. Production operations: terminal-job retention, cancellation, metrics/alerts, load, shutdown/failover, disk-pressure and full-database behavior.
4. Off-host backup, independent key custody, target-storage restore drill, and rollback rehearsal.
5. Source rights, provenance, statement/reference/test review and named independent reviewer approval for published exercises.
6. Privacy, safeguarding, age/consent, identity and account-recovery decisions.
7. Any remote access must remain localhost/loopback until mandatory Access policy and origin-bypass resistance are independently verified.

Do not infer deployment readiness from green CI. Do not enable production Run/Submit, publish the exercises, deploy a worker, expose a tunnel/DNS route, or merge PR #1 based only on this handoff.

## Required next step to finish the requested WIP commit

A permitted CodeLearn working tree must be made available outside the excluded KitControl workspace, or the user must explicitly authorize access to the existing KitControl-contained checkout. Then:

1. Capture `git status --short --branch`, `git diff --stat`, tracked diff, untracked-file inventory, and ignored/generated-file inventory before mutation.
2. Review all changes for secrets, credentials, learner data, local databases, build outputs, caches, and generated artifacts. Do not blindly commit every untracked or ignored file.
3. Preserve all legitimate source, tests, migrations, fixtures, problem statements, testcase/rubric assets, and documentation. Keep secrets out of Git.
4. Run the relevant tests and `git diff --check`; record exactly which checks ran and their results.
5. Commit the complete reviewed WIP to `poc/initial-implementation`, push, verify the resulting remote head, and confirm PR #1 remains Draft/Open.
6. Re-run GitHub Actions on the exact new commit. A previous green run does not validate new code.

## Scope of this handoff commit

- Adds this handoff document only.
- Does not stage or commit any local implementation WIP.
- Does not change `main`, merge PR #1, deploy containers, push images, modify persistent volumes, configure Cloudflare, enable execution, or publish exercises.
