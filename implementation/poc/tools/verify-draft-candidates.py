#!/usr/bin/env python3
"""Compile draft C17 references with the CI host GCC and verify every authored test.

Evidence intentionally records candidate/test identifiers only, never testcase IO.
"""
from __future__ import annotations

import json
import os
import platform
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "content/drafts/2026-12-07-seed-candidates.json"
EVIDENCE = Path(os.environ.get("CODELEARN_EVIDENCE_PATH", str(ROOT / "evidence/draft-candidate-gcc-verification.json")))
FLAGS = ["-std=c17", "-Wall", "-Wextra", "-Werror", "-pedantic", "-O2"]


def main() -> None:
    compiler = os.environ.get("CODELEARN_GCC_BIN") or shutil.which("gcc")
    if not compiler or not Path(compiler).is_file():
        raise SystemExit("GCC is required for exact runner-profile draft verification")
    version = subprocess.run(
        [compiler, "--version"], check=True, capture_output=True, text=True, timeout=5
    ).stdout.splitlines()[0]
    expected_version = os.environ.get("CODELEARN_EXPECT_GCC_VERSION")
    if expected_version and expected_version not in version:
        raise SystemExit(f"Expected GCC {expected_version}, got: {version}")
    candidates = json.loads(SOURCE.read_text(encoding="utf-8"))
    expected_ids = {"bt-0085", "bt-0089"}
    actual_ids = {item["public"]["id"] for item in candidates}
    if actual_ids != expected_ids or len(candidates) != len(expected_ids):
        raise SystemExit(f"Unexpected draft candidate IDs: {sorted(actual_ids)}")
    results = []

    for item in candidates:
        public = item["public"]
        private = item["private"]
        candidate_id = public["id"]
        tests = private["tests"]
        if len(tests) != 12:
            raise SystemExit(f"{candidate_id}: expected 12 testcases, got {len(tests)}")

        with tempfile.TemporaryDirectory(prefix=f"codelearn-{candidate_id}-") as tmp:
            work = Path(tmp)
            source = work / "main.c"
            executable = work / "reference"
            source.write_text(private["referenceSolution"], encoding="utf-8")
            built = subprocess.run(
                [compiler, *FLAGS, str(source), "-o", str(executable)],
                cwd=work, capture_output=True, text=True, timeout=15,
            )
            if built.returncode:
                raise SystemExit(f"{candidate_id}: GCC compile failed: {built.stderr[-2000:]}")

            for test in tests:
                test_id = test["id"]
                result = subprocess.run(
                    [str(executable)],
                    cwd=work,
                    input=test["input"].encode("utf-8"),
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    timeout=2,
                    check=False,
                )
                expected = test["output"].encode("utf-8")
                if result.returncode != 0:
                    raise SystemExit(f"{candidate_id}/{test_id}: exit={result.returncode}")
                if result.stdout != expected:
                    raise SystemExit(f"{candidate_id}/{test_id}: exact stdout mismatch")
            results.append({"id": candidate_id, "test_count": len(tests), "status": "PASS"})

    report = {
        "status": "PASS",
        "architecture": platform.machine(),
        "compiler": version,
        "compiler_path": str(compiler),
        "expected_gcc_version": expected_version,
        "flags": FLAGS,
        "candidates": results,
        "testcase_io_included": False,
    }
    EVIDENCE.parent.mkdir(parents=True, exist_ok=True)
    EVIDENCE.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
