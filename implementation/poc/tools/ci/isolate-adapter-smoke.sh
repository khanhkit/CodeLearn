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
EVIDENCE_DIR="$WORKDIR/evidence"
BOX_ROOT="$(awk -F= '/^[[:space:]]*box_root[[:space:]]*=/ {sub(/^[^=]*=/, ""); gsub(/^[[:space:]]+|[[:space:]]+$/, ""); print; exit}' /usr/local/etc/isolate)"
TOKEN="codelearn-ci-isolate-contract-token"
PID_FILE="$SERVICE_META_DIR/adapter.pid"
LOG_FILE="$EVIDENCE_DIR/adapter.log"
mkdir -p "$EVIDENCE_DIR"

cleanup() {
  local rc=$?
  trap - EXIT
  if [[ -s "$PID_FILE" ]]; then
    sudo kill -TERM "$(sudo cat "$PID_FILE")" >/dev/null 2>&1 || true
  fi
  if [[ -n "${LAUNCHER_PID:-}" ]]; then
    set +e; wait "$LAUNCHER_PID"; set -e
  fi
  shopt -s nullglob
  for box in "$BOX_ROOT"/*; do
    id="${box##*/}"
    [[ "$id" =~ ^[0-9]+$ ]] && sudo /usr/local/bin/isolate --cleanup --cg --box-id="$id" >/dev/null 2>&1 || true
  done
  if mountpoint -q "$BOX_ROOT"; then sudo umount "$BOX_ROOT" || rc=1; fi
  if [[ -d "$SERVICE_META_DIR" ]]; then
    sudo install -d -o "$(id -un)" -g "$(id -gn)" -m 0700 "$EVIDENCE_DIR/meta"
    sudo cp -a "$SERVICE_META_DIR/." "$EVIDENCE_DIR/meta/"
    sudo chown -R "$(id -un):$(id -gn)" "$EVIDENCE_DIR/meta"
    sudo rm -rf "$SERVICE_META_DIR"
  fi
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
sudo install -d -o codelearn-isolate -g isolate -m 0700 "$SERVICE_META_DIR"
sudo rm -f "$PID_FILE"
adapter_uid="$(id -u codelearn-isolate)"
isolate_gid="$(getent group isolate | cut -d: -f3)"
sudo setpriv --reuid="$adapter_uid" --regid="$isolate_gid" --clear-groups \
  sh -c 'cd "$1"; umask 077; printf "%s\n" "$$" > "$2"; shift 2; exec "$@"' sh "$SERVICE_ROOT" "$PID_FILE" \
  env -i PATH=/usr/bin:/bin HOME=/nonexistent LANG=C.UTF-8 \
  ISOLATE_BIN=/usr/local/bin/isolate "ISOLATE_BOX_ROOT=$BOX_ROOT" \
  "ISOLATE_DEVICE_DIR=$DEVICE_DIR" ISOLATE_QUOTA=32768,256 \
  "ISOLATE_META_DIR=$SERVICE_META_DIR" ISOLATE_KEEP_META=1 \
  "JUDGE0_TOKEN=$TOKEN" ISOLATE_ADAPTER_HOST=127.0.0.1 \
  python3 -B "$ADAPTER" >"$LOG_FILE" 2>&1 &
LAUNCHER_PID=$!
for _ in $(seq 1 60); do
  if curl -fsS http://127.0.0.1:2358/health >/dev/null 2>&1; then break; fi
  sleep 0.1
done
curl -fsS http://127.0.0.1:2358/health >/dev/null
JUDGE0_TOKEN="$TOKEN" ISOLATE_ADAPTER_EVIDENCE="$EVIDENCE_DIR/adapter-results.json" python3 "$TEST" 2>&1 | tee "$EVIDENCE_DIR/adapter-test.log"
leftover="$(sudo find "$BOX_ROOT" -mindepth 1 -maxdepth 1 -print -quit)"
[[ -z "$leftover" ]] || { echo "Isolate adapter leaked box data: $leftover" >&2; exit 1; }
printf 'isolate-judge0-adapter-contract\tPASS\n' | tee -a "$EVIDENCE_DIR/checks.tsv"
