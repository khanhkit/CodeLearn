# CodeLearn Autopilot Checkpoint 0036 — repository data consolidation and private-beta gate

- Date: 2026-12-09 ICT.
- Parent: checkpoint 0035 in the KitControl source-of-truth project tree.
- Public repository: `khanhkit/CodeLearn`.
- PR #1: https://github.com/khanhkit/CodeLearn/pull/1 — OPEN, Draft.
- Branch: `poc/initial-implementation`.
- Last pushed head at checkpoint start: `1188349d2290577d0a7d8a7a5e21df0b6c9084cf`.
- Base `main`: `dac4a0a8d95834ada47e632c3da4c2ad4a0a4524`, unchanged.
- No merge, image registry push, target-host deployment, public tunnel, live Judge0 or real learner data.

## Repository data consolidation — commit 1188349

- Added the user-provided Version B 70-page PDF and raw extraction to `implementation/poc/content/source/`.
- Source SHA-256: `aae4106e4aebcebed78004e8d370c01c9b61bfb51ae19e03e8fb56941cf0bcbf`.
- Preserved the 929 numbered-item index, positioned text blocks, convenience extraction, page text and extraction tool.
- The earlier encrypted Version A Drive mirror is intentionally not redistributed.
- Added the available C Learning Catalog v3 archive to `implementation/poc/content/archive/2026-12-09-c-catalog-v3/`: 101 safe-field previews (source items 1–30 plus authored graduation items 930–1000), schema, index, source inventory/geometry, reports, handbook and evidence.
- The selective archive omitted `private/`; original reference C, spec and private hidden `.in/.out` fixtures are absent. The 101 previews are research-only/non-importable; 899 source tasks remain semantic drafts.
- The two current app-importable records remain `bt-0085` and `bt-0089`, containing 24 testcase IO pairs, reference solutions, hints, rubric v1.0.0, testcase weights and six pending evidence groups. Neither is published.
- Added the deployment/rollback runbook and clarified Docker import through owner-admin UI; the CLI remains loopback-only.
- Copied relevant product research and first-batch import-readiness audit documents into the public repo.

## Content integrity validation

A strengthened `tools/validate-content.ts` now verifies:
- Version B PDF SHA-256 and 70-page metadata;
- exactly 929 indexed source items;
- exactly 101 safe archive previews;
- every available checkpoint-listed artifact hash;
- two full importable drafts, 24 hidden testcases, examples, reference solutions, hints, weighted rubrics and pending evidence.

`research_info.json` was referenced in the historical checkpoint but is absent from the selective archive; the validator verifies all available checkpoint-listed artifacts and does not invent the missing file.

## CI run #109 — commit 1188349

Run: https://github.com/khanhkit/CodeLearn/actions/runs/48344083716 — **SUCCESS**.

- x64: PostgreSQL/Fastify 196/196, unit 33/33, browser 40/40, backup security 15/15, launcher, production build, content validation, npm audit all pass.
- Native ARM64: same functional suite counts and all pass.
- CodeQL JavaScript/TypeScript: PASS.
- Native ARM64 regular Trixie Docker build, architecture assertion, SBOM, Trivy policy, restricted container health/restart: PASS.
- ARM64 image size: `368236388` bytes. CycloneDX SBOM: 153 components.
- Trivy: 46 HIGH package records across 11 CVEs; all 46 currently have no fixed version. This is not a zero-CVE image. The policy retains all findings and rejects fixed HIGH/CRITICAL findings.
- Native ARM64 3 GiB/no-swap cgroup: 196/196 PostgreSQL integration checks; sampled workload peak `1,989,398,528 B`; cgroup `memory.peak` `1,991,557,120 B`; `oom=0`, `oom_kill=0`, `oom_group_kill=0`. Whole-container combined-stack benchmark, not production DR certification.
- Experimental Distroless still fails PostgreSQL startup because embedded `postgres` is absent from its runtime package path. The job-level `continue-on-error` left a red PR check even though the workflow conclusion was success. The next workflow update changes Distroless to manual opt-in only (`CODELEARN_EVALUATE_DISTROLESS=true`); it is skipped by default.

Artifacts: x64 test evidence `16305806069`, ARM64 test evidence `16304562280`, cgroup `16305196873`, ARM64 security `16306096208`, SBOM `16306146160`.

## Current private-beta readiness

**NOT READY for end-to-end learner coding practice.** The code and database are well-tested, but there is no target-host deployment or live isolated execution provider. The app intentionally reports execution disabled and Run/Submit fail closed. The public catalogue remains empty because the two complete candidate records have pending content/rights/reviewer evidence.

See `docs/2026-12-09-private-beta-readiness.md` for the gate matrix and exact acceptance checklist. Principal blockers:

1. KitMCP coding environment has no Docker CLI; no local container build/start, persistent volume mutation or deployment was attempted. Target-host native deployment remains unverified.
2. No dedicated isolated Judge0 CE instance/worker has been deployed or independently tested. Do not enable execution or use a shared/public judge.
3. At least one task needs complete source/rights/statement/reference/test/checker/rubric and independent review before publication. Current two drafts remain unpublished; archive 101 previews lack private test/reference assets.
4. Off-host backup, separate key custody, retention and restore/rollback drill on target storage remain open.
5. No Cloudflare Access tunnel, public DNS, approved jurisdiction/child-safety workflow, email verification, MFA or real learner data.

## Canonical KitControl sync

The public branch's newer code was copied back to the canonical KitControl `implementation/poc` tree, including weighted grading, migrations, tests, tools, Dockerfile, content source/archive and private runbook. Local generated build outputs and caches were not copied. `apps/api/src/app.ts` and `apps/web/src/main.tsx` match the public branch after sync. The root detailed POC README and project research files were preserved and augmented rather than overwritten.

## Next work

1. Push the strengthened source/archive validator, private-beta readiness gate and manual opt-in Distroless workflow change; rerun full CI.
2. Resolve any remaining functional/CI issue without weakening safety gates.
3. Wait for an approved Docker-capable target host and dedicated isolated Judge0 boundary before deployment or execution enablement.
4. Continue first-batch content review; do not fabricate missing historical assets or evidence.

No worker/session is left running after this checkpoint. No production readiness claim is made.
