# Code Practice Platform — POC 0.5.0

This implementation is a scoped port of the recovered **C Lab POC0.4 recreated** source. The read-only recovery snapshot is retained separately in the KitControl research workspace and is not included in this application build context; this folder is the active implementation copy.

## Included

- React 19 + TypeScript + Vite frontend.
- Fastify 5 modular-monolith API.
- Embedded PostgreSQL 18.6 in the same container, persisted under `/data`.
- Public catalogue projection (`published=true` only).
- Local one-time owner-admin bootstrap, learner sessions, HttpOnly cookie, CSRF, origin checks and ownership checks.
- Immutable imported exercise versions; content importer accepts only public fields and imports as unpublished drafts.
- Draft revision/CAS and monotonic help events.
- Execution adapter remains disabled: `/api/runs` and `/api/submissions` fail closed with 503.

## Run locally

Requirements: Node 24+, Linux x64 or ARM64 for the pinned embedded PostgreSQL binary, and a non-root account.

```sh
npm ci
npm run build
CLAB_MODE=local-poc npm run local
```

Open the `LOCAL POC` URL printed to the terminal. The URL contains a one-time bootstrap code. The local mode is not production authentication and must not be reverse-proxied or exposed publicly.

## Build/run the single-container Docker POC

Requirements: Docker Engine with Compose v2 and a Linux x64/ARM64 host. ARM64 is the target architecture for the current KitMCP host; native image/runtime verification remains pending.

```sh
cp .env.example .env
docker compose -f compose.yaml build
docker compose -f compose.yaml up -d
docker compose -f compose.yaml logs -f app
```

Open `http://127.0.0.1:8788`. The bootstrap code is printed in the app logs. Stop with `docker compose -f compose.yaml down`; persistent data remains in `code-practice-poc-data`. `down -v` deletes that POC database volume and should only be used when intentionally resetting the POC.

The service publishes only on host loopback, has a 1.0 CPU ceiling, drops Linux capabilities, is read-only except `/data` and bounded `/tmp`, and runs as the unprivileged `node` user. No RAM cap is set because the owner has not specified one. Do not expose this POC to the public internet.

## Explicitly not implemented

- No arbitrary C compile/run, hidden-test judge or public execution.
- No production signup, account recovery, MFA, guardian consent or privacy/jurisdiction workflow.
- No production-ready admin recovery; the one-time bootstrap mechanism is local POC only.
- No public ranking, AI hints, Memmaid renderer, mastery model, backup automation or production observability.
- No normalized/published source exercise catalog seeded by default.

The database starts empty by design. Importing a candidate does not publish it. Publication still requires verified provenance, statement, language, C17 toolchain profile, tests, trusted reference, checker, rights review and owner approval.

## Verify

```sh
npm test
npm run build
```

GitHub Actions runs the domain tests, TypeScript/Vite build, temporary embedded-PostgreSQL/API integration suite, native local-launcher health test, Chromium desktop/mobile browser acceptance, and a QEMU-backed ARM64 image build and a container startup/health smoke test against embedded PostgreSQL. Test evidence and screenshots are uploaded as a short-lived workflow artifact. The ARM64 image is not pushed to a registry. QEMU startup evidence is not equivalent to native ARM64 runtime verification on the target host.
