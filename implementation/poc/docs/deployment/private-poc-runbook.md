# CodeLearn private POC runbook

Status: private, single-owner evaluation only. This is not a public beta deployment guide or a security certification.

## Supported runtime and current readiness

- Supported target: Node 24 Trixie app image plus a separate PostgreSQL 18.7 service. The app is non-root, read-only, drops capabilities, uses `no-new-privileges`, has a 1 CPU ceiling and binds to loopback.
- PostgreSQL is the **only database engine and database authority**. The app uses `clab_app`; the host-level Isolate worker uses `codelearn_runner`. Both connect to the same `clab_pg_data` cluster. No SQLite, Redis, embedded database, app-local DB file or worker-local DB is allowed.
- The app image contains no PostgreSQL server/binary or data volume. PostgreSQL's published host port is loopback-only for the host worker; never expose it publicly.
- The old Distroless experiment is retired and not a supported target.
- Learner C execution remains disabled by default. Run #199 validates the PostgreSQL-only app + host Isolate adapter topology on native x64 and ARM64, including live PostgreSQL TLS hostname/CA rejection and runner-role privilege matrix; this is not target-host security approval or deployment evidence. Do not set `JUDGE0_EXECUTION_ENABLED=true` outside disposable CI until the queue, security and operations gates are accepted.
- The two checked-in content records are candidate drafts with pending evidence. They are intentionally not visible in the public catalogue. Do not mark rights/reviewer evidence passed just to make the catalogue non-empty.
- The application has no email verification, password reset, MFA, guardian-consent workflow, public deletion/export workflow or approved jurisdiction policy. Keep access private and use synthetic test accounts only.

## Prerequisites

- Docker Engine and Docker Compose v2 on a dedicated host/container boundary approved by the operator.
- Node 24 is needed to build/test locally; the supported app image builds its own runtime.
- A dedicated Isolate host/VM with cgroup v2 is required before execution can be considered for deployment. Do not put the runner into the app container.
- At least 1 CPU is reserved as a ceiling for the app; choose RAM and storage limits only after measuring the actual host and preserving headroom for KitMCP. Do not assume the 3 GiB CI cgroup benchmark is a deployment recommendation.
- An operator-controlled private HTTPS reverse proxy / Cloudflare Access policy if remote preview is needed. The app itself binds to `127.0.0.1:8788`.

## First local start

Run from `implementation/poc`:

```sh
umask 077
cp .env.example .env
```

Edit `.env` and generate independent 64-character hex values for `CLAB_PG_SUPERUSER_PASSWORD`, `CLAB_PG_APP_PASSWORD` and `CLAB_PG_RUNNER_PASSWORD`. Set `CLAB_ADMIN_EMAIL`, `CLAB_ADMIN_PASSWORD` (unique, at least 14 characters) and `CLAB_ADMIN_NAME`. Keep `JUDGE0_URL`, `JUDGE0_TOKEN` empty and `JUDGE0_EXECUTION_ENABLED=false`. Keep `APP_ORIGIN=http://127.0.0.1:8788` for local-only use. Do not reuse passwords across roles.

Then:

```sh
docker compose -f compose.yaml config --quiet
docker compose -f compose.yaml build
docker compose -f compose.yaml up -d
docker compose -f compose.yaml ps
docker compose -f compose.yaml logs --tail=100 postgres app
```

Open `http://127.0.0.1:8788`. The app startup applies all committed migrations, including 011, to the separate `codelearn` database before binding the HTTP listener. Migration 011 adds durable background provider polling; API GET is only a status read/opportunistic due-poll path, not the sole mechanism that advances jobs. The app receives only the `clab_app` connection string. The PostgreSQL superuser password is never injected into the app service. Bootstrap reads app/runner role passwords from the postgres container environment inside psql (`\getenv`), not from psql command-line arguments. The `clab_pg_data` volume is the only persistent database directory; an app restart must not recreate or replace PostgreSQL.

PostgreSQL publishes `${CLAB_PG_HOST_PORT:-55439}` on host loopback only. The host Isolate worker, when separately approved and provisioned, uses `DATABASE_URL=postgresql://codelearn_runner:<runner-hex-password>@127.0.0.1:55439/codelearn`. The app container uses the Compose-private hostname `postgres`. Both URLs must resolve to the same cluster/database; do not configure a second database endpoint or SQLite state. For a split-host worker, use the WireGuard-only procedure in `split-host-runner.md`; the adapter rejects a remote PostgreSQL URL unless libpq uses `PGSSLMODE=verify-full`, `PGGSSENCMODE=disable` and a CA file readable by `codelearn-isolate`. The `clab_app` role owns the schema and can create/alter application tables inside it, but it does not receive database-level `CREATE` or `CREATEDB` privileges; the bootstrap process creates the schema before the app starts.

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

Use the one-shot app image CLI documented in the PostgreSQL backup section of `README.md`. Mount an owner-only key file read-only and an external backup directory read/write; no host DB directory or superuser credential is added to the long-running app container. Backup runs with `DATABASE_URL`. Restore additionally requires a short-lived `DATABASE_ADMIN_URL` for the same cluster, supplied only to the one-shot CLI container and unset immediately afterwards. Verify restore into a new database name before switching `CLAB_PG_DATABASE`. Keep the original database/backup untouched until the restored app passes health, login, catalogue, attempts and progress checks.

Never use `docker compose down -v` except for an intentional destructive reset after a verified backup. Normal stop/restart uses `docker compose down` / `up -d` and preserves the named volume.

## Smoke-test checklist

- [ ] `docker compose config --quiet` succeeds without printing secrets.
- [ ] App container and PostgreSQL service are both healthy; app is non-root/read-only/no-capabilities/no-new-privileges; DB port is loopback-only and never internet-facing.
- [ ] App and worker use the same PostgreSQL cluster with separate `clab_app` and `codelearn_runner` roles; no SQLite/Redis/other DB process exists.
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

No public DNS, public signup, public ranking, real minor/student data, LLM integration, Judge0 enablement, Distroless deployment, Docker socket mount, privileged container, arbitrary host compiler execution or production claim is authorized by this runbook. Run #199 green does not waive independent Isolate privilege-boundary review, dedicated target-host approval, content rights/reviewer approval, privacy/safeguarding or off-host DR gates.

## Read-only PostgreSQL runtime diagnostics

Run from `implementation/poc`: `psql -X -v ON_ERROR_STOP=1 "$DATABASE_URL" -f docs/operations/postgresql-runtime-report.sql` with an operator account that can read PostgreSQL statistics. The report uses a read-only transaction, short statement/lock timeouts and aggregate-only fields; it deliberately omits source snapshots, hidden tests, learner identifiers, provider tokens and result payloads. It reports database/table footprint, job state/age, overdue poll work, outbox lease age, runner-ledger retention and PostgreSQL transaction/temp-file statistics. It is a diagnostic snapshot, not an alerting system or a hard quota. Set explicit disk/age thresholds and wire alerts before accepting real learner traffic; do not infer a safe maximum database size from this report alone.
