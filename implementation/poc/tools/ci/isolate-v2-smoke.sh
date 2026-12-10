#!/usr/bin/env bash
set -Eeuo pipefail

ISOLATE_BIN="${ISOLATE_BIN:-/usr/local/bin/isolate}"
WORKDIR="${RUNNER_TEMP:-/tmp}/codelearn-isolate-v2"
EVIDENCE_DIR="${ISOLATE_EVIDENCE_DIR:-$WORKDIR/evidence}"
mkdir -p "$WORKDIR/src" "$WORKDIR/bin" "$EVIDENCE_DIR"
: > "$EVIDENCE_DIR/checks.tsv"

active_ids=(0 1 2 3 4 5 6 7)
cleanup_all() {
  local rc=$?
  trap - EXIT
  for id in "${active_ids[@]}"; do
    sudo "$ISOLATE_BIN" --cleanup --cg --box-id="$id" >/dev/null 2>&1 || true
  done
  if (( rc == 0 )); then
    printf '{"result":"PASS","arch":"%s","isolate_commit":"%s","cgroup_fs":"%s"}\n' \
      "$(uname -m)" "${ISOLATE_COMMIT:-unknown}" "$(stat -fc %T /sys/fs/cgroup)" > "$EVIDENCE_DIR/report.json"
  else
    printf '{"result":"FAIL","exit_code":%s,"arch":"%s","isolate_commit":"%s"}\n' \
      "$rc" "$(uname -m)" "${ISOLATE_COMMIT:-unknown}" > "$EVIDENCE_DIR/report.json"
  fi
  exit "$rc"
}
trap cleanup_all EXIT

pass() {
  printf '%s\tPASS\n' "$1" | tee -a "$EVIDENCE_DIR/checks.tsv"
}
fail() {
  printf '%s\tFAIL\t%s\n' "$1" "$2" | tee -a "$EVIDENCE_DIR/checks.tsv"
  exit 1
}

[[ "$(stat -fc %T /sys/fs/cgroup)" == "cgroup2fs" ]] || fail cgroup-v2 "not cgroup2fs"
sudo systemctl is-active --quiet isolate.service || fail isolate-service "systemd service not active"
sudo "$ISOLATE_BIN" --check-config
slice_cg="$(systemctl show isolate.slice -p ControlGroup --value)"
swap_limit="$(sudo cat "/sys/fs/cgroup${slice_cg}/memory.swap.max")"
[[ "$swap_limit" == "0" ]] || fail sandbox-swap-limit "memory.swap.max=$swap_limit"
pass host-cgroup-v2-systemd-and-sandbox-swap-limit

cat > "$WORKDIR/src/smoke.c" <<'C'
#include <stdio.h>
int main(void) { puts("isolate-smoke-ok"); return 0; }
C

cat > "$WORKDIR/src/network.c" <<'C'
#define _POSIX_C_SOURCE 200809L
#include <arpa/inet.h>
#include <errno.h>
#include <netinet/in.h>
#include <sys/socket.h>
#include <unistd.h>
int main(void) {
  int fd = socket(AF_INET, SOCK_DGRAM, 0);
  if (fd < 0) return 2;
  struct sockaddr_in dst = {0};
  dst.sin_family = AF_INET;
  dst.sin_port = htons(53);
  if (inet_pton(AF_INET, "1.1.1.1", &dst.sin_addr) != 1) return 3;
  char byte = 'x';
  int rc = (int)sendto(fd, &byte, 1, 0, (struct sockaddr *)&dst, sizeof(dst));
  int error = errno;
  close(fd);
  if (rc >= 0) return 1;
  return (error == ENETUNREACH || error == EHOSTUNREACH || error == ENODEV || error == EPERM || error == EACCES) ? 0 : 4;
}
C

cat > "$WORKDIR/src/filesystem.c" <<'C'
#define _POSIX_C_SOURCE 200809L
#include <errno.h>
#include <fcntl.h>
#include <unistd.h>
int main(void) {
  int fd = open("/etc/shadow", O_RDONLY);
  if (fd >= 0) { close(fd); return 1; }
  return (errno == ENOENT || errno == EACCES || errno == EPERM) ? 0 : 2;
}
C

cat > "$WORKDIR/src/pid.c" <<'C'
#define _POSIX_C_SOURCE 200809L
#include <errno.h>
#include <stdio.h>
#include <time.h>
#include <sys/types.h>
#include <sys/wait.h>
#include <unistd.h>
int main(void) {
  int made = 0;
  for (int i = 0; i < 32; i++) {
    pid_t p = fork();
    if (p == 0) {
      struct timespec delay = {1, 0};
      nanosleep(&delay, NULL);
      _exit(0);
    }
    if (p < 0) {
      if (errno == EAGAIN) break;
      return 2;
    }
    made++;
  }
  for (int i = 0; i < made; i++) if (wait(NULL) < 0) return 3;
  printf("%d\n", made);
  return made >= 1 && made <= 7 ? 0 : 4;
}
C

cat > "$WORKDIR/src/timeout.c" <<'C'
int main(void) { volatile unsigned long n = 0; for (;;) n++; }
C

cat > "$WORKDIR/src/memory.c" <<'C'
#include <stddef.h>
#include <stdlib.h>
int main(void) {
  size_t size = 256u * 1024u * 1024u;
  volatile unsigned char *p = malloc(size);
  if (!p) return 2;
  for (size_t i = 0; i < size; i += 4096) p[i] = 1;
  return 0;
}
C

cat > "$WORKDIR/src/filesize.c" <<'C'
#include <stdio.h>
int main(void) {
  FILE *f = fopen("/box/oversized.bin", "wb");
  if (!f) return 2;
  static char block[4096];
  for (int i = 0; i < 512; i++) {
    if (fwrite(block, 1, sizeof(block), f) != sizeof(block)) {
      fclose(f);
      return 0;
    }
  }
  fclose(f);
  return 1;
}
C

compile_box="$(sudo "$ISOLATE_BIN" --init --cg --box-id=0)"
for name in smoke network filesystem pid timeout memory filesize; do
  sudo cp "$WORKDIR/src/$name.c" "$compile_box/box/$name.c"
  sudo "$ISOLATE_BIN" --run --cg --box-id=0 \
    --time=15 --wall-time=25 --mem=1048576 --cg-mem=1048576 \
    --processes=16 --fsize=4096 \
    --meta="$EVIDENCE_DIR/compile-$name.meta" \
    --stdout="/box/compile-$name.stdout" --stderr="/box/compile-$name.stderr" \
    --env=PATH=/usr/bin:/bin --env=HOME=/tmp --env=TMPDIR=/tmp \
    -- /usr/bin/gcc -std=c17 -Wall -Wextra -Werror -pedantic -O2 \
      "/box/$name.c" -o "/box/$name"
  sudo cp "$compile_box/box/$name" "$WORKDIR/bin/$name"
done
sudo "$ISOLATE_BIN" --cleanup --cg --box-id=0
[[ ! -e "$compile_box" ]] || fail compile-box-cleanup "box directory remains"
pass strict-c17-compile-inside-isolate

run_box() {
  local name="$1" id="$2" binary="$3" cpu="$4" wall="$5" mem="$6" cg_mem="$7" procs="$8" fsize="$9"
  shift 9
  local box_dir rc
  box_dir="$(sudo "$ISOLATE_BIN" --init --cg --box-id="$id")"
  sudo cp "$WORKDIR/bin/$binary" "$box_dir/box/$binary"
  set +e
  sudo "$ISOLATE_BIN" --run --cg --box-id="$id" \
    --time="$cpu" --wall-time="$wall" --mem="$mem" --cg-mem="$cg_mem" \
    --processes="$procs" --fsize="$fsize" \
    --meta="$EVIDENCE_DIR/$name.meta" \
    --stdout=/box/stdout.txt --stderr=/box/stderr.txt \
    --env=PATH=/usr/bin:/bin --env=HOME=/tmp \
    -- "$@"
  rc=$?
  set -e
  printf '%s\n' "$rc" > "$EVIDENCE_DIR/$name.exit-code"
  sudo cp "$box_dir/box/stdout.txt" "$EVIDENCE_DIR/$name.stdout" 2>/dev/null || true
  sudo cp "$box_dir/box/stderr.txt" "$EVIDENCE_DIR/$name.stderr" 2>/dev/null || true
  if sudo test -f "$box_dir/box/oversized.bin"; then
    sudo stat -c '%s' "$box_dir/box/oversized.bin" > "$EVIDENCE_DIR/$name.file-size-bytes"
  fi
  sudo "$ISOLATE_BIN" --cleanup --cg --box-id="$id"
  [[ ! -e "$box_dir" ]] || fail "$name-box-cleanup" "box directory remains"
  RUN_RC="$rc"
}

run_box smoke 1 smoke 1 3 131072 131072 2 1024 /box/smoke
[[ "$RUN_RC" == "0" ]] || fail c17-run "exit=$RUN_RC"
grep -q '^isolate-smoke-ok$' "$EVIDENCE_DIR/smoke.stdout" || fail c17-output "missing marker"
pass c17-compile-and-run

run_box network 2 network 2 5 131072 131072 2 1024 /box/network
[[ "$RUN_RC" == "0" ]] || fail network-isolation "exit=$RUN_RC"
pass default-network-namespace-blocks-egress

run_box filesystem 3 filesystem 2 5 131072 131072 2 1024 /box/filesystem
[[ "$RUN_RC" == "0" ]] || fail filesystem-isolation "exit=$RUN_RC"
pass host-shadow-file-not-readable

run_box pid 4 pid 2 5 131072 131072 8 1024 /box/pid
made="$(tr -d '\r\n' < "$EVIDENCE_DIR/pid.stdout")"
[[ "$RUN_RC" == "0" && "$made" =~ ^[0-9]+$ && "$made" -le 7 ]] || fail process-limit "exit=$RUN_RC children=${made:-missing}"
pass process-count-cap

run_box timeout 5 timeout 0.2 3 131072 131072 1 1024 /box/timeout
grep -q '^status:TO$' "$EVIDENCE_DIR/timeout.meta" || fail cpu-timeout "exit=$RUN_RC"
pass cpu-time-limit

run_box memory 6 memory 3 5 524288 65536 1 1024 /box/memory
grep -q '^cg-oom-killed' "$EVIDENCE_DIR/memory.meta" || fail cgroup-memory-limit "exit=$RUN_RC"
pass cgroup-memory-oom

run_box filesize 7 filesize 2 5 131072 131072 1 64 /box/filesize
size="$(cat "$EVIDENCE_DIR/filesize.file-size-bytes" 2>/dev/null || echo 0)"
[[ "$RUN_RC" == "1" ]] && grep -q '^status:SG$' "$EVIDENCE_DIR/filesize.meta" && grep -q '^exitsig:25$' "$EVIDENCE_DIR/filesize.meta" || fail file-size-limit-signal "exit=$RUN_RC"
[[ "$size" -gt 0 && "$size" -le 65536 ]] || fail file-size-limit "bytes=$size exit=$RUN_RC"
pass per-file-size-cap

printf 'isolate-v2-prototype\tPASS\n' | tee -a "$EVIDENCE_DIR/checks.tsv"
