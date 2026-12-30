#!/usr/bin/env bash
set -Eeuo pipefail

ISOLATE_BIN="${ISOLATE_BIN:-/usr/local/bin/isolate}"
WORKDIR="${RUNNER_TEMP:-/tmp}/codelearn-isolate-v2"
EVIDENCE_DIR="${ISOLATE_EVIDENCE_DIR:-$WORKDIR/evidence}"
mkdir -p "$WORKDIR/src" "$WORKDIR/bin" "$EVIDENCE_DIR"
DEVICE_DIR="${ISOLATE_SERVICE_ROOT:-/var/lib/codelearn-isolate}/minimal-dev"
DEVICE_RULE="--dir=/dev=$DEVICE_DIR:dev:norec"
QUOTA_MOUNTED=0
BOX_ROOT=""
: > "$EVIDENCE_DIR/checks.tsv"

active_ids=(0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15)
server_pid=0
share_meta=""
cleanup_all() {
  local rc=$?
  local passed_checks skipped_checks
  trap - EXIT
  if (( server_pid > 0 )); then
    kill "$server_pid" >/dev/null 2>&1 || true
    wait "$server_pid" >/dev/null 2>&1 || true
  fi
  if [[ "$share_meta" == /tmp/codelearn-share-net-*.meta ]]; then
    sudo rm -f -- "$share_meta"
  fi
  for id in "${active_ids[@]}"; do
    sudo "$ISOLATE_BIN" --cleanup --cg --box-id="$id" >/dev/null 2>&1 || true
  done
  if (( QUOTA_MOUNTED )); then
    if ! sudo umount "$BOX_ROOT" >/dev/null 2>&1; then
      printf 'Failed to unmount quota test filesystem: %s\n' "$BOX_ROOT" >&2
      rc=1
    fi
    QUOTA_MOUNTED=0
  fi
  if (( rc == 0 )); then
    passed_checks="$(awk -F '\t' '$2 == "PASS" {n++} END {print n+0}' "$EVIDENCE_DIR/checks.tsv")"
    skipped_checks="$(awk -F '\t' '$2 == "SKIP" {n++} END {print n+0}' "$EVIDENCE_DIR/checks.tsv")"
    printf '{"result":"PASS","arch":"%s","isolate_commit":"%s","cgroup_fs":"%s","passed_checks":%s,"skipped_checks":%s}\n' \
      "$(uname -m)" "${ISOLATE_COMMIT:-unknown}" "$(stat -fc %T /sys/fs/cgroup)" "$passed_checks" "$skipped_checks" > "$EVIDENCE_DIR/report.json"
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
skip() {
  printf '%s\tSKIP\t%s\n' "$1" "$2" | tee -a "$EVIDENCE_DIR/checks.tsv"
}
fail() {
  printf '%s\tFAIL\t%s\n' "$1" "$2" | tee -a "$EVIDENCE_DIR/checks.tsv"
  exit 1
}

python3 - "$0" <<'PY'
from pathlib import Path
import sys
for number, line in enumerate(Path(sys.argv[1]).read_text().splitlines(), 1):
    trailing = len(line) - len(line.rstrip("\\"))
    if trailing > 1:
        raise SystemExit(f"line {number}: multiple trailing backslashes break shell continuation")
PY
pass shell-continuation-source-check

[[ "$(stat -fc %T /sys/fs/cgroup)" == "cgroup2fs" ]] || fail cgroup-v2 "not cgroup2fs"
sudo systemctl is-active --quiet isolate.service || fail isolate-service "systemd service not active"
sudo "$ISOLATE_BIN" --check-config
slice_cg="$(systemctl show isolate.slice -p ControlGroup --value)"
swap_limit="$(sudo cat "/sys/fs/cgroup${slice_cg}/memory.swap.max")"
[[ "$swap_limit" == "0" ]] || fail sandbox-swap-limit "memory.swap.max=$swap_limit"
pass host-cgroup-v2-systemd-and-sandbox-swap-limit

# Replace Isolate's broad default /dev bind with a root-owned minimal device
# directory. Only the four conventional character devices below are exposed.
sudo rm -rf "$DEVICE_DIR"
sudo install -d -o root -g root -m 0755 "$DEVICE_DIR"
sudo mknod -m 0666 "$DEVICE_DIR/null" c 1 3
sudo mknod -m 0666 "$DEVICE_DIR/zero" c 1 5
sudo mknod -m 0666 "$DEVICE_DIR/random" c 1 8
sudo mknod -m 0666 "$DEVICE_DIR/urandom" c 1 9
sudo install -d -o root -g root -m 0755 "$DEVICE_DIR/shm"
sudo chown root:root "$DEVICE_DIR" "$DEVICE_DIR"/*
pass minimal-device-directory-created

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

cat > "$WORKDIR/src/devices.c" <<'C'
#define _DEFAULT_SOURCE
#define _POSIX_C_SOURCE 200809L
#include <dirent.h>
#include <errno.h>
#include <stdio.h>
#include <string.h>
#include <sys/stat.h>
#include <sys/sysmacros.h>
#include <unistd.h>
static int check_device(const char *path, unsigned int maj, unsigned int min) {
  struct stat st;
  if (stat(path, &st) || !S_ISCHR(st.st_mode)) return 1;
  return major(st.st_rdev) != maj || minor(st.st_rdev) != min;
}
int main(void) {
  if (check_device("/dev/null", 1, 3) || check_device("/dev/zero", 1, 5) ||
      check_device("/dev/random", 1, 8) || check_device("/dev/urandom", 1, 9)) return 1;
  const char *forbidden[] = {"/dev/kvm", "/dev/fuse", "/dev/sda", "/dev/mem", "/dev/kmsg", "/dev/uinput", "/dev/dri/card0"};
  for (size_t i = 0; i < sizeof(forbidden) / sizeof(forbidden[0]); i++) {
    struct stat st;
    if (lstat(forbidden[i], &st) == 0 || errno != ENOENT) return 2;
  }
  DIR *d = opendir("/dev");
  if (!d) return 3;
  struct dirent *e;
  while ((e = readdir(d))) {
    if (!strcmp(e->d_name, ".") || !strcmp(e->d_name, "..") ||
        !strcmp(e->d_name, "null") || !strcmp(e->d_name, "zero") ||
        !strcmp(e->d_name, "random") || !strcmp(e->d_name, "urandom") ||
        !strcmp(e->d_name, "shm")) continue;
    closedir(d);
    return 4;
  }
  closedir(d);
  if (mknod("/box/forged-device", S_IFCHR | 0600, makedev(1, 3)) == 0) return 5;
  if (errno != EPERM && errno != EACCES && errno != EROFS) return 6;
  puts("minimal-device-policy-ok");
  return 0;
}
C

cat > "$WORKDIR/src/concurrent.c" <<'C'
#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <time.h>
int main(void) {
  FILE *f = fopen("/box/concurrent.marker", "w");
  if (!f) return 2;
  fputs("started\n", f);
  fclose(f);
  struct timespec delay = {1, 0};
  nanosleep(&delay, NULL);
  puts("concurrent-run-ok");
  return 0;
}
C

cat > "$WORKDIR/src/crash.c" <<'C'
#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <sys/types.h>
#include <unistd.h>
int main(void) {
  pid_t child = fork();
  if (child < 0) return 2;
  if (child == 0) for (;;) pause();
  FILE *f = fopen("/box/child.pid", "w");
  if (!f) return 3;
  fprintf(f, "%ld\n", (long)child);
  fclose(f);
  for (;;) pause();
}
C

cat > "$WORKDIR/src/quota-block.c" <<'C'
#include <errno.h>
#include <fcntl.h>
#include <unistd.h>
int main(void) {
  char data[4096] = {0};
  int fd = open("/box/quota-block.bin", O_CREAT | O_EXCL | O_WRONLY, 0600);
  if (fd < 0) return errno == EDQUOT ? 42 : 2;
  for (;;) {
    ssize_t n = write(fd, data, sizeof(data));
    int e = errno;
    if (n < 0) { close(fd); return e == EDQUOT ? 42 : 3; }
    if (n == 0) { close(fd); return 4; }
    /* A short positive write may precede the EDQUOT failure; retry. */
  }
}
C

cat > "$WORKDIR/src/quota-inode.c" <<'C'
#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <unistd.h>
int main(void) {
  char path[64];
  for (int i = 0; i < 128; i++) {
    snprintf(path, sizeof(path), "/box/quota-inode-%03d", i);
    int fd = open(path, O_CREAT | O_EXCL | O_WRONLY, 0600);
    if (fd < 0) return errno == EDQUOT ? 42 : 2;
    close(fd);
  }
  return 43;
}
C

cat > "$WORKDIR/src/seccomp.c" <<'C'
#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <linux/io_uring.h>
#include <linux/keyctl.h>
#include <linux/vm_sockets.h>
#include <stdio.h>
#include <sys/file.h>
#include <sys/socket.h>
#include <sys/syscall.h>
#include <unistd.h>
int main(void) {
  errno = 0;
  long key = syscall(SYS_keyctl, KEYCTL_GET_KEYRING_ID, KEY_SPEC_SESSION_KEYRING, 0, 0, 0);
  if (key != -1 || errno != ENOSYS) return 1;
  errno = 0;
  int vsock = socket(AF_VSOCK, SOCK_STREAM, 0);
  if (vsock >= 0) { close(vsock); return 2; }
  if (errno != EAFNOSUPPORT) return 3;
  int fd = open("/box/lock", O_CREAT | O_RDWR, 0600);
  if (fd < 0) return 4;
  errno = 0;
  if (flock(fd, LOCK_EX | LOCK_NB) == 0) { close(fd); return 5; }
  if (errno != ENOSYS) { close(fd); return 6; }
  struct flock lock = {.l_type = F_WRLCK, .l_whence = SEEK_SET};
  errno = 0;
  if (fcntl(fd, F_SETLK, &lock) == 0) { close(fd); return 7; }
  if (errno != EPERM) { close(fd); return 8; }
  close(fd);
  struct io_uring_params params = {0};
  errno = 0;
  long ring = syscall(SYS_io_uring_setup, 1, &params);
  if (ring >= 0) { close((int)ring); return 9; }
  if (errno != ENOSYS) return 10;
  puts("isolate-seccomp-policy-ok");
  return 0;
}
C

compile_box="$(sudo "$ISOLATE_BIN" --init --cg --box-id=0)"
for name in smoke network filesystem pid timeout memory filesize devices concurrent crash quota-block quota-inode seccomp; do
  sudo cp "$WORKDIR/src/$name.c" "$compile_box/box/$name.c"
  sudo "$ISOLATE_BIN" --run --cg --box-id=0 "$DEVICE_RULE" \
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
  sudo "$ISOLATE_BIN" --run --cg --box-id="$id" "$DEVICE_RULE" \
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

sudo nft list chain inet codelearn_isolate output | grep -q 'meta skuid 60000-60999' || fail host-egress-firewall "sandbox UID output drop rule missing"
pass host-egress-firewall-rule-present

cat > "$WORKDIR/src/share-net.c" <<'C'
#define _POSIX_C_SOURCE 200809L
#include <arpa/inet.h>
#include <errno.h>
#include <fcntl.h>
#include <poll.h>
#include <stdio.h>
#include <sys/socket.h>
#include <unistd.h>
static int blocked(void) {
  puts("egress-blocked");
  return 0;
}
int main(void) {
  int fd = socket(AF_INET, SOCK_STREAM, 0);
  if (fd < 0) return 2;
  int flags = fcntl(fd, F_GETFL, 0);
  if (flags < 0 || fcntl(fd, F_SETFL, flags | O_NONBLOCK) < 0) { close(fd); return 3; }
  struct sockaddr_in dst = {0};
  dst.sin_family = AF_INET;
  dst.sin_port = htons(18765);
  if (inet_pton(AF_INET, "127.0.0.1", &dst.sin_addr) != 1) { close(fd); return 4; }
  int rc = connect(fd, (struct sockaddr *)&dst, sizeof(dst));
  if (rc == 0) { close(fd); return 1; }
  if (errno != EINPROGRESS) {
    int error = errno;
    close(fd);
    return (error == EPERM || error == EACCES || error == ENETUNREACH || error == EHOSTUNREACH) ? blocked() : 5;
  }
  struct pollfd wait_fd = {.fd = fd, .events = POLLOUT};
  rc = poll(&wait_fd, 1, 1500);
  if (rc == 0) { close(fd); return blocked(); }
  if (rc < 0) { close(fd); return 6; }
  int error = 0;
  socklen_t error_len = sizeof(error);
  if (getsockopt(fd, SOL_SOCKET, SO_ERROR, &error, &error_len) != 0) { close(fd); return 7; }
  close(fd);
  if (error == 0) return 1;
  return (error == ECONNREFUSED || error == ETIMEDOUT || error == EHOSTUNREACH ||
          error == ENETUNREACH || error == EPERM || error == EACCES) ? blocked() : 8;
}
C
gcc -std=c17 -Wall -Wextra -Werror -pedantic -O2 "$WORKDIR/src/share-net.c" -o "$WORKDIR/bin/share-net"
python3 -c 'from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer; ThreadingHTTPServer(("127.0.0.1", 18765), SimpleHTTPRequestHandler).serve_forever()' >"$EVIDENCE_DIR/share-net-host-server.log" 2>&1 &
server_pid=$!
for _ in $(seq 1 50); do
  if python3 -c 'import socket; s=socket.create_connection(("127.0.0.1",18765),0.2); s.close()' >/dev/null 2>&1; then break; fi
  sleep 0.1
done
python3 -c 'import socket; s=socket.create_connection(("127.0.0.1",18765),1); s.close()' || fail share-net-host-server "loopback server did not start"
firewall_packets_before="$(sudo nft list chain inet codelearn_isolate output | awk '/meta skuid/ {for (i=1; i<=NF; i++) if ($i == "packets") {print $(i+1); exit}}')"
[[ "$firewall_packets_before" =~ ^[0-9]+$ ]] || fail share-net-firewall-counter "missing nftables packet counter"
share_box="$(sudo -u codelearn-isolate "$ISOLATE_BIN" --init --cg --box-id=15)"
share_meta="/tmp/codelearn-share-net-$.meta"
sudo rm -f -- "$share_meta"
sudo install -m 0755 "$WORKDIR/bin/share-net" "$share_box/box/share-net"
set +e
sudo -u codelearn-isolate "$ISOLATE_BIN" --run --share-net --cg --box-id=15 "$DEVICE_RULE" \
  --time=2 --wall-time=5 --mem=131072 --cg-mem=131072 --processes=2 --fsize=1024 \
  --meta="$share_meta" --stdout=/box/stdout.txt --stderr=/box/stderr.txt \
  --env=PATH=/usr/bin:/bin --env=HOME=/tmp -- /box/share-net
share_net_rc=$?
set -e
sudo install -m 0644 "$share_meta" "$EVIDENCE_DIR/share-net.meta"
sudo cat "$share_box/box/stdout.txt" > "$EVIDENCE_DIR/share-net.stdout"
firewall_packets_after="$(sudo nft list chain inet codelearn_isolate output | awk '/meta skuid/ {for (i=1; i<=NF; i++) if ($i == "packets") {print $(i+1); exit}}')"
[[ "$firewall_packets_after" =~ ^[0-9]+$ && "$firewall_packets_after" -gt "$firewall_packets_before" ]] || fail share-net-firewall-counter "egress packet did not hit UID drop rule"
printf 'firewall_packets_before=%s\nfirewall_packets_after=%s\n' "$firewall_packets_before" "$firewall_packets_after" > "$EVIDENCE_DIR/share-net-firewall-counter.txt"
[[ "$share_net_rc" == "0" ]] && grep -q '^egress-blocked
sudo "$ISOLATE_BIN" --cleanup --cg --box-id=15
[[ ! -e "$share_box" ]] || fail shared-network-box-cleanup "box directory remains"
pass shared-network-namespace-egress-blocked-for-sandbox-uid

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

run_box devices 8 devices 2 5 131072 131072 2 1024 /box/devices
[[ "$RUN_RC" == "0" ]] || fail device-allowlist "exit=$RUN_RC"
grep -q '^minimal-device-policy-ok$' "$EVIDENCE_DIR/devices.stdout" || fail device-policy-output "missing marker"
pass minimal-dev-allowlist-and-sensitive-device-denial

run_box seccomp 13 seccomp 2 5 131072 131072 1 1024 /box/seccomp
[[ "$RUN_RC" == "0" ]] || fail seccomp-policy "exit=$RUN_RC"
grep -q '^isolate-seccomp-policy-ok$' "$EVIDENCE_DIR/seccomp.stdout" || fail seccomp-policy-output "missing marker"
pass seccomp-keyring-vsock-lock-and-io-uring-denials

# Distinct box IDs must run concurrently without sharing their box/cgroup state.
run_box concurrent-a 9 concurrent 2 5 131072 131072 2 1024 /box/concurrent &
run_a=$!
run_box concurrent-b 10 concurrent 2 5 131072 131072 2 1024 /box/concurrent &
run_b=$!
wait "$run_a" || fail concurrent-box-a "runner failed"
wait "$run_b" || fail concurrent-box-b "runner failed"
grep -q '^concurrent-run-ok$' "$EVIDENCE_DIR/concurrent-a.stdout" || fail concurrent-box-a-output "missing marker"
grep -q '^concurrent-run-ok$' "$EVIDENCE_DIR/concurrent-b.stdout" || fail concurrent-box-b-output "missing marker"
pass two-concurrent-isolate-boxes

# Isolate should kill the entire process tree when its keeper receives SIGTERM.
crash_box="$(sudo "$ISOLATE_BIN" --init --cg --box-id=11)"
sudo cp "$WORKDIR/bin/crash" "$crash_box/box/crash"
keeper_pid_file="$EVIDENCE_DIR/crash-keeper.pid"
sudo rm -f "$keeper_pid_file"
sudo sh -c 'printf "%s\n" "$$" > "$1"; shift; exec "$@"' sh "$keeper_pid_file" \
  "$ISOLATE_BIN" --run --cg --box-id=11 "$DEVICE_RULE" \
  --time=30 --wall-time=40 --mem=131072 --cg-mem=131072 --processes=2 --fsize=64 \
  --meta="$EVIDENCE_DIR/crash.meta" --stdout=/box/crash.stdout --stderr=/box/crash.stderr \
  --env=PATH=/usr/bin:/bin --env=HOME=/tmp -- /box/crash &
crash_launcher=$!
for _ in $(seq 1 50); do [[ -s "$keeper_pid_file" ]] && break; sleep 0.1; done
[[ -s "$keeper_pid_file" ]] || fail crash-keeper-start "keeper pid missing"
keeper_pid="$(sudo cat "$keeper_pid_file")"
for _ in $(seq 1 50); do sudo test -s "$crash_box/box/child.pid" && break; sleep 0.1; done
sudo test -s "$crash_box/box/child.pid" || fail crash-child-start "child pid missing"
child_pid="$(sudo cat "$crash_box/box/child.pid")"
sudo kill -TERM "$keeper_pid"
set +e
wait "$crash_launcher"
crash_rc=$?
set -e
[[ "$crash_rc" != "0" ]] || fail crash-signal-exit "keeper unexpectedly returned success"
grep -q '^killed:1$' "$EVIDENCE_DIR/crash.meta" || fail crash-killed-metadata "missing killed marker"
cg_root="$(sudo cat /run/isolate/cgroup)"
case "$cg_root" in
  /sys/fs/cgroup/*) crash_cgroup="$cg_root/box-11" ;;
  /*) crash_cgroup="/sys/fs/cgroup$cg_root/box-11" ;;
  *) fail crash-cgroup-path "unexpected cgroup root: $cg_root" ;;
esac
[[ -r "$crash_cgroup/cgroup.procs" ]] || fail crash-cgroup-missing "cgroup disappeared before cleanup"
remaining_procs="$(sudo cat "$crash_cgroup/cgroup.procs" | tr -d '\n')"
[[ -z "$remaining_procs" ]] || fail crash-process-leak "cgroup still contains PIDs: $remaining_procs"
sudo "$ISOLATE_BIN" --cleanup --cg --box-id=11
[[ ! -e "$crash_box" ]] || fail crash-box-cleanup "box directory remains"
[[ ! -e "$crash_cgroup" ]] || fail crash-cgroup-cleanup "cgroup remains: $crash_cgroup"
pass sigterm-process-tree-kill-and-box-cgroup-cleanup

# The runner's default box filesystem has no quotas. Exercise Isolate's
# quotactl_fd path on a disposable tmpfs explicitly mounted with usrquota.
BOX_ROOT="$(awk -F= '/^[[:space:]]*box_root[[:space:]]*=/ {sub(/^[^=]*=/, ""); gsub(/^[[:space:]]+|[[:space:]]+$/, ""); print; exit}' /usr/local/etc/isolate)"
[[ "$BOX_ROOT" == /* && "$BOX_ROOT" != "/" ]] || fail quota-box-root "invalid box_root: $BOX_ROOT"
sudo install -d -o root -g root -m 0755 "$BOX_ROOT"
box_root_leftover="$(sudo find "$BOX_ROOT" -mindepth 1 -maxdepth 1 -print -quit)"
[[ -z "$box_root_leftover" ]] || fail quota-box-root-not-empty "unexpected pre-existing entry: $box_root_leftover"
if sudo mount -t tmpfs -o size=64m,mode=0755,usrquota tmpfs "$BOX_ROOT" 2>"$EVIDENCE_DIR/quota-mount.stderr"; then
  QUOTA_MOUNTED=1
  quota_mount_options="$(findmnt -no OPTIONS "$BOX_ROOT")"
  [[ ",$quota_mount_options," == *,usrquota,* ]] || fail quota-mount-option "usrquota missing: $quota_mount_options"
  printf 'box_root=%s\nmount_options=%s\n' "$BOX_ROOT" "$quota_mount_options" > "$EVIDENCE_DIR/quota-filesystem.txt"
  run_quota_case() {
    local kind="$1" id="$2" limits="$3" quota_box run_rc
    quota_box="$(sudo "$ISOLATE_BIN" --init --cg --box-id="$id" --quota="$limits" 2>"$EVIDENCE_DIR/quota-$kind-init.stderr")"
    sudo cp "$WORKDIR/bin/quota-$kind" "$quota_box/box/quota"
    set +e
    sudo "$ISOLATE_BIN" --run --cg --box-id="$id" "$DEVICE_RULE" \
      --time=5 --wall-time=8 --mem=131072 --cg-mem=131072 --processes=1 --fsize=65536 \
      --meta="$EVIDENCE_DIR/quota-$kind.meta" \
      --env=PATH=/usr/bin:/bin --env=HOME=/tmp -- /box/quota \
      >"$EVIDENCE_DIR/quota-$kind-isolate.stdout" 2>"$EVIDENCE_DIR/quota-$kind-isolate.stderr"
    run_rc=$?
    set -e
    # Isolate returns 1 for a non-zero sandbox exit; metadata must show our
    # unique EDQUOT sentinel and the expected RE (runtime exit) status.
    [[ "$run_rc" == "1" ]] && grep -q '^exitcode:42$' "$EVIDENCE_DIR/quota-$kind.meta" && \
      grep -q '^status:RE$' "$EVIDENCE_DIR/quota-$kind.meta" || \
      fail "disk-quota-$kind" "run=$run_rc meta=$(cat "$EVIDENCE_DIR/quota-$kind.meta" 2>/dev/null || true)"
    sudo "$ISOLATE_BIN" --cleanup --cg --box-id="$id"
    pass "tmpfs-$kind-quota-edquot"
  }
  run_quota_case block 12 16,1024
  run_quota_case inode 14 1024,16
  sudo umount "$BOX_ROOT"
  QUOTA_MOUNTED=0
else
  skip disk-quota-enforcement "runner cannot mount tmpfs with usrquota: $(tr '\n' ' ' < "$EVIDENCE_DIR/quota-mount.stderr")"
fi

printf 'isolate-v2-prototype\tPASS\n' | tee -a "$EVIDENCE_DIR/checks.tsv"
 "$EVIDENCE_DIR/share-net.meta" || fail shared-network-egress "exit=$share_net_rc meta=$(cat "$EVIDENCE_DIR/share-net.meta" 2>/dev/null || true)"
sudo "$ISOLATE_BIN" --cleanup --cg --box-id=15
[[ ! -e "$share_box" ]] || fail shared-network-box-cleanup "box directory remains"
pass shared-network-namespace-egress-blocked-for-sandbox-uid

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

run_box devices 8 devices 2 5 131072 131072 2 1024 /box/devices
[[ "$RUN_RC" == "0" ]] || fail device-allowlist "exit=$RUN_RC"
grep -q '^minimal-device-policy-ok$' "$EVIDENCE_DIR/devices.stdout" || fail device-policy-output "missing marker"
pass minimal-dev-allowlist-and-sensitive-device-denial

run_box seccomp 13 seccomp 2 5 131072 131072 1 1024 /box/seccomp
[[ "$RUN_RC" == "0" ]] || fail seccomp-policy "exit=$RUN_RC"
grep -q '^isolate-seccomp-policy-ok$' "$EVIDENCE_DIR/seccomp.stdout" || fail seccomp-policy-output "missing marker"
pass seccomp-keyring-vsock-lock-and-io-uring-denials

# Distinct box IDs must run concurrently without sharing their box/cgroup state.
run_box concurrent-a 9 concurrent 2 5 131072 131072 2 1024 /box/concurrent &
run_a=$!
run_box concurrent-b 10 concurrent 2 5 131072 131072 2 1024 /box/concurrent &
run_b=$!
wait "$run_a" || fail concurrent-box-a "runner failed"
wait "$run_b" || fail concurrent-box-b "runner failed"
grep -q '^concurrent-run-ok$' "$EVIDENCE_DIR/concurrent-a.stdout" || fail concurrent-box-a-output "missing marker"
grep -q '^concurrent-run-ok$' "$EVIDENCE_DIR/concurrent-b.stdout" || fail concurrent-box-b-output "missing marker"
pass two-concurrent-isolate-boxes

# Isolate should kill the entire process tree when its keeper receives SIGTERM.
crash_box="$(sudo "$ISOLATE_BIN" --init --cg --box-id=11)"
sudo cp "$WORKDIR/bin/crash" "$crash_box/box/crash"
keeper_pid_file="$EVIDENCE_DIR/crash-keeper.pid"
sudo rm -f "$keeper_pid_file"
sudo sh -c 'printf "%s\n" "$$" > "$1"; shift; exec "$@"' sh "$keeper_pid_file" \
  "$ISOLATE_BIN" --run --cg --box-id=11 "$DEVICE_RULE" \
  --time=30 --wall-time=40 --mem=131072 --cg-mem=131072 --processes=2 --fsize=64 \
  --meta="$EVIDENCE_DIR/crash.meta" --stdout=/box/crash.stdout --stderr=/box/crash.stderr \
  --env=PATH=/usr/bin:/bin --env=HOME=/tmp -- /box/crash &
crash_launcher=$!
for _ in $(seq 1 50); do [[ -s "$keeper_pid_file" ]] && break; sleep 0.1; done
[[ -s "$keeper_pid_file" ]] || fail crash-keeper-start "keeper pid missing"
keeper_pid="$(sudo cat "$keeper_pid_file")"
for _ in $(seq 1 50); do sudo test -s "$crash_box/box/child.pid" && break; sleep 0.1; done
sudo test -s "$crash_box/box/child.pid" || fail crash-child-start "child pid missing"
child_pid="$(sudo cat "$crash_box/box/child.pid")"
sudo kill -TERM "$keeper_pid"
set +e
wait "$crash_launcher"
crash_rc=$?
set -e
[[ "$crash_rc" != "0" ]] || fail crash-signal-exit "keeper unexpectedly returned success"
grep -q '^killed:1$' "$EVIDENCE_DIR/crash.meta" || fail crash-killed-metadata "missing killed marker"
cg_root="$(sudo cat /run/isolate/cgroup)"
case "$cg_root" in
  /sys/fs/cgroup/*) crash_cgroup="$cg_root/box-11" ;;
  /*) crash_cgroup="/sys/fs/cgroup$cg_root/box-11" ;;
  *) fail crash-cgroup-path "unexpected cgroup root: $cg_root" ;;
esac
[[ -r "$crash_cgroup/cgroup.procs" ]] || fail crash-cgroup-missing "cgroup disappeared before cleanup"
remaining_procs="$(sudo cat "$crash_cgroup/cgroup.procs" | tr -d '\n')"
[[ -z "$remaining_procs" ]] || fail crash-process-leak "cgroup still contains PIDs: $remaining_procs"
sudo "$ISOLATE_BIN" --cleanup --cg --box-id=11
[[ ! -e "$crash_box" ]] || fail crash-box-cleanup "box directory remains"
[[ ! -e "$crash_cgroup" ]] || fail crash-cgroup-cleanup "cgroup remains: $crash_cgroup"
pass sigterm-process-tree-kill-and-box-cgroup-cleanup

# The runner's default box filesystem has no quotas. Exercise Isolate's
# quotactl_fd path on a disposable tmpfs explicitly mounted with usrquota.
BOX_ROOT="$(awk -F= '/^[[:space:]]*box_root[[:space:]]*=/ {sub(/^[^=]*=/, ""); gsub(/^[[:space:]]+|[[:space:]]+$/, ""); print; exit}' /usr/local/etc/isolate)"
[[ "$BOX_ROOT" == /* && "$BOX_ROOT" != "/" ]] || fail quota-box-root "invalid box_root: $BOX_ROOT"
sudo install -d -o root -g root -m 0755 "$BOX_ROOT"
box_root_leftover="$(sudo find "$BOX_ROOT" -mindepth 1 -maxdepth 1 -print -quit)"
[[ -z "$box_root_leftover" ]] || fail quota-box-root-not-empty "unexpected pre-existing entry: $box_root_leftover"
if sudo mount -t tmpfs -o size=64m,mode=0755,usrquota tmpfs "$BOX_ROOT" 2>"$EVIDENCE_DIR/quota-mount.stderr"; then
  QUOTA_MOUNTED=1
  quota_mount_options="$(findmnt -no OPTIONS "$BOX_ROOT")"
  [[ ",$quota_mount_options," == *,usrquota,* ]] || fail quota-mount-option "usrquota missing: $quota_mount_options"
  printf 'box_root=%s\nmount_options=%s\n' "$BOX_ROOT" "$quota_mount_options" > "$EVIDENCE_DIR/quota-filesystem.txt"
  run_quota_case() {
    local kind="$1" id="$2" limits="$3" quota_box run_rc
    quota_box="$(sudo "$ISOLATE_BIN" --init --cg --box-id="$id" --quota="$limits" 2>"$EVIDENCE_DIR/quota-$kind-init.stderr")"
    sudo cp "$WORKDIR/bin/quota-$kind" "$quota_box/box/quota"
    set +e
    sudo "$ISOLATE_BIN" --run --cg --box-id="$id" "$DEVICE_RULE" \
      --time=5 --wall-time=8 --mem=131072 --cg-mem=131072 --processes=1 --fsize=65536 \
      --meta="$EVIDENCE_DIR/quota-$kind.meta" \
      --env=PATH=/usr/bin:/bin --env=HOME=/tmp -- /box/quota \
      >"$EVIDENCE_DIR/quota-$kind-isolate.stdout" 2>"$EVIDENCE_DIR/quota-$kind-isolate.stderr"
    run_rc=$?
    set -e
    # Isolate returns 1 for a non-zero sandbox exit; metadata must show our
    # unique EDQUOT sentinel and the expected RE (runtime exit) status.
    [[ "$run_rc" == "1" ]] && grep -q '^exitcode:42$' "$EVIDENCE_DIR/quota-$kind.meta" && \
      grep -q '^status:RE$' "$EVIDENCE_DIR/quota-$kind.meta" || \
      fail "disk-quota-$kind" "run=$run_rc meta=$(cat "$EVIDENCE_DIR/quota-$kind.meta" 2>/dev/null || true)"
    sudo "$ISOLATE_BIN" --cleanup --cg --box-id="$id"
    pass "tmpfs-$kind-quota-edquot"
  }
  run_quota_case block 12 16,1024
  run_quota_case inode 14 1024,16
  sudo umount "$BOX_ROOT"
  QUOTA_MOUNTED=0
else
  skip disk-quota-enforcement "runner cannot mount tmpfs with usrquota: $(tr '\n' ' ' < "$EVIDENCE_DIR/quota-mount.stderr")"
fi

printf 'isolate-v2-prototype\tPASS\n' | tee -a "$EVIDENCE_DIR/checks.tsv"
 "$EVIDENCE_DIR/share-net.stdout" || fail shared-network-egress "exit=$share_net_rc stdout=$(cat "$EVIDENCE_DIR/share-net.stdout" 2>/dev/null || true)"
sudo "$ISOLATE_BIN" --cleanup --cg --box-id=15
[[ ! -e "$share_box" ]] || fail shared-network-box-cleanup "box directory remains"
pass shared-network-namespace-egress-blocked-for-sandbox-uid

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

run_box devices 8 devices 2 5 131072 131072 2 1024 /box/devices
[[ "$RUN_RC" == "0" ]] || fail device-allowlist "exit=$RUN_RC"
grep -q '^minimal-device-policy-ok$' "$EVIDENCE_DIR/devices.stdout" || fail device-policy-output "missing marker"
pass minimal-dev-allowlist-and-sensitive-device-denial

run_box seccomp 13 seccomp 2 5 131072 131072 1 1024 /box/seccomp
[[ "$RUN_RC" == "0" ]] || fail seccomp-policy "exit=$RUN_RC"
grep -q '^isolate-seccomp-policy-ok$' "$EVIDENCE_DIR/seccomp.stdout" || fail seccomp-policy-output "missing marker"
pass seccomp-keyring-vsock-lock-and-io-uring-denials

# Distinct box IDs must run concurrently without sharing their box/cgroup state.
run_box concurrent-a 9 concurrent 2 5 131072 131072 2 1024 /box/concurrent &
run_a=$!
run_box concurrent-b 10 concurrent 2 5 131072 131072 2 1024 /box/concurrent &
run_b=$!
wait "$run_a" || fail concurrent-box-a "runner failed"
wait "$run_b" || fail concurrent-box-b "runner failed"
grep -q '^concurrent-run-ok$' "$EVIDENCE_DIR/concurrent-a.stdout" || fail concurrent-box-a-output "missing marker"
grep -q '^concurrent-run-ok$' "$EVIDENCE_DIR/concurrent-b.stdout" || fail concurrent-box-b-output "missing marker"
pass two-concurrent-isolate-boxes

# Isolate should kill the entire process tree when its keeper receives SIGTERM.
crash_box="$(sudo "$ISOLATE_BIN" --init --cg --box-id=11)"
sudo cp "$WORKDIR/bin/crash" "$crash_box/box/crash"
keeper_pid_file="$EVIDENCE_DIR/crash-keeper.pid"
sudo rm -f "$keeper_pid_file"
sudo sh -c 'printf "%s\n" "$$" > "$1"; shift; exec "$@"' sh "$keeper_pid_file" \
  "$ISOLATE_BIN" --run --cg --box-id=11 "$DEVICE_RULE" \
  --time=30 --wall-time=40 --mem=131072 --cg-mem=131072 --processes=2 --fsize=64 \
  --meta="$EVIDENCE_DIR/crash.meta" --stdout=/box/crash.stdout --stderr=/box/crash.stderr \
  --env=PATH=/usr/bin:/bin --env=HOME=/tmp -- /box/crash &
crash_launcher=$!
for _ in $(seq 1 50); do [[ -s "$keeper_pid_file" ]] && break; sleep 0.1; done
[[ -s "$keeper_pid_file" ]] || fail crash-keeper-start "keeper pid missing"
keeper_pid="$(sudo cat "$keeper_pid_file")"
for _ in $(seq 1 50); do sudo test -s "$crash_box/box/child.pid" && break; sleep 0.1; done
sudo test -s "$crash_box/box/child.pid" || fail crash-child-start "child pid missing"
child_pid="$(sudo cat "$crash_box/box/child.pid")"
sudo kill -TERM "$keeper_pid"
set +e
wait "$crash_launcher"
crash_rc=$?
set -e
[[ "$crash_rc" != "0" ]] || fail crash-signal-exit "keeper unexpectedly returned success"
grep -q '^killed:1$' "$EVIDENCE_DIR/crash.meta" || fail crash-killed-metadata "missing killed marker"
cg_root="$(sudo cat /run/isolate/cgroup)"
case "$cg_root" in
  /sys/fs/cgroup/*) crash_cgroup="$cg_root/box-11" ;;
  /*) crash_cgroup="/sys/fs/cgroup$cg_root/box-11" ;;
  *) fail crash-cgroup-path "unexpected cgroup root: $cg_root" ;;
esac
[[ -r "$crash_cgroup/cgroup.procs" ]] || fail crash-cgroup-missing "cgroup disappeared before cleanup"
remaining_procs="$(sudo cat "$crash_cgroup/cgroup.procs" | tr -d '\n')"
[[ -z "$remaining_procs" ]] || fail crash-process-leak "cgroup still contains PIDs: $remaining_procs"
sudo "$ISOLATE_BIN" --cleanup --cg --box-id=11
[[ ! -e "$crash_box" ]] || fail crash-box-cleanup "box directory remains"
[[ ! -e "$crash_cgroup" ]] || fail crash-cgroup-cleanup "cgroup remains: $crash_cgroup"
pass sigterm-process-tree-kill-and-box-cgroup-cleanup

# The runner's default box filesystem has no quotas. Exercise Isolate's
# quotactl_fd path on a disposable tmpfs explicitly mounted with usrquota.
BOX_ROOT="$(awk -F= '/^[[:space:]]*box_root[[:space:]]*=/ {sub(/^[^=]*=/, ""); gsub(/^[[:space:]]+|[[:space:]]+$/, ""); print; exit}' /usr/local/etc/isolate)"
[[ "$BOX_ROOT" == /* && "$BOX_ROOT" != "/" ]] || fail quota-box-root "invalid box_root: $BOX_ROOT"
sudo install -d -o root -g root -m 0755 "$BOX_ROOT"
box_root_leftover="$(sudo find "$BOX_ROOT" -mindepth 1 -maxdepth 1 -print -quit)"
[[ -z "$box_root_leftover" ]] || fail quota-box-root-not-empty "unexpected pre-existing entry: $box_root_leftover"
if sudo mount -t tmpfs -o size=64m,mode=0755,usrquota tmpfs "$BOX_ROOT" 2>"$EVIDENCE_DIR/quota-mount.stderr"; then
  QUOTA_MOUNTED=1
  quota_mount_options="$(findmnt -no OPTIONS "$BOX_ROOT")"
  [[ ",$quota_mount_options," == *,usrquota,* ]] || fail quota-mount-option "usrquota missing: $quota_mount_options"
  printf 'box_root=%s\nmount_options=%s\n' "$BOX_ROOT" "$quota_mount_options" > "$EVIDENCE_DIR/quota-filesystem.txt"
  run_quota_case() {
    local kind="$1" id="$2" limits="$3" quota_box run_rc
    quota_box="$(sudo "$ISOLATE_BIN" --init --cg --box-id="$id" --quota="$limits" 2>"$EVIDENCE_DIR/quota-$kind-init.stderr")"
    sudo cp "$WORKDIR/bin/quota-$kind" "$quota_box/box/quota"
    set +e
    sudo "$ISOLATE_BIN" --run --cg --box-id="$id" "$DEVICE_RULE" \
      --time=5 --wall-time=8 --mem=131072 --cg-mem=131072 --processes=1 --fsize=65536 \
      --meta="$EVIDENCE_DIR/quota-$kind.meta" \
      --env=PATH=/usr/bin:/bin --env=HOME=/tmp -- /box/quota \
      >"$EVIDENCE_DIR/quota-$kind-isolate.stdout" 2>"$EVIDENCE_DIR/quota-$kind-isolate.stderr"
    run_rc=$?
    set -e
    # Isolate returns 1 for a non-zero sandbox exit; metadata must show our
    # unique EDQUOT sentinel and the expected RE (runtime exit) status.
    [[ "$run_rc" == "1" ]] && grep -q '^exitcode:42$' "$EVIDENCE_DIR/quota-$kind.meta" && \
      grep -q '^status:RE$' "$EVIDENCE_DIR/quota-$kind.meta" || \
      fail "disk-quota-$kind" "run=$run_rc meta=$(cat "$EVIDENCE_DIR/quota-$kind.meta" 2>/dev/null || true)"
    sudo "$ISOLATE_BIN" --cleanup --cg --box-id="$id"
    pass "tmpfs-$kind-quota-edquot"
  }
  run_quota_case block 12 16,1024
  run_quota_case inode 14 1024,16
  sudo umount "$BOX_ROOT"
  QUOTA_MOUNTED=0
else
  skip disk-quota-enforcement "runner cannot mount tmpfs with usrquota: $(tr '\n' ' ' < "$EVIDENCE_DIR/quota-mount.stderr")"
fi

printf 'isolate-v2-prototype\tPASS\n' | tee -a "$EVIDENCE_DIR/checks.tsv"
 "$EVIDENCE_DIR/share-net.meta" || fail shared-network-egress "exit=$share_net_rc meta=$(cat "$EVIDENCE_DIR/share-net.meta" 2>/dev/null || true)"
sudo "$ISOLATE_BIN" --cleanup --cg --box-id=15
[[ ! -e "$share_box" ]] || fail shared-network-box-cleanup "box directory remains"
pass shared-network-namespace-egress-blocked-for-sandbox-uid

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

run_box devices 8 devices 2 5 131072 131072 2 1024 /box/devices
[[ "$RUN_RC" == "0" ]] || fail device-allowlist "exit=$RUN_RC"
grep -q '^minimal-device-policy-ok$' "$EVIDENCE_DIR/devices.stdout" || fail device-policy-output "missing marker"
pass minimal-dev-allowlist-and-sensitive-device-denial

run_box seccomp 13 seccomp 2 5 131072 131072 1 1024 /box/seccomp
[[ "$RUN_RC" == "0" ]] || fail seccomp-policy "exit=$RUN_RC"
grep -q '^isolate-seccomp-policy-ok$' "$EVIDENCE_DIR/seccomp.stdout" || fail seccomp-policy-output "missing marker"
pass seccomp-keyring-vsock-lock-and-io-uring-denials

# Distinct box IDs must run concurrently without sharing their box/cgroup state.
run_box concurrent-a 9 concurrent 2 5 131072 131072 2 1024 /box/concurrent &
run_a=$!
run_box concurrent-b 10 concurrent 2 5 131072 131072 2 1024 /box/concurrent &
run_b=$!
wait "$run_a" || fail concurrent-box-a "runner failed"
wait "$run_b" || fail concurrent-box-b "runner failed"
grep -q '^concurrent-run-ok$' "$EVIDENCE_DIR/concurrent-a.stdout" || fail concurrent-box-a-output "missing marker"
grep -q '^concurrent-run-ok$' "$EVIDENCE_DIR/concurrent-b.stdout" || fail concurrent-box-b-output "missing marker"
pass two-concurrent-isolate-boxes

# Isolate should kill the entire process tree when its keeper receives SIGTERM.
crash_box="$(sudo "$ISOLATE_BIN" --init --cg --box-id=11)"
sudo cp "$WORKDIR/bin/crash" "$crash_box/box/crash"
keeper_pid_file="$EVIDENCE_DIR/crash-keeper.pid"
sudo rm -f "$keeper_pid_file"
sudo sh -c 'printf "%s\n" "$$" > "$1"; shift; exec "$@"' sh "$keeper_pid_file" \
  "$ISOLATE_BIN" --run --cg --box-id=11 "$DEVICE_RULE" \
  --time=30 --wall-time=40 --mem=131072 --cg-mem=131072 --processes=2 --fsize=64 \
  --meta="$EVIDENCE_DIR/crash.meta" --stdout=/box/crash.stdout --stderr=/box/crash.stderr \
  --env=PATH=/usr/bin:/bin --env=HOME=/tmp -- /box/crash &
crash_launcher=$!
for _ in $(seq 1 50); do [[ -s "$keeper_pid_file" ]] && break; sleep 0.1; done
[[ -s "$keeper_pid_file" ]] || fail crash-keeper-start "keeper pid missing"
keeper_pid="$(sudo cat "$keeper_pid_file")"
for _ in $(seq 1 50); do sudo test -s "$crash_box/box/child.pid" && break; sleep 0.1; done
sudo test -s "$crash_box/box/child.pid" || fail crash-child-start "child pid missing"
child_pid="$(sudo cat "$crash_box/box/child.pid")"
sudo kill -TERM "$keeper_pid"
set +e
wait "$crash_launcher"
crash_rc=$?
set -e
[[ "$crash_rc" != "0" ]] || fail crash-signal-exit "keeper unexpectedly returned success"
grep -q '^killed:1$' "$EVIDENCE_DIR/crash.meta" || fail crash-killed-metadata "missing killed marker"
cg_root="$(sudo cat /run/isolate/cgroup)"
case "$cg_root" in
  /sys/fs/cgroup/*) crash_cgroup="$cg_root/box-11" ;;
  /*) crash_cgroup="/sys/fs/cgroup$cg_root/box-11" ;;
  *) fail crash-cgroup-path "unexpected cgroup root: $cg_root" ;;
esac
[[ -r "$crash_cgroup/cgroup.procs" ]] || fail crash-cgroup-missing "cgroup disappeared before cleanup"
remaining_procs="$(sudo cat "$crash_cgroup/cgroup.procs" | tr -d '\n')"
[[ -z "$remaining_procs" ]] || fail crash-process-leak "cgroup still contains PIDs: $remaining_procs"
sudo "$ISOLATE_BIN" --cleanup --cg --box-id=11
[[ ! -e "$crash_box" ]] || fail crash-box-cleanup "box directory remains"
[[ ! -e "$crash_cgroup" ]] || fail crash-cgroup-cleanup "cgroup remains: $crash_cgroup"
pass sigterm-process-tree-kill-and-box-cgroup-cleanup

# The runner's default box filesystem has no quotas. Exercise Isolate's
# quotactl_fd path on a disposable tmpfs explicitly mounted with usrquota.
BOX_ROOT="$(awk -F= '/^[[:space:]]*box_root[[:space:]]*=/ {sub(/^[^=]*=/, ""); gsub(/^[[:space:]]+|[[:space:]]+$/, ""); print; exit}' /usr/local/etc/isolate)"
[[ "$BOX_ROOT" == /* && "$BOX_ROOT" != "/" ]] || fail quota-box-root "invalid box_root: $BOX_ROOT"
sudo install -d -o root -g root -m 0755 "$BOX_ROOT"
box_root_leftover="$(sudo find "$BOX_ROOT" -mindepth 1 -maxdepth 1 -print -quit)"
[[ -z "$box_root_leftover" ]] || fail quota-box-root-not-empty "unexpected pre-existing entry: $box_root_leftover"
if sudo mount -t tmpfs -o size=64m,mode=0755,usrquota tmpfs "$BOX_ROOT" 2>"$EVIDENCE_DIR/quota-mount.stderr"; then
  QUOTA_MOUNTED=1
  quota_mount_options="$(findmnt -no OPTIONS "$BOX_ROOT")"
  [[ ",$quota_mount_options," == *,usrquota,* ]] || fail quota-mount-option "usrquota missing: $quota_mount_options"
  printf 'box_root=%s\nmount_options=%s\n' "$BOX_ROOT" "$quota_mount_options" > "$EVIDENCE_DIR/quota-filesystem.txt"
  run_quota_case() {
    local kind="$1" id="$2" limits="$3" quota_box run_rc
    quota_box="$(sudo "$ISOLATE_BIN" --init --cg --box-id="$id" --quota="$limits" 2>"$EVIDENCE_DIR/quota-$kind-init.stderr")"
    sudo cp "$WORKDIR/bin/quota-$kind" "$quota_box/box/quota"
    set +e
    sudo "$ISOLATE_BIN" --run --cg --box-id="$id" "$DEVICE_RULE" \
      --time=5 --wall-time=8 --mem=131072 --cg-mem=131072 --processes=1 --fsize=65536 \
      --meta="$EVIDENCE_DIR/quota-$kind.meta" \
      --env=PATH=/usr/bin:/bin --env=HOME=/tmp -- /box/quota \
      >"$EVIDENCE_DIR/quota-$kind-isolate.stdout" 2>"$EVIDENCE_DIR/quota-$kind-isolate.stderr"
    run_rc=$?
    set -e
    # Isolate returns 1 for a non-zero sandbox exit; metadata must show our
    # unique EDQUOT sentinel and the expected RE (runtime exit) status.
    [[ "$run_rc" == "1" ]] && grep -q '^exitcode:42$' "$EVIDENCE_DIR/quota-$kind.meta" && \
      grep -q '^status:RE$' "$EVIDENCE_DIR/quota-$kind.meta" || \
      fail "disk-quota-$kind" "run=$run_rc meta=$(cat "$EVIDENCE_DIR/quota-$kind.meta" 2>/dev/null || true)"
    sudo "$ISOLATE_BIN" --cleanup --cg --box-id="$id"
    pass "tmpfs-$kind-quota-edquot"
  }
  run_quota_case block 12 16,1024
  run_quota_case inode 14 1024,16
  sudo umount "$BOX_ROOT"
  QUOTA_MOUNTED=0
else
  skip disk-quota-enforcement "runner cannot mount tmpfs with usrquota: $(tr '\n' ' ' < "$EVIDENCE_DIR/quota-mount.stderr")"
fi

printf 'isolate-v2-prototype\tPASS\n' | tee -a "$EVIDENCE_DIR/checks.tsv"
