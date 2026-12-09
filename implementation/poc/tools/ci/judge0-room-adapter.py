#!/usr/bin/env python3
"""CI-only Judge0 HTTP contract adapter backed by the Room cgroup-v2 sandbox.

This is not a production judge and must never be exposed outside an ephemeral CI job.
It executes C submissions in a fresh Room box with namespaces, seccomp, cgroup limits,
a private network namespace, and a quota-backed filesystem.
"""
from __future__ import annotations

import base64
import json
import os
import re
import subprocess
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

HOST = "0.0.0.0"
PORT = 2358
ROOM = "/usr/local/bin/room"
MAX_BODY = 2 * 1024 * 1024
MAX_BATCH = 20
JOBS: dict[str, dict] = {}


def b64(value: bytes) -> str:
    return base64.b64encode(value).decode("ascii")


def decode(value: object) -> bytes:
    if not isinstance(value, str) or len(value) > MAX_BODY * 2:
        raise ValueError("invalid base64 field")
    return base64.b64decode(value, validate=True)


def meta_values(path: Path) -> dict[str, str]:
    if not path.is_file():
        return {}
    values: dict[str, str] = {}
    for line in path.read_text(errors="replace").splitlines():
        if ":" in line:
            key, value = line.split(":", 1)
            values[key.strip()] = value.strip()
    return values


def execute(submission: dict) -> dict:
    if submission.get("language_id") != 50:
        return {"status_id": 6, "compile_output": b64(b"CI runner supports C17 only")}
    try:
        source = decode(submission.get("source_code"))
        stdin = decode(submission.get("stdin", ""))
    except (ValueError, TypeError):
        return {"status_id": 6, "compile_output": b64(b"Invalid base64 source or stdin")}
    if not source or len(source) > 32768 or len(stdin) > 32768:
        return {"status_id": 6, "compile_output": b64(b"Source or stdin outside CI fixture limits")}

    created = subprocess.run(
        [ROOM, "--init", "-b", "auto", "--quota=32768,256"],
        capture_output=True, text=True, timeout=10, check=True,
    )
    box_root = Path(created.stdout.strip())
    match = re.search(r"/([0-9]+)$", str(box_root))
    if not match:
        subprocess.run([ROOM, "--cleanup", "-b", "auto"], capture_output=True, timeout=10)
        return {"status_id": 13}
    box_id = match.group(1)
    box = box_root / "box"
    meta = box_root / "run.meta"
    try:
        (box / "main.c").write_bytes(source)
        (box / "input.txt").write_bytes(stdin)
        compile_result = subprocess.run(
            [
                ROOM, "--run", "-b", box_id, "--cg-mem=524288",
                "-t", "15", "-w", "25", "-p16", "-f65536",
                "-E", "PATH=/usr/bin:/bin", "--",
                "/usr/bin/gcc", "-std=c17", "-O0", "-Wall", "-Wextra",
                "-o", "prog", "main.c",
            ],
            cwd=box_root, capture_output=True, timeout=30,
        )
        if compile_result.returncode != 0:
            return {
                "status_id": 6,
                "compile_output": b64(compile_result.stdout + compile_result.stderr),
                "exit_code": compile_result.returncode,
                "time": "0",
                "memory": 0,
            }

        run_result = subprocess.run(
            [
                ROOM, "--run", "-b", box_id, "--cg-mem=131072",
                "-t", "2", "-x", "0.5", "-w", "5", "-p16",
                "-k32768", "-f256", "-i", "input.txt",
                "-o", "stdout.txt", "-r", "stderr.txt",
                "-M", "run.meta", "--", "./prog",
            ],
            cwd=box_root, capture_output=True, timeout=8,
        )
        values = meta_values(meta)
        stdout = (box / "stdout.txt").read_bytes() if (box / "stdout.txt").is_file() else b""
        stderr = (box / "stderr.txt").read_bytes() if (box / "stderr.txt").is_file() else run_result.stderr
        status = values.get("status")
        message = values.get("message", "")
        exit_signal = values.get("exitsig")
        oom_killed = values.get("cg-oom-killed") == "1"
        print("room-result:", json.dumps({"status": status, "message": message, "exit_signal": exit_signal, "oom_killed": oom_killed, "exit_code": values.get("exitcode"), "time": values.get("time"), "memory_kb": values.get("cg-mem"), "run_returncode": run_result.returncode}), flush=True)
        if oom_killed:
            # Judge0 CE exposes this as a runtime error; keep the reason explicit for CI assertions.
            status_id = 11
            stderr = b64(b"Memory Limit Exceeded")
        elif exit_signal == "25":  # SIGXFSZ from Room's RLIMIT_FSIZE output cap.
            status_id = 8
            stderr = b64(b"Output Limit Exceeded")
        elif status == "TO" or "timed out" in message.lower() or "time limit" in message.lower():
            status_id = 5
        elif run_result.returncode == 0 and status is None:
            status_id = 3
        elif status == "XX":
            status_id = 13
        else:
            status_id = 11
        return {
            "status_id": status_id,
            "stdout": b64(stdout),
            "stderr": b64(stderr),
            "exit_code": int(values.get("exitcode", run_result.returncode)),
            "time": values.get("time", "0"),
            "memory": int(float(values.get("cg-mem", "0")) * 1024),
        }
    except subprocess.TimeoutExpired:
        return {"status_id": 5, "stdout": "", "stderr": "", "time": "8", "memory": 0}
    except Exception as error:
        print("room-exception:", type(error).__name__, repr(error), flush=True)
        return {"status_id": 13, "message": type(error).__name__}
    finally:
        subprocess.run([ROOM, "--cleanup", "-b", box_id], capture_output=True, timeout=10)


class Handler(BaseHTTPRequestHandler):
    server_version = "CodeLearn-CI-Runner/1"

    def log_message(self, fmt: str, *args: object) -> None:
        print("runner:", fmt % args, flush=True)

    def send_json(self, status: int, payload: object) -> None:
        raw = json.dumps(payload, separators=(",", ":")).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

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
            self.send_json(200, {"ok": True, "sandbox": "room-cgroup-v2"})
            return
        if parsed.path == "/submissions/batch":
            tokens = parse_qs(parsed.query).get("tokens", [""])[0].split(",")
            if not tokens or len(tokens) > MAX_BATCH or any(token not in JOBS for token in tokens):
                self.send_json(404, {"error": "submission not found"})
                return
            self.send_json(200, {"submissions": [{"token": token, **JOBS[token]} for token in tokens]})
            return
        self.send_json(404, {"error": "not found"})

    def do_POST(self) -> None:
        parsed = urlparse(self.path).path
        try:
            body = self.read_json()
            if parsed == "/submissions":
                token = str(uuid.uuid4())
                JOBS[token] = execute(body)
                self.send_json(201, {"token": token})
                return
            if parsed == "/submissions/batch":
                submissions = body.get("submissions")
                if not isinstance(submissions, list) or not 1 <= len(submissions) <= MAX_BATCH:
                    self.send_json(400, {"error": "invalid batch"})
                    return
                results = []
                for submission in submissions:
                    if not isinstance(submission, dict):
                        self.send_json(400, {"error": "invalid submission"})
                        return
                    token = str(uuid.uuid4())
                    JOBS[token] = execute(submission)
                    results.append({"token": token})
                self.send_json(201, results)
                return
            self.send_json(404, {"error": "not found"})
        except (ValueError, json.JSONDecodeError):
            self.send_json(400, {"error": "invalid JSON"})
        except Exception as error:
            print("runner error:", type(error).__name__, flush=True)
            self.send_json(500, {"error": "runner failed"})


if __name__ == "__main__":
    if not Path(ROOM).is_file():
        raise SystemExit("Room binary missing")
    print(f"CI-only Room Judge0 adapter listening on {HOST}:{PORT}", flush=True)
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()