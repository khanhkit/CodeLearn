#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"
[[ -f .env ]] || { echo 'FAIL: CI Compose .env is required' >&2; exit 1; }
set -a
# CI-generated .env contains only fixed keys and shell-safe hex secrets.
. ./.env
set +a
: "${CLAB_PG_DATABASE:?CLAB_PG_DATABASE is required}"
: "${CLAB_PG_HOST_PORT:?CLAB_PG_HOST_PORT is required}"
: "${CLAB_PG_APP_PASSWORD:?CLAB_PG_APP_PASSWORD is required}"
: "${CLAB_PG_RUNNER_PASSWORD:?CLAB_PG_RUNNER_PASSWORD is required}"

TLS_DIR="$(mktemp -d)"
cleanup() {
  local rc=$?
  trap - EXIT
  if [[ $rc -ne 0 ]]; then
    echo 'TLS smoke failed; PostgreSQL logs:' >&2
    docker logs --tail=100 code-practice-poc-postgres >&2 || true
  fi
  rm -rf "$TLS_DIR"
  exit "$rc"
}
trap cleanup EXIT
chmod 0755 "$TLS_DIR"

echo '[split-host-tls] generate ephemeral certificates'
openssl req -x509 -newkey rsa:2048 -nodes -days 2 \
  -keyout "$TLS_DIR/server.key" -out "$TLS_DIR/server.crt" \
  -subj '/CN=localhost' -addext 'subjectAltName=DNS:localhost' >/dev/null 2>&1
openssl req -x509 -newkey rsa:2048 -nodes -days 2 \
  -keyout "$TLS_DIR/untrusted.key" -out "$TLS_DIR/untrusted.crt" \
  -subj '/CN=untrusted' -addext 'subjectAltName=DNS:localhost' >/dev/null 2>&1

# A root-owned, postgres-group-readable key satisfies PostgreSQL's private-key checks.
PG_GID="$(docker exec code-practice-poc-postgres id -g postgres)"
sudo chown "0:${PG_GID}" "$TLS_DIR/server.key"
sudo chmod 0640 "$TLS_DIR/server.key"
chmod 0644 "$TLS_DIR/server.crt" "$TLS_DIR/untrusted.crt"

echo '[split-host-tls] restart PostgreSQL with TLS override (loopback bind)'
CLAB_PG_BIND_ADDRESS=127.0.0.1 CLAB_PG_TLS_DIR="$TLS_DIR" \
  docker compose -f compose.yaml -f compose.split-host.yaml down
CLAB_PG_BIND_ADDRESS=127.0.0.1 CLAB_PG_TLS_DIR="$TLS_DIR" \
  docker compose -f compose.yaml -f compose.split-host.yaml up -d --no-build

ready=false
for _ in $(seq 1 120); do
  if [[ "$(docker inspect --format '{{.State.Health.Status}}' code-practice-poc-postgres 2>/dev/null || true)" == healthy ]]; then
    ready=true
    break
  fi
  sleep 1
done
[[ "$ready" == true ]] || { echo 'FAIL: TLS PostgreSQL did not become healthy' >&2; exit 1; }
host_ip="$(docker inspect --format '{{(index (index .HostConfig.PortBindings "5432/tcp") 0).HostIp}}' code-practice-poc-postgres)"
[[ "$host_ip" == 127.0.0.1 ]] || { echo "FAIL: PostgreSQL host port is not loopback-bound: $host_ip" >&2; exit 1; }

psql_tls() {
  local user="$1" password="$2" host="$3" ca="$4" query="$5"
  docker exec -e "PGPASSWORD=$password" code-practice-poc-postgres \
    psql -X -A -t \
    "host=$host port=5432 dbname=$CLAB_PG_DATABASE user=$user sslmode=verify-full gssencmode=disable sslrootcert=/run/postgres-tls/$ca" \
    -c "$query"
}

echo '[split-host-tls] prove TLS and least-privilege role'
ssl_enabled="$(psql_tls clab_app "$CLAB_PG_APP_PASSWORD" localhost server.crt \
  "SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()")"
[[ "$ssl_enabled" == t ]] || { echo "FAIL: PostgreSQL session did not negotiate TLS: $ssl_enabled" >&2; exit 1; }
role_grants="$(psql_tls codelearn_runner "$CLAB_PG_RUNNER_PASSWORD" localhost server.crt \
  "SELECT r.rolsuper,r.rolcreatedb,r.rolcreaterole,r.rolreplication,r.rolbypassrls, \
          has_schema_privilege(current_user,'clab_recreated','USAGE'), \
          has_schema_privilege(current_user,'clab_recreated','CREATE'), \
          has_table_privilege(current_user,'clab_recreated.runner_submissions','SELECT'), \
          has_table_privilege(current_user,'clab_recreated.runner_submissions','INSERT'), \
          has_table_privilege(current_user,'clab_recreated.runner_submissions','UPDATE'), \
          has_table_privilege(current_user,'clab_recreated.runner_submissions','DELETE'), \
          has_table_privilege(current_user,'clab_recreated.runner_submissions','TRUNCATE'), \
          has_table_privilege(current_user,'clab_recreated.runner_submissions','REFERENCES'), \
          has_table_privilege(current_user,'clab_recreated.runner_submissions','TRIGGER'), \
          has_table_privilege(current_user,'clab_recreated.users','SELECT'), \
          has_table_privilege(current_user,'clab_recreated.sessions','SELECT'), \
          has_table_privilege(current_user,'clab_recreated.attempts','SELECT'), \
          has_table_privilege(current_user,'clab_recreated.drafts','SELECT'), \
          has_table_privilege(current_user,'clab_recreated.exercises','SELECT'), \
          has_table_privilege(current_user,'clab_recreated.source_snapshots','SELECT'), \
          has_table_privilege(current_user,'clab_recreated.execution_jobs','SELECT'), \
          has_table_privilege(current_user,'clab_recreated.execution_outbox','SELECT'), \
          has_database_privilege(current_user,current_database(),'TEMP'), \
          has_schema_privilege(current_user,'public','CREATE'), \
          pg_has_role(current_user,'clab_app','MEMBER') \
   FROM pg_roles r WHERE r.rolname=current_user")"
expected_role_grants='f|f|f|f|f|t|f|t|t|t|t|f|f|f|f|f|f|f|f|f|f|f|f|f|f'
[[ "$role_grants" == "$expected_role_grants" ]] || { echo "FAIL: unexpected runner role privileges: $role_grants" >&2; exit 1; }

echo '[split-host-tls] prove hostname and CA validation fail closed'
if psql_tls clab_app "$CLAB_PG_APP_PASSWORD" 127.0.0.1 server.crt 'SELECT 1' >/dev/null 2>&1; then
  echo 'FAIL: PostgreSQL TLS accepted a hostname that does not match the certificate SAN' >&2
  exit 1
fi
if psql_tls clab_app "$CLAB_PG_APP_PASSWORD" localhost untrusted.crt 'SELECT 1' >/dev/null 2>&1; then
  echo 'FAIL: PostgreSQL TLS accepted an untrusted CA' >&2
  exit 1
fi

echo 'PASS: split-host PostgreSQL TLS — server cert, verify-full hostname, CA rejection, loopback binding and runner-role isolation.'
