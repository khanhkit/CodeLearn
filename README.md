# CodeLearn

A local-first, public self-learning platform for beginner C programming (ages 12–20).

This repository contains the scoped POC implementation and its architecture/research decisions. It is **not** approved for public launch or production deployment.

## Start here

- [Architecture decision record](./ARCHITECTURE.md)
- [POC implementation and Docker workflow](./implementation/poc/README.md)
- [MVP requirements](./docs/2026-12-04-public-self-learning-mvp-requirements.md)
- [Implementation backlog](./docs/2026-12-04-mvp-implementation-backlog.md)

## POC boundary

React 19 + TypeScript + Vite, Fastify 5, and embedded PostgreSQL 18.6 in a single Docker container. The catalogue starts empty; imported exercises remain unpublished until reviewed. Local owner-admin bootstrap is for development only. Arbitrary C compilation and execution are disabled and return an explicit 503.

The Compose service binds to host loopback only, has a 1 CPU ceiling, runs non-root with a read-only root filesystem, and persists data in a named volume. Do not expose it to the public internet.

## Status

This is an implementation POC, not a production service or online judge. Native ARM64 runtime verification, full PostgreSQL/browser acceptance, production authentication, content rights approval, child-safety/privacy policy, and an independently reviewed execution-isolation boundary remain open.
