#!/bin/bash
set -Eeuo pipefail
: "${CLAB_PG_APP_PASSWORD:?CLAB_PG_APP_PASSWORD is required}"
: "${CLAB_PG_RUNNER_PASSWORD:?CLAB_PG_RUNNER_PASSWORD is required}"
psql --set ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  --set app_password="$CLAB_PG_APP_PASSWORD" \
  --set runner_password="$CLAB_PG_RUNNER_PASSWORD" \
  --set database_name="$POSTGRES_DB" <<'SQL'
CREATE ROLE clab_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE INHERIT PASSWORD :'app_password';
CREATE ROLE codelearn_runner LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE INHERIT PASSWORD :'runner_password';
GRANT CONNECT ON DATABASE :"database_name" TO clab_app, codelearn_runner;
REVOKE TEMPORARY ON DATABASE :"database_name" FROM PUBLIC;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA clab_recreated AUTHORIZATION clab_app;
SQL
