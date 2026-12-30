> SUPERSEDED on 2026-12-10 by checkpoint 0048. This checkpoint describes the experimental SQLite journal and pre-outbox architecture only; do not use it as the current CodeLearn state.

# CodeLearn autopilot checkpoint 0047 — cgroup orphan recovery + bounded journal

Date: 2026-12-10 (ICT)

## Verified repository and CI state

- Public repository: `khanhkit/CodeLearn`, branch `poc/initial-implementation`.
- Current committed head: `a6d8c5f93a2c19e113e28f25552d5ea6fffa764d` (`Recover orphaned Isolate cgroups from lock records`).
- PR #1 remains OPEN / Draft; `main` unchanged; no merge, image push, deployment, tunnel or DNS change.
- GitHub Actions [run #179](https://github.com/khanhkit/CodeLearn/actions/runs/48556225150) completed SUCCESS on native x64 and native ARM64.
- Both architectures passed app/browser E2E 25/25, Isolate hardening 18/18, adapter HTTP contract 8/8, and the existing adapter lifecycle/persistence/reconciliation tests. All 11 workflow jobs succeeded or were intentionally skipped (optional Distroless).
- Run #179 artifacts: E2E x64 `16409329210`, ARM64 `16410277873`; Isolate x64 `16410817179`, ARM64 `16408884328`; official GCC 9.2.0 `16409548384`; ARM64 backup `16408629935`; ARM64 SBOM `16409788120`.
- Run #179 exercised a real cgroup-only orphan: remove the sandbox box directory but retain the cgroup and non-empty Isolate lock record; restart the adapter; verify cgroup removal, lock truncation and retrieval of the earlier completed result token.
- Official Judge0 GCC 9.2.0 compatibility, native ARM64 PostgreSQL/API/launcher/browser, encrypted backup/restore and image checks remained green in the workflow.

## New local follow-up — not committed / not CI-verified

- Added a 256 MiB SQLite page-count ceiling to the adapter's persistent result journal. This is intentionally limited to the main DB; transient rollback-journal space is additional and must be included in disk sizing.
- Added tests for the configured page limit and actual refusal to grow beyond a deliberately small test cap (`SQLITE_FULL`); DB file remains within the configured cap and reopens successfully.
- Local adapter stdlib suite: **27/27 PASS**. Python compile, shell syntax and `git diff --check` PASS.
- Added `docs/architecture/2026-12-10-execution-outbox-worker-design.md`, a proposal for transactional PostgreSQL outbox insertion, dispatch/poll worker leases, heartbeat, ambiguous provider outcomes and recovery tests. It does not change runtime behavior.
- These code/test/doc changes remain modified or untracked and uncommitted. The independent Isolate boundary review is a preliminary local research document. No Git stage/commit/push was performed.

## Security review findings

A preliminary source-level Isolate 2.7 review is recorded in `docs/research/2026-12-10-isolate-setuid-boundary-review.md`. It is explicitly not an independent audit. Open findings include direct setuid CLI reachability from the adapter UID (P1), seccomp denylist rather than syscall allowlist (P1), unrestricted box initialization within the configured range (P2), incomplete systemd hardening (P2), and CI token/private-bridge transport not being production authentication (P2). Production requires a dedicated disposable worker, independent review and explicit mitigations.

## Current host constraints

- KitControl ext4 available: 14,987,997,184 bytes of 206,900,281,344 bytes (~7.24%); below the user's 10% SafeDiskCleanup threshold.
- No local Docker build/pull, volume creation, target-host deployment, registry push or Cloudflare tunnel/DNS action.
- Outer KitControl workspace remains heavily dirty (1,506 status entries at last count); preserve all WIP and Git metadata. No broad cleanup.

## Readiness

**NOT READY for first deployment or end-to-end learner use.** Production `JUDGE0_EXECUTION_ENABLED=false`; no production worker is deployed. Remaining gates include independent privilege-boundary sign-off, production Postgres outbox/lease/heartbeat/reconciliation design, authenticated worker transport and firewall policy, monitoring/audit/incident operations, target-host validation, off-host backup/key custody/restore, source rights and independent review of content, privacy/safeguarding and account controls. Both task candidates remain unpublished; public-repository hidden-test visibility remains the accepted data-as-code tradeoff.

## Next actions

1. Finish adversarial tests and review of the SQLite page cap (including full-disk/rollback-journal behavior), then run native x64 + ARM64 GitHub Actions on a new commit only after the local evidence is clean.
2. Implement the reviewed PostgreSQL outbox + worker lease/heartbeat + reconciliation lifecycle from the new design; do not mistake the adapter SQLite result journal for a distributed queue.
3. Continue independent privilege-boundary review and record mitigations/required reviewer sign-off.
4. Keep production execution disabled and do not deploy until every private-beta gate passes.
