# CodeLearn private POC runbook

Status: private, single-owner evaluation only. This is not a public beta deployment guide or a security certification.

## Supported runtime and current readiness

- Supported: Node 24 Trixie Docker image, non-root, read-only root filesystem, dropped capabilities, no-new-privileges, 1 CPU ceiling, loopback-only host binding.
- Not supported: experimental Distroless target. Its embedded PostgreSQL executable is not present in the runtime package path; the CI experiment is non-blocking and must not be deployed.
- PostgreSQL is embedded in the application container and persists in the named `code-practice-poc-data` volume. Do not expose its port.
- Learner C execution is disabled by default. No live Judge0 deployment has been validated. Do not set `JUDGE0_EXECUTION_ENABLED=true` or connect a shared/public judge service.
- The two checked-in content records are candidate drafts with pending evidence. They are intentionally not visible in the public catalogue. Do not mark rights/reviewer evidence passed just to make the catalogue non-empty.
- The application has no email verification, password reset, MFA, guardian-consent workflow, public deletion/export workflow or approved jurisdiction policy. Keep access private and use synthetic test accounts only.

## Prerequisites

- Docker Engine and Docker Compose v2 on a dedicated host/container boundary approved by the operator.
- Node 24 is only needed if building/testing outside Docker; the supported Docker image builds its own runtime.
- At least 1 CPU is reserved as a ceiling for the app; choose RAM and storage limits only after measuring the actual host and preserving headroom for KitMCP. Do not assume the 3 GiB CI cgroup benchmark is a deployment recommendation.
- An operator-controlled private HTTPS reverse proxy / Cloudflare Access policy if remote preview is needed. The app itself binds to `127.0.0.1:8788`.

## First local start

Run from `implementation/poc`:

```sh
umask 077
cp .env.example .env
```

Edit `.env` and replace `CLAB_ADMIN_EMAIL`, `CLAB_ADMIN_PASSWORD` (unique, at least 14 characters) and `CLAB_ADMIN_NAME`. Keep `JUDGE0_URL`, `JUDGE0_TOKEN` empty and `JUDGE0_EXECUTION_ENABLED=false`. Keep `APP_ORIGIN=http://127.0.0.1:8788` for local-only use.

Then:

```sh
docker compose -f compose.yaml config --quiet
docker compose -f compose.yaml build --pull
docker compose -f compose.yaml up -d
docker compose -f compose.yaml ps
docker compose -f compose.yaml logs --tail=100 app
```

Open `http://127.0.0.1:8788`. Sign in with the bootstrap owner credentials. The first launch applies migrations and provisions the owner only if it does not already exist; restart does not silently reset an existing password.

## Import repository-owned drafts

The Docker database is intentionally not published to the host. Use the application admin import screen:

1. Sign in as the owner-admin.
2. Open **Quản trị catalogue**.
3. Paste the full JSON array from `content/drafts/2026-12-07-seed-candidates.json` into the import box.
4. Select **Import bản nháp**.
5. Confirm `bt-0085` and `bt-0089` appear as drafts and the admin-only QA panel shows testcase weights, private IO, rubric, hints and reference solutions.

Import is draft-only and idempotent for an identical immutable `(id, version)`. A changed record requires a new version. Learner/public catalogue routes return published records only. Do not publish the current drafts: the six evidence groups are pending, and owner-entered evidence is not independent rights clearance.

For an isolated `local-poc` launcher, the loopback-only CLI flow is documented in `content/README.md`. Do not point that CLI at a remote or Docker-internal database.

## Private HTTPS preview — do not expose until all checks pass

Remote preview requires all of the following before creating a tunnel/DNS route:

- A mandatory Cloudflare Access (or equivalent) allowlist is enforced at the edge, including the owner-admin; origin is not reachable around the edge.
- `APP_ORIGIN` equals the exact external HTTPS origin, and the reverse proxy forwards the original Host/Origin correctly.
- The host port remains bound to loopback; no direct public port mapping is added.
- The owner has tested login/logout, CSRF rejection, role isolation, data persistence after restart, draft import, hidden-test non-disclosure, backup and restore, and rollback.
- No real learner/minor data is present. Use synthetic accounts only.

Only after the edge policy is independently verified, set `APP_ORIGIN=https://<approved-private-host>` in the untracked `.env`, recreate the app container, and configure the reverse proxy/tunnel to `http://127.0.0.1:8788`. Do not treat a tunnel as authentication. Do not configure LLM keys or Judge0 credentials in this phase.

## Backup and restore

Use the encrypted backup CLI and a dedicated owner-only key file. Keep both key and backup outside Git and outside the app container's writable data volume. Follow the exact flags and file permission requirements in `README.md` and `tools/data-backup-cli.ts`; do not invent a key or store it beside the backup. Verify restore into a new database name before switching `CLAB_PG_DATABASE`. Keep the original database/backup untouched until the restored app passes health, login, catalogue, attempts and progress checks.

Never use `docker compose down -v` except for an intentional destructive reset after a verified backup. Normal stop/restart uses `docker compose down` / `up -d` and preserves the named volume.

## Smoke-test checklist

- [ ] `docker compose config --quiet` succeeds without printing secrets.
- [ ] Container is healthy, non-root, read-only root, no capabilities, no-new-privileges, 1 CPU limit, loopback-only published port.
- [ ] Owner can log in; wrong password fails; logout revokes the session.
- [ ] Learner registration/login works with synthetic data; learner cannot access `/api/admin/*`.
- [ ] Repository content imports as drafts and is visible only to owner-admin.
- [ ] Public catalogue remains empty until a task is genuinely approved and published.
- [ ] Draft source saves survive restart; one account cannot read another account's attempts/source.
- [ ] Run/Submit honestly reports execution disabled; no code is claimed to have run.
- [ ] Encrypted backup is created; restore into a separate database succeeds; restored catalogue and learner state match.
- [ ] Rollback to the previous image preserves the database volume.
- [ ] Remote preview, if any, is blocked by Access for every non-allowlisted identity and cannot bypass Access at the origin.

## Rollback

1. Record the current image ID and confirm a recent encrypted backup exists.
2. Stop only this compose project: `docker compose -f compose.yaml down` (do not add `-v`).
3. Restore the previous image tag/digest in the compose file or deploy the previous known-good revision.
4. Start the same compose project and volume; verify `/api/health`, owner login, catalogue and attempts.
5. If a migration is not backward-compatible, do not point the old binary at the migrated database. Restore the pre-upgrade backup into a separate database and switch only after validation.

## Explicitly out of scope

No public DNS, public signup, public ranking, real minor/student data, LLM integration, Judge0 enablement, Distroless deployment, Docker socket mount, privileged container, arbitrary host compiler execution or production claim is authorized by this runbook.
