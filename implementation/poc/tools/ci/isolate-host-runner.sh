#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
WORKDIR="${ISOLATE_SERVICE_ROOT:-/var/lib/codelearn-isolate}"
DEVICE_DIR="$WORKDIR/minimal-dev"
SERVICE_META_DIR="$WORKDIR/meta"
WORKER_ENV_FILE="$WORKDIR/worker.env"
VENV_DIR="$WORKDIR/venv"
ADAPTER="$WORKDIR/judge0-isolate-adapter.py"
EVIDENCE_DIR="${ISOLATE_EVIDENCE_DIR:-${RUNNER_TEMP:-/tmp}/codelearn-isolate-host/evidence}"
UNIT="${ISOLATE_ADAPTER_UNIT:-codelearn-isolate-adapter.service}"
CONFIG="${ISOLATE_CONFIG:-/usr/local/etc/isolate}"
ISOLATE="${ISOLATE_BIN:-/usr/local/bin/isolate}"

box_root() {
  awk -F= '/^[[:space:]]*box_root[[:space:]]*=/ {sub(/^[^=]*=/, ""); gsub(/^[[:space:]]+|[[:space:]]+$/, ""); print; exit}' "$CONFIG"
}
lock_root() {
  awk -F= '/^[[:space:]]*lock_root[[:space:]]*=/ {sub(/^[^=]*=/, ""); gsub(/^[[:space:]]+|[[:space:]]+$/, ""); print; exit}' "$CONFIG"
}

validate_uid_gid_range() {
  local first_uid first_gid num_boxes offset uid gid
  first_uid="$(awk -F= '/^[[:space:]]*first_uid[[:space:]]*=/ {gsub(/[[:space:]]/, "", $2); print $2; exit}' "$CONFIG")"
  first_gid="$(awk -F= '/^[[:space:]]*first_gid[[:space:]]*=/ {gsub(/[[:space:]]/, "", $2); print $2; exit}' "$CONFIG")"
  num_boxes="$(awk -F= '/^[[:space:]]*num_boxes[[:space:]]*=/ {gsub(/[[:space:]]/, "", $2); print $2; exit}' "$CONFIG")"
  [[ "$first_uid" =~ ^[0-9]+$ && "$first_gid" =~ ^[0-9]+$ && "$num_boxes" =~ ^[1-9][0-9]*$ ]] || {
    echo "Invalid Isolate UID/GID range in $CONFIG" >&2
    return 1
  }
  for ((offset=0; offset<num_boxes; offset++)); do
    uid=$((first_uid + offset))
    gid=$((first_gid + offset))
    if getent passwd "$uid" >/dev/null 2>&1; then
      echo "Isolate UID range collision: UID $uid is already assigned" >&2
      return 1
    fi
    if getent group "$gid" >/dev/null 2>&1; then
      echo "Isolate GID range collision: GID $gid is already assigned" >&2
      return 1
    fi
  done
}

validate_database_transport() {
  : "${DATABASE_URL:?DATABASE_URL must point at the shared PostgreSQL database}"
  [[ "$DATABASE_URL" =~ ^postgres(ql)?://[A-Za-z0-9._:/@%+-]+$ ]] || { echo "DATABASE_URL must be a PostgreSQL URI; use a hex password" >&2; return 1; }
  local db_host
  db_host="$(python3 - "$DATABASE_URL" <<'PYURL'
import sys
from urllib.parse import urlsplit
host = urlsplit(sys.argv[1]).hostname
if not host:
    raise SystemExit("DATABASE_URL has no hostname")
print(host)
PYURL
)"
  case "$db_host" in
    localhost|127.0.0.1|::1) ;;
    *)
      [[ "${PGSSLMODE:-}" == verify-full ]] || { echo "Remote PostgreSQL requires PGSSLMODE=verify-full" >&2; return 1; }
      [[ -n "${PGSSLROOTCERT:-}" && -r "$PGSSLROOTCERT" ]] || { echo "Remote PostgreSQL requires a readable PGSSLROOTCERT CA file" >&2; return 1; }
      sudo -u codelearn-isolate test -r "$PGSSLROOTCERT" || { echo "PGSSLROOTCERT must be readable by codelearn-isolate" >&2; return 1; }
      [[ "${PGGSSENCMODE:-}" == disable ]] || { echo "Remote PostgreSQL requires PGGSSENCMODE=disable so SSL certificate verification cannot be bypassed by GSS encryption" >&2; return 1; }
      ;;
  esac
}

setup_host() {
  : "${ISOLATE_COMMIT:?ISOLATE_COMMIT is required}"
  local slice_cpu_quota="${ISOLATE_SLICE_CPU_QUOTA:-200%}"
  local slice_memory_max="${ISOLATE_SLICE_MEMORY_MAX:-3G}"
  local slice_tasks_max="${ISOLATE_SLICE_TASKS_MAX:-512}"
  [[ "$slice_cpu_quota" =~ ^[1-9][0-9]*%$ ]] || { echo "Invalid ISOLATE_SLICE_CPU_QUOTA" >&2; return 1; }
  [[ "$slice_memory_max" =~ ^[1-9][0-9]*[KMG]?$ ]] || { echo "Invalid ISOLATE_SLICE_MEMORY_MAX" >&2; return 1; }
  [[ "$slice_tasks_max" =~ ^[1-9][0-9]*$ ]] || { echo "Invalid ISOLATE_SLICE_TASKS_MAX" >&2; return 1; }
  test "$(stat -fc %T /sys/fs/cgroup)" = cgroup2fs
  sudo test -x /usr/sbin/nft || { echo "nftables must be installed before configuring the Isolate host; refusing to alter package/firewall state" >&2; return 1; }
  sudo install -d -o root -g root -m 0755 "$WORKDIR"
  sudo rm -rf "$DEVICE_DIR" "$SERVICE_META_DIR" "$ADAPTER" "$WORKDIR/venv" "$WORKER_ENV_FILE"
  sudo install -d -o "$(id -un)" -g "$(id -gn)" -m 0755 "$EVIDENCE_DIR"
  # Microsoft’s optional feed is not needed for this Ubuntu-only toolchain and
  # has intermittently returned HTTP 403 on GitHub-hosted runners.
  while IFS= read -r -d '' source; do
    sudo mv "$source" "$source.codelearn-disabled"
    echo "Disabled optional Microsoft APT source for this ephemeral CI host: $source"
  done < <(grep -lZr 'packages.microsoft.com' /etc/apt/sources.list.d /etc/apt/sources.list 2>/dev/null || true)
  sudo apt-get update
  sudo apt-get install -y build-essential pkg-config libcap-dev libseccomp-dev libsystemd-dev curl python3-venv
  sudo python3 -m venv "$VENV_DIR"
  sudo "$VENV_DIR/bin/pip" install --disable-pip-version-check --no-input -r "$ROOT/tools/ci/requirements-runner.txt"
  sudo install -o root -g root -m 0755 "$ROOT/tools/ci/judge0-isolate-adapter.py" "$ADAPTER"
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
  validate_uid_gid_range
  getent group isolate >/dev/null || sudo groupadd --system isolate
  if ! id codelearn-isolate >/dev/null 2>&1; then
    sudo useradd --system --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin --gid isolate codelearn-isolate
  fi
  [[ "$(id -gn codelearn-isolate)" == isolate ]]
  sudo chown root:isolate "$ISOLATE"
  sudo chmod 4754 "$ISOLATE"
  sudo mkdir -p /etc/systemd/system/isolate.slice.d
  cat <<EOF | sudo tee /etc/systemd/system/isolate.slice.d/10-resource-limits.conf >/dev/null
[Slice]
CPUAccounting=yes
CPUQuota=$slice_cpu_quota
MemoryAccounting=yes
MemoryMax=$slice_memory_max
MemorySwapMax=0
TasksAccounting=yes
TasksMax=$slice_tasks_max
EOF
  sudo systemctl daemon-reload
  sudo systemctl enable --now isolate.service
  sudo systemctl restart isolate.service
  sudo install -o root -g root -m 0755 "$ROOT/tools/ci/isolate-egress-firewall.sh" /usr/local/sbin/codelearn-isolate-egress-firewall
  sudo install -o root -g root -m 0644 "$ROOT/tools/ci/codelearn-isolate-egress.service" /etc/systemd/system/codelearn-isolate-egress.service
  sudo systemctl daemon-reload
  sudo systemctl enable --now codelearn-isolate-egress.service
  sudo nft list table inet codelearn_isolate > "$EVIDENCE_DIR/isolate-egress-firewall.txt"
  local slice_cg slice_path
  slice_cg="$(systemctl show isolate.slice -p ControlGroup --value)"
  slice_path="/sys/fs/cgroup${slice_cg}"
  [[ "$(cat "$slice_path/memory.max")" != max ]] || { echo "Isolate aggregate memory limit is not active" >&2; return 1; }
  [[ "$(cat "$slice_path/memory.swap.max")" == 0 ]] || { echo "Isolate aggregate swap limit is not active" >&2; return 1; }
  [[ "$(cat "$slice_path/pids.max")" != max ]] || { echo "Isolate aggregate task limit is not active" >&2; return 1; }
  [[ "$(awk '{print $1}' "$slice_path/cpu.max")" != max ]] || { echo "Isolate aggregate CPU limit is not active" >&2; return 1; }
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
  sudo install -d -o codelearn-isolate -g isolate -m 0700 "$SERVICE_META_DIR"
  {
    printf 'source_commit=%s\narch=%s\nservice_root=%s\n' "$ISOLATE_COMMIT" "$(uname -m)" "$WORKDIR"
    printf 'kernel_release=%s\n' "$(uname -r)"
    printf 'compiler=%s\n' "$(cc --version | sed -n '1p')"
    printf 'linker=%s\n' "$(ld --version | sed -n '1p')"
    printf 'isolate_sha256=%s\n' "$(sha256sum "$ISOLATE" | awk '{print $1}')"
    printf 'isolate_slice_memory_max=%s\n' "$(cat "$slice_path/memory.max")"
    printf 'isolate_slice_cpu_max=%s\n' "$(cat "$slice_path/cpu.max")"
    printf 'isolate_slice_pids_max=%s\n' "$(cat "$slice_path/pids.max")"
    printf 'isolate_slice_memory_swap_max=%s\n' "$(cat "$slice_path/memory.swap.max")"
  } > "$EVIDENCE_DIR/host-runner-setup.txt"
}

start_adapter() {
  : "${ISOLATE_ADAPTER_HOST:?Set ISOLATE_ADAPTER_HOST to the private Docker bridge gateway}"
  : "${JUDGE0_TOKEN:?A non-empty CI-only adapter HTTP token is required}"
  validate_database_transport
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
  sudo install -o root -g root -m 0600 /dev/null "$WORKER_ENV_FILE"
  local -a worker_env=(
    PATH=/usr/bin:/bin HOME=/nonexistent LANG=C.UTF-8
    "DATABASE_URL=$DATABASE_URL" "JUDGE0_TOKEN=$JUDGE0_TOKEN"
    "ISOLATE_BIN=$ISOLATE" "ISOLATE_CONFIG=$CONFIG"
    "ISOLATE_DEVICE_DIR=$DEVICE_DIR" "ISOLATE_BOX_ROOT=$root"
    ISOLATE_QUOTA=32768,256 "ISOLATE_META_DIR=$SERVICE_META_DIR"
    "ISOLATE_ADAPTER_HOST=$ISOLATE_ADAPTER_HOST" "ISOLATE_ADAPTER_PORT=$port"
  )
  # Optional libpq TLS settings support the split-host WireGuard topology.
  for name in PGSSLMODE PGSSLROOTCERT PGSSLCERT PGSSLKEY PGGSSENCMODE; do
    value="${!name:-}"
    if [[ -n "$value" ]]; then
      [[ "$value" != *$'\n'* ]] || { echo "$name must not contain a newline" >&2; exit 1; }
      worker_env+=("$name=$value")
    fi
  done
  printf '%s\n' "${worker_env[@]}" | sudo tee "$WORKER_ENV_FILE" >/dev/null
  sudo systemd-run --unit="$UNIT" --collect \
    --property=User=codelearn-isolate --property=Group=isolate --property=SupplementaryGroups= \
    --property="WorkingDirectory=$WORKDIR" --property=NoNewPrivileges=no --property=UMask=0077 \
    --property=CPUQuota=200% --property=MemoryMax=512M --property=TasksMax=128 \
    --property="EnvironmentFile=$WORKER_ENV_FILE" \
    "$VENV_DIR/bin/python" -B "$ADAPTER"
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
  local root locks
  root="$(box_root 2>/dev/null || true)"
  locks="$(lock_root 2>/dev/null || true)"
  sudo systemctl stop "$UNIT" >/dev/null 2>&1 || true
  if [[ -n "$root" && -d "$root" && ! -L "$root" ]] && mountpoint -q "$root"; then
    shopt -s nullglob
    for box in "$root"/*; do
      [[ -d "$box" && ! -L "$box" ]] || continue
      id="${box##*/}"
      [[ "$id" =~ ^[0-9]+$ ]] && sudo "$ISOLATE" --cleanup --cg --box-id="$id" >/dev/null 2>&1 || true
    done
    if [[ -n "$locks" && -d "$locks" && ! -L "$locks" ]]; then
      for lock in "$locks"/*; do
        [[ -f "$lock" && ! -L "$lock" && -s "$lock" ]] || continue
        id="${lock##*/}"
        [[ "$id" =~ ^[0-9]+$ ]] && sudo "$ISOLATE" --cleanup --cg --box-id="$id" >/dev/null 2>&1 || true
      done
    fi
    sudo umount "$root"
  fi
  if [[ -d "$SERVICE_META_DIR" ]]; then
    sudo install -d -o "$(id -un)" -g "$(id -gn)" -m 0700 "$EVIDENCE_DIR/meta"
    sudo cp -a "$SERVICE_META_DIR/." "$EVIDENCE_DIR/meta/"
    sudo chown -R "$(id -un):$(id -gn)" "$EVIDENCE_DIR/meta"
    sudo rm -rf "$SERVICE_META_DIR"
  fi
  sudo rm -f "$WORKER_ENV_FILE"
}

if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  case "${1:-}" in
    setup) setup_host ;;
    start) start_adapter ;;
    stop) stop_adapter ;;
    *) echo "Usage: $0 setup|start|stop" >&2; exit 2 ;;
  esac
fi
