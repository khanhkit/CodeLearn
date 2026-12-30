#!/usr/bin/env python3
"""CI-only Judge0-compatible adapter backed by host-level Isolate 2.7.

This adapter is an integration prototype, not a production service. It must run
only on an isolated CI host with a private network, a quota-enabled box_root,
and a minimal /dev allowlist. It never accepts shell commands or compiler flags.
"""
from __future__ import annotations

import base64
from contextlib import contextmanager
from datetime import datetime, timezone
import grp
import hmac
import json
import os
import re
import stat
import psycopg
from ipaddress import ip_address
import subprocess
import threading
import time
from concurrent.futures import ThreadPoolExecutor
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

HOST = os.environ.get("ISOLATE_ADAPTER_HOST", "127.0.0.1")
PORT = int(os.environ.get("ISOLATE_ADAPTER_PORT", "2358"))
ISOLATE = os.environ.get("ISOLATE_BIN", "/usr/local/bin/isolate")
DEVICE_DIR = Path(os.environ.get("ISOLATE_DEVICE_DIR", ""))
BOX_ROOT = Path(os.environ.get("ISOLATE_BOX_ROOT", "/var/local/lib/isolate"))
QUOTA = os.environ.get("ISOLATE_QUOTA", "32768,256")
TOKEN = os.environ.get("JUDGE0_TOKEN", "")
MAX_BODY = 2 * 1024 * 1024
MAX_SOURCE = 32768
MAX_STDIN = 32768
MAX_BATCH = 20
MAX_OUTPUT = 256 * 1024
MAX_RETAINED_JOBS = 1000
MAX_RESULT_BYTES = 1024 * 1024
JOB_TTL_SECONDS = 600
DATABASE_URL = os.environ.get("DATABASE_URL", "")
DB_SCHEMA = os.environ.get("CODELEARN_DB_SCHEMA", "clab_recreated")
SLOTS = threading.BoundedSemaphore(4)
EXECUTOR = ThreadPoolExecutor(max_workers=4, thread_name_prefix="isolate-job")
ID_LOCK = threading.Lock()
ACTIVE_IDS: set[int] = set()


def b64(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def decode(value: object, limit: int) -> bytes:
    if not isinstance(value, str) or len(value) > limit * 2:
        raise ValueError("invalid base64 field")
    data = base64.b64decode(value, validate=True)
    if len(data) > limit:
        raise ValueError("field too large")
    return data


def read_limited(path: Path, limit: int = MAX_OUTPUT) -> bytes:
    try:
        with path.open("rb") as stream:
            return stream.read(limit + 1)[:limit]
    except FileNotFoundError:
        return b""


def meta_values(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    try:
        for line in path.read_text(errors="replace").splitlines():
            if ":" in line:
                key, value = line.split(":", 1)
                values[key.strip()] = value.strip()
    except FileNotFoundError:
        pass
    return values


def int_value(values: dict[str, str], key: str, default: int = 0) -> int:
    try:
        return int(values.get(key, str(default)))
    except (TypeError, ValueError):
        return default


def result(status: int, **fields: object) -> dict:
    return {"status_id": status, **fields}


def config_value(key: str, default: str) -> str:
    config = Path(os.environ.get("ISOLATE_CONFIG", "/usr/local/etc/isolate"))
    try:
        for line in config.read_text().splitlines():
            match = re.match(rf"\s*{re.escape(key)}\s*=\s*(.*?)\s*$", line)
            if match:
                return match.group(1)
    except OSError:
        pass
    return default


def config_int(key: str, default: int) -> int:
    config = Path(os.environ.get("ISOLATE_CONFIG", "/usr/local/etc/isolate"))
    try:
        for line in config.read_text().splitlines():
            match = re.match(rf"\s*{re.escape(key)}\s*=\s*(\d+)\s*$", line)
            if match:
                return int(match.group(1))
    except OSError:
        pass
    return default


NUM_BOXES = config_int("num_boxes", 1000)
LOCK_ROOT = Path(config_value("lock_root", "/run/isolate/locks"))
ROOT_UID = int(os.environ.get("ISOLATE_ROOT_UID", "0"))
ID_MIN = 100 if NUM_BOXES > 100 else 0
ID_MAX = NUM_BOXES - 1
NEXT_ID = ID_MIN


def cleanup_box(box_id: int) -> bool:
    try:
        cleaned = subprocess.run(
            [ISOLATE, "--cleanup", "--cg", f"--box-id={box_id}"],
            capture_output=True, timeout=10, check=False,
        )
        if cleaned.returncode != 0:
            print("isolate-cleanup-quarantined:", box_id, flush=True)
            return False
    except Exception as error:
        print("isolate-cleanup-quarantined:", box_id, type(error).__name__, flush=True)
        return False
    if (BOX_ROOT / str(box_id)).exists():
        print("isolate-cleanup-left-box-directory:", box_id, flush=True)
        return False
    lock_file = LOCK_ROOT / str(box_id)
    if lock_file.is_symlink() or lock_file.exists() and (not lock_file.is_file() or lock_file.stat().st_size != 0):
        print("isolate-cleanup-left-lock-record:", box_id, flush=True)
        return False
    with ID_LOCK:
        ACTIVE_IDS.discard(box_id)
    return True


def reconcile_boxes() -> None:
    """Remove stale box directories and cgroups before accepting requests."""
    if BOX_ROOT.is_symlink():
        raise RuntimeError("Isolate box_root must be a real directory")
    box_root_stat = BOX_ROOT.lstat()
    if not stat.S_ISDIR(box_root_stat.st_mode) or box_root_stat.st_uid != ROOT_UID or box_root_stat.st_mode & 0o022:
        raise RuntimeError("Isolate box_root must be root-owned and not group/world-writable")
    stale_ids: set[int] = set()
    for entry in BOX_ROOT.iterdir():
        if not re.fullmatch(r"[0-9]+", entry.name):
            raise RuntimeError("unexpected entry in Isolate box_root")
        box_id = int(entry.name)
        if not ID_MIN <= box_id <= ID_MAX or entry.is_symlink() or not entry.is_dir():
            raise RuntimeError("invalid stale Isolate box entry")
        stale_ids.add(box_id)

    # Isolate truncates its per-box lock record only after both box and cgroup
    # cleanup succeed. A non-empty lock with no box directory can therefore
    # identify a cgroup-only orphan left by an interrupted cleanup.
    if LOCK_ROOT.exists() or LOCK_ROOT.is_symlink():
        if LOCK_ROOT.is_symlink():
            raise RuntimeError("Isolate lock_root must be a real directory")
        lock_root_stat = LOCK_ROOT.lstat()
        if not stat.S_ISDIR(lock_root_stat.st_mode) or lock_root_stat.st_uid != ROOT_UID or lock_root_stat.st_mode & 0o022:
            raise RuntimeError("Isolate lock_root must be root-owned and not group/world-writable")
        for entry in LOCK_ROOT.iterdir():
            if not re.fullmatch(r"[0-9]+", entry.name):
                raise RuntimeError("unexpected entry in Isolate lock_root")
            box_id = int(entry.name)
            if entry.is_symlink() or not entry.is_file():
                raise RuntimeError("invalid Isolate lock record")
            lock_stat = entry.lstat()
            if lock_stat.st_uid != ROOT_UID or lock_stat.st_mode & 0o022:
                raise RuntimeError("Isolate lock record must be root-owned and not group/world-writable")
            if not lock_stat.st_size:
                continue  # Cleaned lock files are intentionally retained by Isolate.
            if not ID_MIN <= box_id <= ID_MAX:
                raise RuntimeError("invalid Isolate lock record")
            stale_ids.add(box_id)

    for box_id in sorted(stale_ids):
        if not cleanup_box(box_id):
            raise RuntimeError("stale Isolate box/cgroup cleanup failed")
        print("isolate-stale-box-reconciled:", box_id, flush=True)


def allocate_box() -> tuple[int, Path]:
    global NEXT_ID
    with ID_LOCK:
        box_id = None
        for _ in range(ID_MAX - ID_MIN + 1):
            candidate = NEXT_ID
            NEXT_ID = ID_MIN if NEXT_ID >= ID_MAX else NEXT_ID + 1
            if candidate not in ACTIVE_IDS:
                ACTIVE_IDS.add(candidate)
                box_id = candidate
                break
        if box_id is None:
            raise RuntimeError("no free Isolate box IDs")
    try:
        created = subprocess.run(
            [ISOLATE, "--init", "--cg", f"--box-id={box_id}", f"--quota={QUOTA}"],
            capture_output=True, text=True, timeout=10, check=False,
        )
    except Exception:
        # Init may have partially created a box. Keep the ID reserved unless
        # cleanup can positively confirm that it was removed.
        cleanup_box(box_id)
        raise
    if created.returncode != 0:
        cleanup_box(box_id)
        raise RuntimeError("Isolate box initialization failed: " + created.stderr[:200])
    box_root = Path(created.stdout.strip())
    if not box_root.is_absolute() or box_root.parent.resolve() != BOX_ROOT.resolve() or box_root.name != str(box_id):
        cleanup_box(box_id)
        raise RuntimeError("Isolate returned an invalid box path")
    return box_id, box_root


def execute(submission: dict) -> dict:
    if submission.get("language_id") != 50:
        return result(6, compile_output=b64(b"CI Isolate adapter supports C17 only"))
    try:
        source = decode(submission.get("source_code"), MAX_SOURCE)
        stdin = decode(submission.get("stdin", ""), MAX_STDIN)
    except (ValueError, TypeError):
        return result(6, compile_output=b64(b"Invalid or oversized base64 source/stdin"))
    if not source:
        return result(6, compile_output=b64(b"Empty source"))
    if submission.get("enable_network") not in (None, False):
        return result(13, message="Network access is not permitted")
    box_id: int | None = None
    box_root: Path | None = None
    meta_dir = Path(os.environ.get("ISOLATE_META_DIR", "/tmp"))
    compile_meta = meta_dir / f"isolate-{uuid.uuid4().hex}-compile.meta"
    run_meta = meta_dir / f"isolate-{uuid.uuid4().hex}-run.meta"
    try:
        meta_dir.mkdir(parents=True, exist_ok=True)
        box_id, box_root = allocate_box()
        box = box_root / "box"
        (box / "main.c").write_bytes(source)
        (box / "input.txt").write_bytes(stdin)

        dev_rule = f"--dir=/dev={DEVICE_DIR}:dev:norec"
        compile_command = [
            ISOLATE, "--run", "--cg", f"--box-id={box_id}", dev_rule,
            "--time=15", "--wall-time=25", "--mem=524288", "--cg-mem=524288",
            "--processes=16", "--fsize=65536", f"--meta={compile_meta}",
            "--stdout=/box/compile.stdout", "--stderr=/box/compile.stderr",
            "--env=PATH=/usr/bin:/bin", "--env=HOME=/tmp", "--",
            "/usr/bin/gcc", "-std=c17", "-O0", "-Wall", "-Wextra", "-o", "prog", "main.c",
        ]
        try:
            compiled = subprocess.run(compile_command, capture_output=True, timeout=30, check=False)
        except subprocess.TimeoutExpired:
            return result(5, compile_output=b64(b"Compilation timed out"), time="30", memory=0)
        cm = meta_values(compile_meta)
        print("isolate-compile-meta:", compiled.returncode, json.dumps(cm, sort_keys=True), flush=True)
        if cm.get("status") == "TO":
            return result(5, compile_output=b64(read_limited(box / "compile.stderr", 64 * 1024)), time=cm.get("time", "15"), memory=int_value(cm, "cg-mem") * 1024)
        if cm.get("cg-oom-killed") == "1":
            return result(11, compile_output=b64(read_limited(box / "compile.stderr", 64 * 1024)), message="Compiler memory limit exceeded")
        if cm.get("status") == "XX" or "exitcode" not in cm:
            return result(13, compile_output=b64(compiled.stdout + compiled.stderr), message="Isolate compile failure")
        if int_value(cm, "exitcode", 0) != 0:
            compile_output = read_limited(box / "compile.stdout", 64 * 1024) + read_limited(box / "compile.stderr", 64 * 1024)
            return result(6, compile_output=b64(compile_output), exit_code=int_value(cm, "exitcode"), time=cm.get("time", "0"), memory=int_value(cm, "cg-mem") * 1024)

        run_command = [
            ISOLATE, "--run", "--cg", f"--box-id={box_id}", dev_rule,
            # RLIMIT_AS must exceed the cgroup resident-memory cap; otherwise
            # malloc(256 MiB) fails cleanly before memory.max can OOM-kill it.
            "--time=2", "--wall-time=5", "--mem=524288", "--cg-mem=131072",
            "--processes=16", "--stack=32768", "--fsize=256", f"--meta={run_meta}",
            "--stdin=/box/input.txt", "--stdout=/box/stdout.txt", "--stderr=/box/stderr.txt",
            "--env=PATH=/usr/bin:/bin", "--env=HOME=/tmp", "--", "./prog",
        ]
        try:
            executed = subprocess.run(run_command, capture_output=True, timeout=8, check=False)
        except subprocess.TimeoutExpired:
            return result(5, stdout="", stderr="", time="8", memory=0)
        values = meta_values(run_meta)
        print("isolate-run-meta:", executed.returncode, json.dumps(values, sort_keys=True), flush=True)
        if not values or values.get("status") == "XX":
            return result(13, stdout="", stderr="", message="Isolate execution failure")
        stdout = read_limited(box / "stdout.txt")
        stderr = read_limited(box / "stderr.txt")
        if values.get("cg-oom-killed") == "1":
            status_id = 11
            stderr = b"Memory Limit Exceeded"
        elif values.get("exitsig") == "25":
            status_id = 8
            stderr = b"Output Limit Exceeded"
        elif values.get("status") == "TO":
            status_id = 5
        elif values.get("status") == "RE" and int_value(values, "exitcode", 0) != 0:
            status_id = 11
        elif values.get("status") == "SG":
            status_id = 11
        elif int_value(values, "exitcode", 0) == 0 and values.get("status") in (None, ""):
            status_id = 3
        else:
            status_id = 12
        memory = int_value(values, "cg-mem", int_value(values, "max-rss")) * 1024
        return result(
            status_id, stdout=b64(stdout), stderr=b64(stderr),
            exit_code=int_value(values, "exitcode", executed.returncode),
            time=values.get("time", "0"), memory=memory,
            message=values.get("message", ""),
        )
    except Exception as error:  # CI evidence records type only; do not leak host paths.
        print("isolate-adapter-exception:", type(error).__name__, flush=True)
        return result(13, message=type(error).__name__)
    finally:
        if box_id is not None:
            cleanup_box(box_id)
        if os.environ.get("ISOLATE_KEEP_META") != "1":
            for path in (compile_meta, run_meta):
                try:
                    path.unlink()
                except OSError:
                    pass


def job_table() -> str:
    if not re.fullmatch(r"[a-z_][a-z0-9_]{0,62}", DB_SCHEMA):
        raise RuntimeError("invalid PostgreSQL schema identifier")
    return f'"{DB_SCHEMA}"."runner_submissions"'


@contextmanager
def job_db():
    if not DATABASE_URL.startswith(("postgres://", "postgresql://")):
        raise RuntimeError("DATABASE_URL must identify the shared PostgreSQL database")
    connection = psycopg.connect(DATABASE_URL, connect_timeout=5)
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def status_payload(job: dict) -> dict:
    status = {key: value for key, value in job.items() if not key.startswith("_")}
    encoded = json.dumps(status, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    if len(encoded) > MAX_RESULT_BYTES:
        return result(13, message="RUNNER_RESULT_TOO_LARGE")
    return status


def persist_job(token: str, job: dict) -> None:
    status = status_payload(job)
    created_at = datetime.fromtimestamp(float(job.get("_created_at", time.time())), tz=timezone.utc)
    with job_db() as connection:
        connection.execute(
            f"INSERT INTO {job_table()} AS current(token,status,created_at,updated_at) VALUES(%s,%s::jsonb,%s,now()) "
            "ON CONFLICT(token) DO UPDATE SET status=EXCLUDED.status,updated_at=now() "
            "WHERE current.status->>'status_id' IN ('1','2')",
            (token, json.dumps(status, separators=(",", ":")), created_at),
        )


def delete_job(token: str) -> None:
    with job_db() as connection:
        connection.execute(f"DELETE FROM {job_table()} WHERE token=%s", (token,))


def prune_jobs(connection=None) -> None:
    if connection is None:
        with job_db() as connection:
            prune_jobs(connection)
        return
    connection.execute(
        f"UPDATE {job_table()} SET status=jsonb_build_object('status_id',13,'message','RUNNER_JOB_LEASE_EXPIRED'), "
        "updated_at=now() WHERE status->>'status_id' IN ('1','2') "
        "AND updated_at <= now() - (%s * interval '1 second')",
        (JOB_TTL_SECONDS,),
    )
    connection.execute(
        f"DELETE FROM {job_table()} WHERE updated_at <= now() - (%s * interval '1 second') "
        "AND status->>'status_id' NOT IN ('1','2')",
        (JOB_TTL_SECONDS,),
    )


def restore_jobs() -> None:
    """Fail closed for work interrupted by adapter restart; keep completed results in PostgreSQL."""
    with job_db() as connection:
        table = job_table()
        exists = connection.execute("SELECT to_regclass(%s)", (f"{DB_SCHEMA}.runner_submissions",)).fetchone()[0]
        if exists is None:
            raise RuntimeError("PostgreSQL runner_submissions migration is missing")
        connection.execute(
            f"UPDATE {table} SET status=jsonb_build_object('status_id',13,'message','RUNNER_RESTARTED_OUTCOME_UNKNOWN'), "
            "updated_at=now() WHERE status->>'status_id' IN ('1','2')",
        )
        prune_jobs(connection)


def process_batch(items: list[tuple[str, dict]]) -> None:
    for token, submission in items:
        created_at = time.time()
        try:
            with job_db() as connection:
                row = connection.execute(
                    f"UPDATE {job_table()} SET status=%s::jsonb,updated_at=now() WHERE token=%s RETURNING created_at",
                    (json.dumps({"status_id": 2}), token),
                ).fetchone()
                if row is not None:
                    created_at = row[0].timestamp()
            try:
                value = execute(submission)
            except Exception as error:
                print("isolate-adapter-job-exception:", type(error).__name__, flush=True)
                value = result(13, message=type(error).__name__)
            persist_job(token, {**value, "_created_at": created_at})
            print("isolate-adapter-job:", value.get("status_id"), value.get("exit_code"), value.get("message", ""), flush=True)
        except Exception as error:
            print("isolate-adapter-state-exception:", type(error).__name__, flush=True)
            try:
                persist_job(token, result(13, message="JOB_STATE_PERSISTENCE_FAILED") | {"_created_at": created_at})
            except Exception:
                pass
    SLOTS.release()


def schedule(items: list[dict]) -> list[str] | None:
    if not SLOTS.acquire(blocking=False):
        return None
    tokens = [str(uuid.uuid4()) for _ in items]
    now = time.time()
    inserted = False
    try:
        with job_db() as connection:
            connection.execute("SELECT pg_advisory_xact_lock(112607)")
            prune_jobs(connection)
            retained = connection.execute(
                f"SELECT count(*) FROM {job_table()}"
            ).fetchone()[0]
            if retained + len(tokens) > MAX_RETAINED_JOBS:
                SLOTS.release()
                return None
            for token in tokens:
                connection.execute(
                    f"INSERT INTO {job_table()}(token,status,created_at,updated_at) VALUES(%s,%s::jsonb,now(),now())",
                    (token, json.dumps({"status_id": 1})),
                )
        inserted = True
        EXECUTOR.submit(process_batch, list(zip(tokens, items)))
    except Exception:
        if inserted:
            try:
                with job_db() as connection:
                    connection.execute(
                        f"UPDATE {job_table()} SET status=%s::jsonb,updated_at=now() "
                        "WHERE token = ANY(%s) AND status->>'status_id'='1'",
                        (json.dumps(result(13, message="JOB_DISPATCH_FAILED")), tokens),
                    )
            except Exception as error:
                print("isolate-adapter-dispatch-failure-state:", type(error).__name__, flush=True)
        SLOTS.release()
        raise
    return tokens


class Handler(BaseHTTPRequestHandler):
    server_version = "CodeLearn-Isolate-CI/1"

    def log_message(self, fmt: str, *args: object) -> None:
        print("isolate-adapter:", fmt % args, flush=True)

    def send_json(self, status: int, payload: object) -> None:
        raw = json.dumps(payload, separators=(",", ":")).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def authorized(self) -> bool:
        supplied = self.headers.get("X-Auth-Token", "").encode("utf-8")
        return hmac.compare_digest(supplied, TOKEN.encode("utf-8"))

    def read_json(self) -> dict:
        size = int(self.headers.get("Content-Length", "0"))
        if size < 1 or size > MAX_BODY:
            raise ValueError("invalid request size")
        value = json.loads(self.rfile.read(size))
        if not isinstance(value, dict):
            raise ValueError("object required")
        return value

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/health":
            self.send_json(200, {"ok": True, "sandbox": "isolate-2.7-cgroup-v2"})
            return
        if not self.authorized():
            self.send_json(401, {"error": "unauthorized"})
            return
        if parsed.path == "/submissions/batch":
            tokens = parse_qs(parsed.query).get("tokens", [""])[0].split(",")
            if not tokens or len(tokens) > MAX_BATCH or any(not re.fullmatch(r"[0-9a-f-]{36}", token) for token in tokens):
                self.send_json(404, {"error": "submission not found"})
                return
            with job_db() as connection:
                stored = connection.execute(
                    f"SELECT token,status FROM {job_table()} WHERE token = ANY(%s)", (tokens,)
                ).fetchall()
            by_token = {token: status for token, status in stored}
            if len(by_token) != len(tokens):
                self.send_json(404, {"error": "submission not found"})
                return
            self.send_json(200, {"submissions": [{"token": token, **by_token[token]} for token in tokens]})
            return
        self.send_json(404, {"error": "not found"})

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        if not self.authorized():
            self.send_json(401, {"error": "unauthorized"})
            return
        try:
            body = self.read_json()
            if path == "/submissions":
                tokens = schedule([body])
                if tokens is None:
                    self.send_json(429, {"error": "runner concurrency limit reached"})
                    return
                self.send_json(201, {"token": tokens[0]})
                return
            if path == "/submissions/batch":
                submissions = body.get("submissions")
                if not isinstance(submissions, list) or not 1 <= len(submissions) <= MAX_BATCH or any(not isinstance(x, dict) for x in submissions):
                    self.send_json(400, {"error": "invalid batch"})
                    return
                tokens = schedule(submissions)
                if tokens is None:
                    self.send_json(429, {"error": "runner concurrency limit reached"})
                    return
                self.send_json(201, [{"token": token} for token in tokens])
                return
            self.send_json(404, {"error": "not found"})
        except (ValueError, json.JSONDecodeError):
            self.send_json(400, {"error": "invalid JSON"})
        except Exception as error:
            print("isolate-adapter-http-error:", type(error).__name__, flush=True)
            self.send_json(500, {"error": "runner failed"})


if __name__ == "__main__":
    if len(TOKEN) < 24:
        raise SystemExit("JUDGE0_TOKEN must contain at least 24 characters")
    if not DATABASE_URL.startswith(("postgres://", "postgresql://")):
        raise SystemExit("DATABASE_URL must point to the shared PostgreSQL database")
    if not re.fullmatch(r"[a-z_][a-z0-9_]{0,62}", DB_SCHEMA):
        raise SystemExit("invalid PostgreSQL schema identifier")
    if os.getuid() == 0 or os.geteuid() != os.getuid():
        raise SystemExit("The HTTP adapter must run as an unprivileged user")
    isolate_group = grp.getgrnam("isolate").gr_gid
    if os.getgid() != isolate_group:
        raise SystemExit("The HTTP adapter must run with the isolate group")
    if any(group != isolate_group for group in os.getgroups()):
        raise SystemExit("The HTTP adapter inherited a group outside its isolate group")
    try:
        bind_address = ip_address(HOST)
    except ValueError as error:
        raise SystemExit("ISOLATE_ADAPTER_HOST must be a literal IP address") from error
    if bind_address.is_unspecified or not (bind_address.is_loopback or bind_address.is_private):
        raise SystemExit("The HTTP adapter may bind only loopback or a private address")
    isolate_path = Path(ISOLATE)
    if isolate_path.is_symlink():
        raise SystemExit("Isolate executable must not be a symlink")
    isolate_stat = isolate_path.stat()
    if not isolate_path.is_file() or not (isolate_stat.st_mode & stat.S_ISUID) or isolate_stat.st_uid != 0 or isolate_stat.st_gid != isolate_group or not (isolate_stat.st_mode & stat.S_IXGRP):
        raise SystemExit("Isolate must be root:isolate-owned, setuid, and executable by the isolate group")
    if not DEVICE_DIR.is_dir() or not BOX_ROOT.is_dir():
        raise SystemExit("Minimal device directory or box_root missing")
    if NUM_BOXES < 1 or ID_MIN > ID_MAX:
        raise SystemExit("Isolate num_boxes does not leave an available adapter box ID")
    if not re.fullmatch(r"[0-9]+,[0-9]+", QUOTA):
        raise SystemExit("invalid quota configuration")
    if not 1 <= PORT <= 65535:
        raise SystemExit("invalid adapter port")
    reconcile_boxes()
    restore_jobs()
    print(f"CI-only Isolate Judge0 adapter listening on {HOST}:{PORT}", flush=True)
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    server.daemon_threads = True
    server.serve_forever()
