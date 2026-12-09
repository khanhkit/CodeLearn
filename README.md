# CodeLearn

A local-first, public self-learning platform for beginner C programming (ages 12–20).

This repository contains the scoped POC implementation and its architecture/research decisions. It is **not** approved for public launch or production deployment.

## Start here

- [Architecture decision record](./ARCHITECTURE.md)
- [POC implementation and Docker workflow](./implementation/poc/README.md)
- [Versioned problem bank, testcases, grading rubrics, source PDF and catalog archive](./implementation/poc/content/README.md)
- [Private POC deployment and rollback runbook](./implementation/poc/docs/deployment/private-poc-runbook.md)
- [MVP requirements](./docs/2026-12-04-public-self-learning-mvp-requirements.md)
- [Implementation backlog](./docs/2026-12-04-mvp-implementation-backlog.md)
- [Private beta readiness gate](./docs/2026-12-09-private-beta-readiness.md) — exact blockers before real learner use.

## Versioned content and grading (Data-as-Code)

The canonical content bank is [`implementation/poc/content/`](./implementation/poc/content/README.md). The repository now includes the user-provided Version B source PDF and raw extraction, the 101-record safe-field historical catalog archive, and two complete POC-importable candidate records with every testcase input/expected output, reference solution, hints, source provenance, reviewer evidence, per-case points, rubric criteria, checker version and output-normalization version. These are normal Git files, not data that exists only in a Docker volume or a developer's local database. The 101-record archive lacks its original private reference/test assets and is explicitly non-importable; 899 source tasks remain semantic drafts. The earlier encrypted Version A mirror is not redistributed.

PostgreSQL is rebuilt from committed migrations plus `npm run content:import`; content records are imported as unpublished drafts and the publish endpoint enforces the evidence and scoring gates. Runtime/learner state stays in PostgreSQL and follows the database backup/restore path. Because this repository is public, statements, hidden testcase IO, reference solutions and rubrics committed here are also publicly readable; `private_data` only means admin-only in the running application API. The two importable candidate tasks remain drafts with review evidence pending. The archived 101 previews are research-only and cannot be promoted into the app without recovering or authoring their complete grading assets.

Only runtime secrets belong outside Git: database/auth credentials and any future LLM provider key, in an ignored local `.env` or deployment secret store. `.env.example` contains empty LLM placeholders only; no LLM provider is connected. Never commit populated `.env` files or keys.

## POC boundary

React 19 + TypeScript + Vite, Fastify 5, and embedded PostgreSQL 18.6 in a single Docker container. The catalogue starts empty; imported exercises remain unpublished until reviewed. Local owner-admin bootstrap is for development only. Arbitrary C compilation and execution are disabled and return an explicit 503.

The Compose service binds to host loopback only, has a 1 CPU ceiling, runs non-root with a read-only root filesystem, and persists data in a named volume. Do not expose it to the public internet.

## Status

This is an implementation POC, not a production service or online judge. The current CI has passed the x64 and native ARM64 functional suites (196 PostgreSQL/Fastify checks and 40 desktop/mobile browser checks per architecture), CodeQL, native ARM64 Docker build/health/restart smoke, and a 3 GiB/no-swap backup/restore workload. The regular Node 24 Trixie runtime is the verified Docker default. The experimental Distroless candidate still cannot start embedded PostgreSQL because the `postgres` executable is absent from its runtime package path; its CI evaluation is now manual opt-in only and skipped by default; the supported Trixie runtime remains the release gate. The ARM64 regular image scan reports 46 HIGH findings across 11 CVEs, all currently without a published fixed version; the scan policy rejects fixed HIGH/CRITICAL findings but this is not a zero-CVE result. Production authentication/hardening, content rights and independent review, child-safety/privacy policy, and an independently reviewed execution-isolation boundary remain open. Arbitrary C compilation and execution are disabled.
