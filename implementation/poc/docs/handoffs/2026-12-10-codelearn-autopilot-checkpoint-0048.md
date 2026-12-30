# CodeLearn autopilot checkpoint 0048 — PostgreSQL-only runtime + transactional dispatch outbox

Date: 2026-12-10 (ICT)

## Source of truth and repository

- Repository: `khanhkit/CodeLearn`.
- Branch: `poc/initial-implementation`.
- Base commit: `a6d8c5f93a2c19e113e28f25552d5ea6fffa764d` (`Recover orphaned Isolate cgroups from lock records`).
- Changes in this checkpoint are local working-tree changes at capture time; no stage/commit/push/merge/deploy is recorded here.
- Prior checkpoint 0047 is retained as history but superseded; it describes the now-removed SQLite adapter journal.

## Architecture decisions applied

- PostgreSQL 18.7 is the single runtime database authority. One cluster stores application/catalogue/learner records, execution jobs, source snapshots, outbox intent, adapter results and provider tokens.
- Separate `postgres` and `app` Compose services. App image has no PostgreSQL server/binary, DB data volume, password file or local database.
- The app uses `clab_app`; the host Isolate adapter uses `codelearn_runner`; operator-only PostgreSQL superuser credential is not injected into the app container.
- `embedded-postgres` remains only in devDependencies for disposable PostgreSQL integration fixtures; no production app runtime starts a second database process.
- No SQLite, Redis, worker-local database or second PostgreSQL cluster is used by the runtime topology.
- Migration 009 stores adapter token/status/results in `clab_recreated.runner_submissions` in PostgreSQL.
- Migration 010 adds durable `execution_outbox`, stored stdin, dispatch state, worker lease/heartbeat and indexes.
- POST execution now commits the job, immutable source, stdin and outbox row atomically. The opted-in background dispatcher claims with `FOR UPDATE SKIP LOCKED`, commits `SUBMITTING` + 30-second lease before external I/O, persists tokens/outbox delivery atomically, and transitions expired/ambiguous submissions to `RUNNER_SUBMISSION_UNCONFIRMED` without automatic repost.
- Two API instances sharing one PostgreSQL cluster were tested; one outbox row resulted in exactly one provider submission.

## Verified local evidence

- `npm audit --audit-level=high`: zero vulnerabilities.
- `npm test`: 34/34 PASS.
- `npm run build`: TypeScript + Vite production build PASS.
- `npm run test:postgres`: **199/199 PASS**. Includes migration 010, dispatch outbox, two-instance no-duplicate submission, expired lease no-replay, API/PG restart and encrypted backup/restore.
- `npm run test:backup`: 15/15 security checks PASS.
- `npm run content:validate`: PASS; 2 importable drafts, 24 testcase IO pairs, all drafts unpublished.
- PostgreSQL-backed Python Isolate adapter tests: 27/27 PASS with psycopg 3.3.10.
- Real external PostgreSQL least-privilege smoke: app entrypoint startup, login and session continuity after API restart using `clab_app`; adapter tests using only `codelearn_runner`; PASS.
- `actionlint .github/workflows/code-practice-poc.yml`: PASS.
- Python compile, shell syntax and `git diff --check`: PASS.

## Remaining blockers before use/deployment

- Native x64 + ARM64 GitHub Actions run for the new two-service Compose/shared-PostgreSQL topology and host Isolate adapter has not run; historical #179 is only evidence for the previous SQLite/embedded-PG topology.
- Playwright browser tests could not run on this KitMCP host because its system `libatomic.so.1` prerequisite is absent. GCC is not installed locally, so draft reference verification must run in GitHub Actions.
- Provider result polling still runs from the authenticated GET job handler. Poll leases/background polling, bounded backoff, cancellation and terminal-job retention cleanup are not implemented.
- Independent Isolate setuid/cgroup/mount/seccomp/host firewall review remains open; the existing boundary review is preliminary, not an independent audit.
- Rights/reviewer approval for content, public Git hidden-test confidentiality tradeoff, identity/MFA/recovery, privacy/safeguarding/age consent, off-host backups/key custody, monitoring/incident operations and target-host capacity are not approved.
- Production `JUDGE0_EXECUTION_ENABLED=false`; no production worker deployed; no image registry push, merge, Docker deployment, tunnel or DNS exposure.
- KitMCP host ext4 remains below the user's 10% free-space gate; no local Docker operation.

## Readiness

**NOT READY for first deployment or real learner use.** The dispatch outbox is now implemented and locally verified; the complete async execution lifecycle and native CI/topology validation remain release gates.
