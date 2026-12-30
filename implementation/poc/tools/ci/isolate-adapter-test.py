#!/usr/bin/env python3
"""Black-box contract tests for the CI-only Isolate Judge0 adapter."""
from __future__ import annotations

import base64
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

BASE = os.environ.get("ISOLATE_ADAPTER_URL", "http://127.0.0.1:2358")
TOKEN = os.environ.get("JUDGE0_TOKEN", "")
EVIDENCE = Path(os.environ.get("ISOLATE_ADAPTER_EVIDENCE", "/tmp/isolate-adapter-results.json"))


def b64(text: str) -> str:
    return base64.b64encode(text.encode()).decode()


def request(path: str, payload: dict | None = None, auth: bool = True) -> dict | list:
    data = None if payload is None else json.dumps(payload).encode()
    headers = {"Content-Type": "application/json"}
    if auth and TOKEN:
        headers["X-Auth-Token"] = TOKEN
    req = urllib.request.Request(BASE + path, data=data, headers=headers, method="GET" if payload is None else "POST")
    with urllib.request.urlopen(req, timeout=12) as response:
        return json.loads(response.read())


def submission(source: str, stdin: str = "") -> dict:
    return {"language_id": 50, "source_code": b64(source), "stdin": b64(stdin), "cpu_time_limit": 2, "wall_time_limit": 5, "memory_limit": 131072, "max_file_size": 256, "enable_network": False}


def fetch(token: str) -> dict:
    query = urllib.parse.urlencode({"tokens": token, "base64_encoded": "true", "fields": "token,status_id,stdout,stderr,compile_output,exit_code,time,memory"})
    deadline = time.monotonic() + 30
    while time.monotonic() < deadline:
        data = request("/submissions/batch?" + query)
        assert isinstance(data, dict) and len(data.get("submissions", [])) == 1
        row = data["submissions"][0]
        if row.get("status_id") not in (1, 2):
            return row
        time.sleep(0.05)
    raise TimeoutError("Isolate submission did not finish within 30 seconds")


def main() -> None:
    checks: list[str] = []
    health = request("/health", auth=False)
    assert health.get("sandbox") == "isolate-2.7-cgroup-v2"
    checks.append("health")
    try:
        request("/submissions", submission("int main(void){return 0;}"), auth=False)
        raise AssertionError("missing auth token was accepted")
    except urllib.error.HTTPError as error:
        assert error.code == 401
    checks.append("auth-required")

    if "--verify-restored" in os.sys.argv[1:]:
        token = os.environ.get("ISOLATE_ADAPTER_EXPECT_RESTORED_TOKEN", "")
        assert token, "missing expected durable token"
        row = fetch(token)
        assert row["status_id"] == 3 and base64.b64decode(row["stdout"]) == b"alpha\n"
        checks.append("completed-result-survives-adapter-restart")
        evidence = {"result": "PASS", "checks": checks, "count": len(checks), "token": token}
        EVIDENCE.parent.mkdir(parents=True, exist_ok=True)
        EVIDENCE.write_text(json.dumps(evidence, indent=2) + "\n")
        print(json.dumps(evidence, sort_keys=True), flush=True)
        return

    echo_source = '#include <stdio.h>\nint main(void){char b[128]; if(!fgets(b,sizeof b,stdin)) return 2; fputs(b,stdout); return 0;}\n'
    created = request("/submissions?base64_encoded=true&wait=false", submission(echo_source, "alpha\n"))
    row = fetch(created["token"])
    print("single-result:", json.dumps({"status_id": row.get("status_id"), "exit_code": row.get("exit_code"), "stdout": base64.b64decode(row.get("stdout", "")).decode(errors="replace"), "stderr": base64.b64decode(row.get("stderr", "")).decode(errors="replace"), "message": row.get("message", "")}), flush=True)
    assert row["status_id"] == 3 and base64.b64decode(row["stdout"]) == b"alpha\n"
    checks.append("single-accepted-stdin-stdout")

    batch = request("/submissions/batch?base64_encoded=true", {"submissions": [submission(echo_source, "one\n"), submission(echo_source, "two\n")]})
    assert isinstance(batch, list) and len(batch) == 2
    rows = [fetch(item["token"]) for item in batch]
    assert [base64.b64decode(x["stdout"]) for x in rows] == [b"one\n", b"two\n"]
    assert all(x["status_id"] == 3 for x in rows)
    checks.append("batch-order-and-isolation")

    bad = request("/submissions", submission("int main(void) { syntax error }"))
    compile_row = fetch(bad["token"])
    assert compile_row["status_id"] == 6 and compile_row.get("compile_output")
    checks.append("compile-error-mapping")

    runtime = request("/submissions", submission("int main(void){return 7;}"))
    runtime_row = fetch(runtime["token"])
    assert runtime_row["status_id"] == 11 and runtime_row.get("exit_code") == 7
    checks.append("runtime-error-mapping")

    timeout = request("/submissions", submission("int main(void){for(;;){} return 0;}"))
    timeout_row = fetch(timeout["token"])
    assert timeout_row["status_id"] == 5
    checks.append("cpu-timeout-mapping")

    output = request("/submissions", submission("#include <stdio.h>\nint main(void){for(;;) putchar('x');}\n"))
    output_row = fetch(output["token"])
    assert output_row["status_id"] == 8
    checks.append("output-limit-mapping")

    evidence = {"result": "PASS", "checks": checks, "count": len(checks), "durabilityToken": created["token"]}
    EVIDENCE.parent.mkdir(parents=True, exist_ok=True)
    EVIDENCE.write_text(json.dumps(evidence, indent=2) + "\n")
    print(json.dumps(evidence, sort_keys=True), flush=True)


if __name__ == "__main__":
    main()
