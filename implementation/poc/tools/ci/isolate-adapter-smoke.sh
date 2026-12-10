#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ADAPTER_SOURCE="$ROOT/tools/ci/judge0-isolate-adapter.py"
TEST="$ROOT/tools/ci/isolate-adapter-test.py"
WORKDIR="${RUNNER_TEMP:-/tmp}/codelearn-isolate-v2"
SERVICE_ROOT="${ISOLATE_SERVICE_ROOT:-/var/lib/codelearn-isolate}"
DEVICE_DIR="$SERVICE_ROOT/minimal-dev"
ADAPTER="$SERVICE_ROOT/judge0-isolate-adapter.py"
SERVICE_META_DIR="$SERVICE_ROOT/meta"
SERVICE_STATE_DIR="$SERVICE_ROOT/state"
EVIDENCE_DIR="$WORKDIR/evidence"
CONFIG="${ISOLATE_CONFIG:-/usr/local/etc/isolate}"
BOX_ROOT="$(awk -F= '/^[[:space:]]*box_root[[:space:]]*=/ {sub(/^[^=]*=/, ""); gsub(/^[[:space:]]+|[[:space:]]+$/, ""); print; exit}' "$CONFIG")"
LOCK_ROOT="$(awk -F= '/^[[:space:]]*lock_root[[:space:]]*=/ {sub(/^[^=]*=/, ""); gsub(/^[[:space:]]+|[[:space:]]+$/, ""); print; exit}' "$CONFIG")"
CGROUP_SPEC="$(awk -F= '/^[[:space:]]*cg_root[[:space:]]*=/ {sub(/^[^=]*=/, ""); gsub(/^[[:space:]]+|[[:space:]]+$/, ""); print; exit}' "$CONFIG")"
CGROUP_ROOT_FILE="${CGROUP_SPEC#auto:}"
CGROUP_ROOT="$(cat "$CGROUP_ROOT_FILE")"
TOKEN="$(openssl rand -hex 24)"
echo "::add-mask::$TOKEN"
UNIT=codelearn-isolate-adapter-smoke.service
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
  if [[ -d "$SERVICE_META_DIR" ]]; then
    sudo install -d -o "$(id -un)" -g "$(id -gn)" -m 0700 "$EVIDENCE_DIR/meta"
    sudo cp -a "$SERVICE_META_DIR/." "$EVIDENCE_DIR/meta/"
    sudo chown -R "$(id -un):$(id -gn)" "$EVIDENCE_DIR/meta"
    sudo rm -rf "$SERVICE_META_DIR" "$SERVICE_STATE_DIR"
  fi
  sudo systemctl reset-failed "$UNIT" >/dev/null 2>&1 || true
  exit "$rc"
}
trap cleanup EXIT

[[ -d "$DEVICE_DIR" ]] || { echo "minimal device directory missing" >&2; exit 1; }
python3 "$ROOT/tools/ci/test-isolate-adapter-unit.py"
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
sudo install -d -o codelearn-isolate -g isolate -m 0700 "$SERVICE_META_DIR" "$SERVICE_STATE_DIR"
launch_adapter() {
  sudo systemd-run --unit="$UNIT" --collect --property=Type=simple \
    --property=User=codelearn-isolate --property=Group=isolate --property=SupplementaryGroups= \
    --property="WorkingDirectory=$SERVICE_ROOT" --property=NoNewPrivileges=no --property=UMask=0077 \
    --property=CPUQuota=200% --property=MemoryMax=512M --property=TasksMax=128 --property=TimeoutStopSec=10s \
    /usr/bin/env -i PATH=/usr/bin:/bin HOME=/nonexistent LANG=C.UTF-8 \
    ISOLATE_BIN=/usr/local/bin/isolate "ISOLATE_BOX_ROOT=$BOX_ROOT" \
    "ISOLATE_DEVICE_DIR=$DEVICE_DIR" ISOLATE_QUOTA=32768,256 \
    "ISOLATE_META_DIR=$SERVICE_META_DIR" "ISOLATE_JOB_DB=$SERVICE_STATE_DIR/jobs.sqlite3" ISOLATE_KEEP_META=1 \
    "JUDGE0_TOKEN=$TOKEN" ISOLATE_ADAPTER_HOST=127.0.0.1 \
    /usr/bin/python3 -B "$ADAPTER"
}
launch_adapter
for _ in $(seq 1 60); do
  if curl -fsS http://127.0.0.1:2358/health >/dev/null 2>&1; then break; fi
  sleep 0.1
done
curl -fsS http://127.0.0.1:2358/health >/dev/null
JUDGE0_TOKEN="$TOKEN" ISOLATE_ADAPTER_EVIDENCE="$EVIDENCE_DIR/adapter-results.json" python3 "$TEST" 2>&1 | tee "$EVIDENCE_DIR/adapter-test.log"
DURABILITY_TOKEN="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["durabilityToken"])' "$EVIDENCE_DIR/adapter-results.json")"
sudo systemctl stop "$UNIT"
# Simulate a crash after box-directory removal but before cgroup cleanup.
# The non-empty Isolate lock record must let startup discover the orphan cgroup.
ORPHAN_ID=124
sudo -u codelearn-isolate -g isolate /usr/local/bin/isolate --init --cg --box-id="$ORPHAN_ID" --quota=32768,256 >/dev/null
sudo rm -rf "$BOX_ROOT/$ORPHAN_ID"
[[ -s "$LOCK_ROOT/$ORPHAN_ID" && -d "$CGROUP_ROOT/box-$ORPHAN_ID" ]]
launch_adapter
for _ in $(seq 1 60); do
  if curl -fsS http://127.0.0.1:2358/health >/dev/null 2>&1; then break; fi
  sleep 0.1
done
ISOLATE_ADAPTER_EVIDENCE="$EVIDENCE_DIR/adapter-restart-results.json" ISOLATE_ADAPTER_EXPECT_RESTORED_TOKEN="$DURABILITY_TOKEN" JUDGE0_TOKEN="$TOKEN" python3 "$TEST" --verify-restored 2>&1 | tee "$EVIDENCE_DIR/adapter-restart-test.log"
[[ ! -e "$CGROUP_ROOT/box-$ORPHAN_ID" && ! -s "$LOCK_ROOT/$ORPHAN_ID" ]]
printf 'orphan_cgroup_id=%s\nlock_record_truncated=true\ncgroup_removed=true\n' "$ORPHAN_ID" > "$EVIDENCE_DIR/orphan-cgroup-recovery.txt"
leftover="$(sudo find "$BOX_ROOT" -mindepth 1 -maxdepth 1 -print -quit)"
[[ -z "$leftover" ]] || { echo "Isolate adapter leaked box data: $leftover" >&2; exit 1; }
printf 'isolate-judge0-adapter-contract\tPASS\n' | tee -a "$EVIDENCE_DIR/checks.tsv"
