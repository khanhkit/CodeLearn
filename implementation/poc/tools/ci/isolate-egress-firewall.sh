#!/usr/bin/env bash
set -Eeuo pipefail

CONFIG="${ISOLATE_CONFIG:-/usr/local/etc/isolate}"
[[ "$(id -u)" == "0" ]] || { echo "must run as root" >&2; exit 1; }
command -v nft >/dev/null || { echo "nftables is required" >&2; exit 1; }
[[ -f "$CONFIG" && ! -L "$CONFIG" ]] || { echo "missing or unsafe Isolate config: $CONFIG" >&2; exit 1; }
[[ -d /sys/fs/cgroup/isolate.slice ]] || { echo "isolate.slice must exist before loading cgroupv2 ingress rule" >&2; exit 1; }

config_value() {
  local key="$1"
  awk -F= -v key="$key" '
    $1 ~ "^[[:space:]]*" key "[[:space:]]*$" {
      value=$2
      gsub(/[[:space:]]/, "", value)
      print value
      exit
    }' "$CONFIG"
}

first_uid="$(config_value first_uid)"
num_boxes="$(config_value num_boxes)"
[[ "$first_uid" =~ ^[0-9]+$ && "$num_boxes" =~ ^[1-9][0-9]*$ ]] || {
  echo "invalid Isolate UID range in $CONFIG" >&2
  exit 1
}
last_uid=$((first_uid + num_boxes - 1))
(( first_uid > 0 && last_uid <= 2147483647 )) || {
  echo "Isolate UID range is outside the supported numeric range" >&2
  exit 1
}

# Only this dedicated table is replaced. Existing host firewall tables/rules
# are left untouched. These rules block IPv4 and IPv6 ingress/egress for every
# sandbox UID, including processes that invoke Isolate with --share-net.
if nft list table inet codelearn_isolate >/dev/null 2>&1; then
  nft delete table inet codelearn_isolate
fi
nft add table inet codelearn_isolate
nft add chain inet codelearn_isolate output '{ type filter hook output priority -100; policy accept; }'
nft add rule inet codelearn_isolate output meta skuid "${first_uid}-${last_uid}" counter drop
nft add chain inet codelearn_isolate input '{ type filter hook input priority -100; policy accept; }'
nft add rule inet codelearn_isolate input socket cgroupv2 level 1 "isolate.slice" counter drop

nft list table inet codelearn_isolate
