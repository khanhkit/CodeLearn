#!/usr/bin/env bash
set -euo pipefail
SCRIPT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/isolate-host-runner.sh"
# The validation helper only needs sudo to assert readability as the service user.
sudo() { [[ "$1" == -u && "$2" == codelearn-isolate ]] || return 99; shift 2; "$@"; }
source "$SCRIPT"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
CA="$TMP/ca.crt"
printf 'test-ca\n' > "$CA"

expect_ok() { validate_database_transport >/dev/null 2>&1 || { echo "expected transport validation to pass: $*" >&2; exit 1; }; }
expect_fail() { if validate_database_transport >/dev/null 2>&1; then echo "expected transport validation to fail: $*" >&2; exit 1; fi; }

DATABASE_URL='postgresql://codelearn_runner:abc@127.0.0.1:55439/codelearn' PGSSLMODE='' PGSSLROOTCERT='' expect_ok 'loopback may use local socket/network policy'
DATABASE_URL='postgresql://codelearn_runner:abc@localhost:55439/codelearn' PGSSLMODE='' PGSSLROOTCERT='' expect_ok 'localhost may use local socket/network policy'
DATABASE_URL='postgresql://codelearn_runner:abc@codelearn-db.internal:55439/codelearn' PGSSLMODE='' PGSSLROOTCERT='' expect_fail 'remote plaintext rejected'
DATABASE_URL='postgresql://codelearn_runner:abc@codelearn-db.internal:55439/codelearn' PGSSLMODE=prefer PGSSLROOTCERT="$CA" expect_fail 'remote opportunistic TLS rejected'
DATABASE_URL='postgresql://codelearn_runner:abc@codelearn-db.internal:55439/codelearn' PGSSLMODE=verify-full PGSSLROOTCERT='' expect_fail 'remote without CA rejected'
DATABASE_URL='postgresql://codelearn_runner:abc@codelearn-db.internal:55439/codelearn' PGSSLMODE=verify-full PGSSLROOTCERT="$TMP/missing.crt" expect_fail 'remote missing CA file rejected'
DATABASE_URL='postgresql://codelearn_runner:abc@codelearn-db.internal:55439/codelearn' PGSSLMODE=verify-full PGSSLROOTCERT="$CA" PGGSSENCMODE='' expect_fail 'remote TLS requires GSS encryption to be disabled so certificate verification is guaranteed'
DATABASE_URL='postgresql://codelearn_runner:abc@codelearn-db.internal:55439/codelearn' PGSSLMODE=verify-full PGSSLROOTCERT="$CA" PGGSSENCMODE=prefer expect_fail 'remote opportunistic GSS encryption rejected'
DATABASE_URL='postgresql://codelearn_runner:abc@codelearn-db.internal:55439/codelearn' PGSSLMODE=verify-full PGSSLROOTCERT="$CA" PGGSSENCMODE=disable expect_ok 'remote verified TLS with readable CA and GSS disabled accepted'
DATABASE_URL='mysql://codelearn-db.internal/codelearn' PGSSLMODE=verify-full PGSSLROOTCERT="$CA" PGGSSENCMODE=disable expect_fail 'non-PostgreSQL URL rejected'

echo 'PASS: runner transport policy — 10 cases'
