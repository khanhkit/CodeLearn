#!/usr/bin/env bash
set -Eeuo pipefail
NETWORK="${1:-codelearn-ci}"
DB_NAME=codelearn
SUPER_PASS="$(openssl rand -hex 32)"
APP_PASS="$(openssl rand -hex 32)"
RUNNER_PASS="$(openssl rand -hex 32)"
ADMIN_PASS="$(openssl rand -hex 24)"
JUDGE_TOKEN="$(openssl rand -hex 32)"
for secret in "$SUPER_PASS" "$APP_PASS" "$RUNNER_PASS" "$ADMIN_PASS" "$JUDGE_TOKEN"; do echo "::add-mask::$secret"; done
APP_URL="postgresql://clab_app:${APP_PASS}@127.0.0.1:55439/${DB_NAME}"
RUNNER_URL="postgresql://codelearn_runner:${RUNNER_PASS}@127.0.0.1:55439/${DB_NAME}"
APP_CONTAINER_URL="postgresql://clab_app:${APP_PASS}@codelearn-postgres:5432/${DB_NAME}"

docker volume create codelearn-ci-data >/dev/null
docker run -d --name codelearn-postgres --network "$NETWORK" \
  --publish 127.0.0.1:55439:5432 \
  --mount source=codelearn-ci-data,target=/var/lib/postgresql \
  -e POSTGRES_USER=postgres -e POSTGRES_DB="$DB_NAME" -e "POSTGRES_PASSWORD=$SUPER_PASS" \
  -e "CLAB_PG_APP_PASSWORD=$APP_PASS" -e "CLAB_PG_RUNNER_PASSWORD=$RUNNER_PASS" \
  --mount type=bind,src="$PWD/db/bootstrap-roles.sh",dst=/docker-entrypoint-initdb.d/001-bootstrap-roles.sh,readonly \
  --health-cmd="pg_isready -U postgres -d $DB_NAME" --health-interval=2s --health-timeout=3s --health-retries=30 \
  postgres:18.7-trixie >/dev/null
healthy=false
for _ in $(seq 1 90); do
  if [[ "$(docker inspect --format '{{.State.Health.Status}}' codelearn-postgres 2>/dev/null || true)" == healthy ]]; then healthy=true; break; fi
  sleep 1
done
if [[ "$healthy" != true ]]; then docker logs --tail 100 codelearn-postgres; exit 1; fi
DATABASE_URL="$APP_URL" CLAB_MODE=local-poc npm run migrate
{
  printf 'APP_DATABASE_URL=%s\n' "$APP_CONTAINER_URL"
  printf 'DATABASE_URL=%s\n' "$RUNNER_URL"
  printf 'CLAB_ADMIN_PASSWORD=%s\n' "$ADMIN_PASS"
  printf 'JUDGE0_TOKEN=%s\n' "$JUDGE_TOKEN"
} >> "$GITHUB_ENV"
echo "PostgreSQL $DB_NAME initialized; API and Isolate worker identities are separate and share the same cluster."
