#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ADAPTER_SOURCE="$ROOT/tools/ci/judge0-isolate-adapter.py"
TEST="$ROOT/tools/ci/isolate-adapter-test.py"
UNIT_TEST="$ROOT/tools/ci/test-isolate-adapter-unit.py"
WORKDIR="${RUNNER_TEMP:-/tmp}/codelearn-isolate-v2"
SERVICE_ROOT="${ISOLATE_SERVICE_ROOT:-/var/lib/codelearn-isolate}"
DEVICE_DIR="$SERVICE_ROOT/minimal-dev"
ADAPTER="$SERVICE_ROOT/judge0-isolate-adapter.py"
SERVICE_META_DIR="$SERVICE_ROOT/meta"
WORKER_ENV_FILE="$SERVICE_ROOT/worker.env"
VENV_DIR="$SERVICE_ROOT/venv"
EVIDENCE_DIR="$WORKDIR/evidence"
CONFIG="${ISOLATE_CONFIG:-/usr/local/etc/isolate}"
BOX_ROOT="$(awk -F= '/^[[:space:]]*box_root[[:space:]]*=/ {sub(/^[^=]*=/, ""); gsub(/^[[:space:]]+|[[:space:]]+$/, ""); print; exit}' "$CONFIG")"
LOCK_ROOT="$(awk -F= '/^[[:space:]]*lock_root[[:space:]]*=/ {sub(/^[^=]*=/, ""); gsub(/^[[:space:]]+|[[:space:]]+$/, ""); print; exit}' "$CONFIG")"
CGROUP_SPEC="$(awk -F= '/^[[:space:]]*cg_root[[:space:]]*=/ {sub(/^[^=]*=/, ""); gsub(/^[[:space:]]+|[[:space:]]+$/, ""); print; exit}' "$CONFIG")"
CGROUP_ROOT_FILE="${CGROUP_SPEC#auto:}"
CGROUP_ROOT="$(cat "$CGROUP_ROOT_FILE")"
PG_CONTAINER=codelearn-isolate-postgres
PG_ROOT_PASSWORD="$(openssl rand -hex 32)"
PG_RUNNER_PASSWORD="$(openssl rand -hex 32)"
TOKEN="$(openssl rand -hex 24)"
for secret in "$PG_ROOT_PASSWORD" "$PG_RUNNER_PASSWORD" "$TOKEN"; do echo "::add-mask::$secret"; done
DATABASE_URL="postgresql://codelearn_runner:${PG_RUNNER_PASSWORD}@127.0.0.1:55440/postgres"
export DATABASE_URL
UNIT=codelearn-isolate-adapter-smoke.service
ENV_FILE="$SERVICE_ROOT/smoke-worker.env"
LOG_FILE="$EVIDENCE_DIR/adapter.log"
mkdir -p "$EVIDENCE_DIR"

cleanup() {
  local rc=$?
  trap - EXIT
  sudo systemctl stop "$UNIT" >/dev/null 2>&1 || true
  sudo journalctl -u "$UNIT" --no-pager > "$LOG_FILE" 2>&1 || true
  shopt -s nullglob
  for box in "$BOX_ROOT"/*; do
    [[ -d "$box" && ! -L "$box" ]] || continue
    id="${box##*/}"
    [[ "$id" =~ ^[0-9]+$ ]] && sudo /usr/local/bin/isolate --cleanup --cg --box-id="$id" >/dev/null 2>&1 || true
  done
  for lock in "$LOCK_ROOT"/*; do
    [[ -f "$lock" && ! -L "$lock" && -s "$lock" ]] || continue
    id="${lock##*/}"
    [[ "$id" =~ ^[0-9]+$ ]] && sudo /usr/local/bin/isolate --cleanup --cg --box-id="$id" >/dev/null 2>&1 || true
  done
  if mountpoint -q "$BOX_ROOT"; then sudo umount "$BOX_ROOT" || rc=1; fi
  sudo rm -rf "$SERVICE_META_DIR" "$VENV_DIR"
  sudo rm -f "$ENV_FILE" "$WORKER_ENV_FILE"
  docker rm -f "$PG_CONTAINER" >/dev/null 2>&1 || true
  sudo systemctl reset-failed "$UNIT" >/dev/null 2>&1 || true
  exit "$rc"
}
trap cleanup EXIT

[[ -d "$DEVICE_DIR" ]] || { echo "minimal device directory missing" >&2; exit 1; }
sudo apt-get update
sudo apt-get install -y python3-venv
sudo install -d -o root -g root -m 0755 "$SERVICE_ROOT"
sudo python3 -m venv "$VENV_DIR"
sudo "$VENV_DIR/bin/pip" install --disable-pip-version-check --no-input -r "$ROOT/tools/ci/requirements-runner.txt"

docker run -d --name "$PG_CONTAINER" -p 127.0.0.1:55440:5432 \
  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD="$PG_ROOT_PASSWORD" postgres:18.7-trixie >/dev/null
ready=false
for _ in $(seq 1 90); do
  if docker exec "$PG_CONTAINER" pg_isready -U postgres >/dev/null 2>&1; then ready=true; break; fi
  sleep 1
done
[[ "$ready" == true ]] || { docker logs --tail 100 "$PG_CONTAINER"; exit 1; }
docker exec "$PG_CONTAINER" psql -v ON_ERROR_STOP=1 -U postgres -d postgres \
  -c "CREATE ROLE codelearn_runner LOGIN PASSWORD '$PG_RUNNER_PASSWORD'" \
  -c 'CREATE SCHEMA clab_recreated AUTHORIZATION postgres' >/dev/null
docker exec -i "$PG_CONTAINER" psql -v ON_ERROR_STOP=1 -U postgres -d postgres < "$ROOT/db/009.sql" >/dev/null
docker exec "$PG_CONTAINER" psql -v ON_ERROR_STOP=1 -U postgres -d postgres \
  -c 'GRANT CONNECT ON DATABASE postgres TO codelearn_runner' >/dev/null
DATABASE_URL="$DATABASE_URL" "$VENV_DIR/bin/python" "$UNIT_TEST" 2>&1 | tee "$EVIDENCE_DIR/unit-tests.log"

sudo install -d -o root -g root -m 0755 "$BOX_ROOT"
leftover="$(sudo find "$BOX_ROOT" -mindepth 1 -maxdepth 1 -print -quit)"
[[ -z "$leftover" ]] || { echo "box_root is not empty: $leftover" >&2; exit 1; }
sudo mount -t tmpfs -o size=128m,mode=0755,usrquota tmpfs "$BOX_ROOT"
mount_options="$(findmnt -no OPTIONS "$BOX_ROOT")"
[[ ",$mount_options," == *,usrquota,* ]]
printf 'box_root=%s\nmount_options=%s\n' "$BOX_ROOT" "$mount_options" > "$EVIDENCE_DIR/adapter-filesystem.txt"
if ! id codelearn-isolate >/dev/null 2>&1; then
  sudo useradd --system --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin --gid isolate codelearn-isolate
fi
[[ "$(id -gn codelearn-isolate)" == isolate ]]
sudo install -d -o root -g root -m 0755 "$SERVICE_ROOT"
sudo install -o root -g root -m 0755 "$ADAPTER_SOURCE" "$ADAPTER"
sudo install -d -o codelearn-isolate -g isolate -m 0700 "$SERVICE_META_DIR"
launch_adapter() {
  sudo install -o root -g root -m 0600 /dev/null "$ENV_FILE"
  printf '%s\n' "DATABASE_URL=$DATABASE_URL" "JUDGE0_TOKEN=$TOKEN" \
    "ISOLATE_BIN=/usr/local/bin/isolate" "ISOLATE_BOX_ROOT=$BOX_ROOT" \
    "ISOLATE_DEVICE_DIR=$DEVICE_DIR" ISOLATE_QUOTA=32768,256 \
    "ISOLATE_META_DIR=$SERVICE_META_DIR" ISOLATE_KEEP_META=1 ISOLATE_ADAPTER_HOST=127.0.0.1 \
    | sudo tee "$ENV_FILE" >/dev/null
  sudo systemd-run --unit="$UNIT" --collect --property=Type=simple \
    --property=User=codelearn-isolate --property=Group=isolate --property=SupplementaryGroups= \
    --property="WorkingDirectory=$SERVICE_ROOT" --property=NoNewPrivileges=no --property=UMask=0077 \
    --property=CPUQuota=200% --property=MemoryMax=512M --property=TasksMax=128 --property=TimeoutStopSec=10s \
    --property="EnvironmentFile=$ENV_FILE" \
    "$VENV_DIR/bin/python" -B "$ADAPTER"
}
launch_adapter
for _ in $(seq 1 60); do
  if curl -fsS http://127.0.0.1:2358/health >/dev/null 2>&1; then break; fi
  sleep 0.1
done
curl -fsS http://127.0.0.1:2358/health >/dev/null
JUDGE0_TOKEN="$TOKEN" ISOLATE_ADAPTER_EVIDENCE="$EVIDENCE_DIR/adapter-results.json" "$VENV_DIR/bin/python" "$TEST" 2>&1 | tee "$EVIDENCE_DIR/adapter-test.log"
DURABILITY_TOKEN="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["durabilityToken"])' "$EVIDENCE_DIR/adapter-results.json")"
sudo systemctl stop "$UNIT"
# Simulate a crash after box-directory removal but before cgroup cleanup.
ORPHAN_ID=124
sudo -u codelearn-isolate -g isolate /usr/local/bin/isolate --init --cg --box-id="$ORPHAN_ID" --quota=32768,256 >/dev/null
sudo rm -rf "$BOX_ROOT/$ORPHAN_ID"
[[ -s "$LOCK_ROOT/$ORPHAN_ID" && -d "$CGROUP_ROOT/box-$ORPHAN_ID" ]]
launch_adapter
for _ in $(seq 1 60); do
  if curl -fsS http://127.0.0.1:2358/health >/dev/null 2>&1; then break; fi
  sleep 0.1
done
ISOLATE_ADAPTER_EVIDENCE="$EVIDENCE_DIR/adapter-restart-results.json" ISOLATE_ADAPTER_EXPECT_RESTORED_TOKEN="$DURABILITY_TOKEN" JUDGE0_TOKEN="$TOKEN" "$VENV_DIR/bin/python" "$TEST" --verify-restored 2>&1 | tee "$EVIDENCE_DIR/adapter-restart-test.log"
[[ ! -e "$CGROUP_ROOT/box-$ORPHAN_ID" && ! -s "$LOCK_ROOT/$ORPHAN_ID" ]]
printf 'orphan_cgroup_id=%s\nlock_record_truncated=true\ncgroup_removed=true\n' "$ORPHAN_ID" > "$EVIDENCE_DIR/orphan-cgroup-recovery.txt"
leftover="$(sudo find "$BOX_ROOT" -mindepth 1 -maxdepth 1 -print -quit)"
[[ -z "$leftover" ]] || { echo "Isolate adapter leaked box data: $leftover" >&2; exit 1; }
printf 'isolate-judge0-adapter-contract\tPASS\n' | tee -a "$EVIDENCE_DIR/checks.tsv"
