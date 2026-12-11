#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"
[[ -f .env ]] || { echo 'CI Compose .env is required' >&2; exit 1; }
set -a
# CI-generated .env contains only simple shell-safe values (hex secrets and bare origins).
. ./.env
set +a
: "${CLAB_PG_DATABASE:?}"
: "${CLAB_PG_HOST_PORT:?}"
: "${CLAB_PG_APP_PASSWORD:?}"
: "${CLAB_PG_RUNNER_PASSWORD:?}"
TLS_DIR="$(mktemp -d)"
trap 'rm -rf "$TLS_DIR"' EXIT
chmod 0755 "$TLS_DIR"

openssl req -x509 -newkey rsa:2048 -nodes -days 2 \
  -keyout "$TLS_DIR/server.key" -out "$TLS_DIR/server.crt" \
  -subj '/CN=localhost' -addext 'subjectAltName=DNS:localhost' >/dev/null 2>&1
openssl req -x509 -newkey rsa:2048 -nodes -days 2 \
  -keyout "$TLS_DIR/untrusted.key" -out "$TLS_DIR/untrusted.crt" \
  -subj '/CN=untrusted' -addext 'subjectAltName=DNS:localhost' >/dev/null 2>&1
PG_UID="$(docker run --rm --entrypoint sh postgres:18.7-trixie -c 'id -u postgres')"
PG_GID="$(docker run --rm --entrypoint sh postgres:18.7-trixie -c 'id -g postgres')"
chown "$PG_UID:$PG_GID" "$TLS_DIR/server.key"
chmod 0600 "$TLS_DIR/server.key"
chmod 0644 "$TLS_DIR/server.crt" "$TLS_DIR/untrusted.crt"

# Replace the loopback-only development stack with the TLS-enabled Compose override.
CLAB_PG_BIND_ADDRESS=127.0.0.1 CLAB_PG_TLS_DIR="$TLS_DIR" \
  docker compose -f compose.yaml -f compose.split-host.yaml down
CLAB_PG_BIND_ADDRESS=127.0.0.1 CLAB_PG_TLS_DIR="$TLS_DIR" \
  docker compose -f compose.yaml -f compose.split-host.yaml up -d --no-build

ready=false
for _ in $(seq 1 120); do
  if curl --silent --show-error --fail http://127.0.0.1:8788/api/health >/dev/null 2>&1 && \
     [[ "$(docker inspect --format '{{.State.Health.Status}}' code-practice-poc-postgres)" == healthy ]]; then
    ready=true
    break
  fi
  sleep 1
done
test "$ready" = true
host_ip="$(docker inspect --format '{{(index (index .HostConfig.PortBindings "5432/tcp") 0).HostIp}}' code-practice-poc-postgres)"
test "$host_ip" = 127.0.0.1

psql_tls() {
  local user="$1" password="$2" host="$3" ca="$4" query="$5"
  docker run --rm --network host -e PGPASSWORD="$password" -v "$TLS_DIR:/run/tls:ro" \
    postgres:18.7-trixie psql -X -A -t \
    "host=$host port=$CLAB_PG_HOST_PORT dbname=$CLAB_PG_DATABASE user=$user sslmode=verify-full sslrootcert=/run/tls/$ca" \
    -c "$query"
}

ssl_enabled="$(psql_tls clab_app "$CLAB_PG_APP_PASSWORD" localhost server.crt "SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()")"
test "$ssl_enabled" = t
role_grants="$(psql_tls codelearn_runner "$CLAB_PG_RUNNER_PASSWORD" localhost server.crt "SELECT has_table_privilege(current_user,'clab_recreated.runner_submissions','SELECT'),has_table_privilege(current_user,'clab_recreated.users','SELECT')")"
test "$role_grants" = 't|f'
if psql_tls clab_app "$CLAB_PG_APP_PASSWORD" 127.0.0.1 server.crt 'SELECT 1' >/dev/null 2>&1; then
  echo 'PostgreSQL TLS accepted a hostname that does not match the certificate SAN' >&2
  exit 1
fi
if psql_tls clab_app "$CLAB_PG_APP_PASSWORD" localhost untrusted.crt 'SELECT 1' >/dev/null 2>&1; then
  echo 'PostgreSQL TLS accepted an untrusted CA' >&2
  exit 1
fi

echo 'PASS: split-host PostgreSQL TLS — server cert, verify-full hostname, CA rejection, loopback binding and runner-role isolation.'
