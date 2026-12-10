#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ADAPTER="$ROOT/tools/ci/judge0-isolate-adapter.py"
WORKDIR="${RUNNER_TEMP:-/tmp}/codelearn-isolate-host"
DEVICE_DIR="$WORKDIR/minimal-dev"
EVIDENCE_DIR="${ISOLATE_EVIDENCE_DIR:-$WORKDIR/evidence}"
UNIT="${ISOLATE_ADAPTER_UNIT:-codelearn-isolate-adapter.service}"
CONFIG="${ISOLATE_CONFIG:-/usr/local/etc/isolate}"
ISOLATE="${ISOLATE_BIN:-/usr/local/bin/isolate}"

box_root() {
  awk -F= '/^[[:space:]]*box_root[[:space:]]*=/ {sub(/^[^=]*=/, ""); gsub(/^[[:space:]]+|[[:space:]]+$/, ""); print; exit}' "$CONFIG"
}

setup_host() {
  : "${ISOLATE_COMMIT:?ISOLATE_COMMIT is required}"
  test "$(stat -fc %T /sys/fs/cgroup)" = cgroup2fs
  sudo install -d -o "$(id -un)" -g "$(id -gn)" -m 0700 "$WORKDIR" "$EVIDENCE_DIR"
  sudo apt-get update
  sudo apt-get install -y build-essential pkg-config libcap-dev libseccomp-dev libsystemd-dev curl
  local src="$RUNNER_TEMP/isolate-v2.7-host"
  rm -rf "$src"
  git clone --quiet --depth 1 --branch v2.7 https://github.com/ioi/isolate.git "$src"
  test "$(git -C "$src" rev-parse HEAD)" = "$ISOLATE_COMMIT"
  make -C "$src" -j2 isolate isolate-cg-keeper default.cf systemd/isolate.service
  sudo make -C "$src" install
  sudo sed -i \
    -e 's/^subid_user = isolate/# subid_user = isolate/' \
    -e 's/^# first_uid = 60000/first_uid = 60000/' \
    -e 's/^# first_gid = 60000/first_gid = 60000/' \
    -e 's/^# num_boxes = 1000/num_boxes = 1000/' "$CONFIG"
  getent group isolate >/dev/null || sudo groupadd --system isolate
  if ! id codelearn-isolate >/dev/null 2>&1; then
    sudo useradd --system --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin --gid isolate codelearn-isolate
  fi
  [[ "$(id -gn codelearn-isolate)" == isolate ]]
  sudo chown root:isolate "$ISOLATE"
  sudo chmod 4754 "$ISOLATE"
  sudo mkdir -p /etc/systemd/system/isolate.slice.d
  printf '[Slice]\nMemorySwapMax=0\n' | sudo tee /etc/systemd/system/isolate.slice.d/10-memory-swap.conf >/dev/null
  sudo systemctl daemon-reload
  sudo systemctl enable --now isolate.service
  sudo systemctl restart isolate.service
  sudo "$ISOLATE" --check-config
  test "$(stat -c '%a' "$ISOLATE")" = 4754
  sudo rm -rf "$DEVICE_DIR"
  sudo install -d -o root -g root -m 0755 "$DEVICE_DIR"
  sudo mknod -m 0666 "$DEVICE_DIR/null" c 1 3
  sudo mknod -m 0666 "$DEVICE_DIR/zero" c 1 5
  sudo mknod -m 0666 "$DEVICE_DIR/random" c 1 8
  sudo mknod -m 0666 "$DEVICE_DIR/urandom" c 1 9
  sudo install -d -o root -g root -m 0755 "$DEVICE_DIR/shm"
  sudo chown root:root "$DEVICE_DIR" "$DEVICE_DIR"/*
  chmod 0755 "$WORKDIR" "$EVIDENCE_DIR"
  sudo install -d -o codelearn-isolate -g isolate -m 0700 "$EVIDENCE_DIR/meta"
  printf 'source_commit=%s\narch=%s\n' "$ISOLATE_COMMIT" "$(uname -m)" > "$EVIDENCE_DIR/host-runner-setup.txt"
}

start_adapter() {
  : "${ISOLATE_ADAPTER_HOST:?Set ISOLATE_ADAPTER_HOST to the private Docker bridge gateway}"
  : "${JUDGE0_TOKEN:?A non-empty CI-only adapter token is required}"
  local port="${ISOLATE_ADAPTER_PORT:-2358}" root
  root="$(box_root)"
  [[ "$root" == /* && "$root" != / ]] || { echo "Invalid Isolate box_root: $root" >&2; exit 1; }
  [[ ! -e "$root" || ! -L "$root" ]] || { echo 'box_root must not be a symlink' >&2; exit 1; }
  sudo install -d -o root -g root -m 0755 "$root"
  [[ ! "$(sudo find "$root" -mindepth 1 -maxdepth 1 -print -quit)" ]] || { echo 'box_root is not empty before mount' >&2; exit 1; }
  if mountpoint -q "$root"; then echo 'box_root is already mounted' >&2; exit 1; fi
  sudo mount -t tmpfs -o size=256m,mode=0755,usrquota tmpfs "$root"
  local options
  options="$(findmnt -no OPTIONS "$root")"
  [[ ",$options," == *,usrquota,* ]] || { echo "tmpfs usrquota missing: $options" >&2; exit 1; }
  sudo systemd-run --unit="$UNIT" --collect \
    --property=User=codelearn-isolate --property=Group=isolate --property=SupplementaryGroups= \
    --property="WorkingDirectory=$ROOT" --property=NoNewPrivileges=no --property=UMask=0077 \
    --property=CPUQuota=200% --property=MemoryMax=512M --property=TasksMax=128 \
    --setenv="ISOLATE_BIN=$ISOLATE" --setenv="ISOLATE_CONFIG=$CONFIG" \
    --setenv="ISOLATE_DEVICE_DIR=$DEVICE_DIR" --setenv="ISOLATE_BOX_ROOT=$root" \
    --setenv="ISOLATE_QUOTA=32768,256" --setenv="ISOLATE_META_DIR=$EVIDENCE_DIR/meta" \
    --setenv="ISOLATE_ADAPTER_HOST=$ISOLATE_ADAPTER_HOST" --setenv="ISOLATE_ADAPTER_PORT=$port" \
    --setenv="JUDGE0_TOKEN=$JUDGE0_TOKEN" \
    /usr/bin/python3 -B "$ADAPTER"
  local ready=false
  for _ in $(seq 1 60); do
    if curl -fsS "http://$ISOLATE_ADAPTER_HOST:$port/health" >/dev/null 2>&1; then ready=true; break; fi
    sleep 0.2
  done
  if [[ "$ready" != true ]]; then
    sudo journalctl -u "$UNIT" --no-pager -n 100 >&2 || true
    return 1
  fi
  [[ "$(sudo systemctl show "$UNIT" --property=User --value)" == codelearn-isolate ]]
  [[ "$(sudo systemctl show "$UNIT" --property=Group --value)" == isolate ]]
  printf 'unit=%s\nhost=%s\nport=%s\nmount_options=%s\nservice_user=codelearn-isolate\nservice_group=isolate\n' "$UNIT" "$ISOLATE_ADAPTER_HOST" "$port" "$options" > "$EVIDENCE_DIR/host-adapter.txt"
  echo "Host Isolate adapter ready at $ISOLATE_ADAPTER_HOST:$port (dedicated non-root service user codelearn-isolate)."
}

stop_adapter() {
  local root
  root="$(box_root 2>/dev/null || true)"
  sudo systemctl stop "$UNIT" >/dev/null 2>&1 || true
  if [[ -n "$root" && -d "$root" && ! -L "$root" ]] && mountpoint -q "$root"; then
    shopt -s nullglob
    for box in "$root"/*; do
      id="${box##*/}"
      [[ "$id" =~ ^[0-9]+$ ]] && sudo "$ISOLATE" --cleanup --cg --box-id="$id" >/dev/null 2>&1 || true
    done
    sudo umount "$root"
  fi
  if [[ -d "$EVIDENCE_DIR/meta" ]]; then
    sudo chown -R "$(id -un):$(id -gn)" "$EVIDENCE_DIR/meta"
    chmod 0700 "$EVIDENCE_DIR/meta"
  fi
}

case "${1:-}" in
  setup) setup_host ;;
  start) start_adapter ;;
  stop) stop_adapter ;;
  *) echo "Usage: $0 setup|start|stop" >&2; exit 2 ;;
esac
