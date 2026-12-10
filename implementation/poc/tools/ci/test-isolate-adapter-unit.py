#!/usr/bin/env python3
"""Small stdlib-only tests for the CI Isolate adapter's failure boundaries."""
from __future__ import annotations

import importlib.util
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

adapter_path = Path(__file__).with_name("judge0-isolate-adapter.py")
spec = importlib.util.spec_from_file_location("judge0_isolate_adapter", adapter_path)
assert spec and spec.loader
adapter = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = adapter
spec.loader.exec_module(adapter)


class AdapterStateTests(unittest.TestCase):
    def setUp(self) -> None:
        with adapter.JOBS_LOCK:
            adapter.JOBS.clear()
        with adapter.ID_LOCK:
            adapter.ACTIVE_IDS.clear()

    def test_cleanup_failure_quarantines_box_id(self) -> None:
        adapter.ACTIVE_IDS.add(321)
        with patch.object(adapter.subprocess, "run", return_value=SimpleNamespace(returncode=1)):
            self.assertFalse(adapter.cleanup_box(321))
        self.assertIn(321, adapter.ACTIVE_IDS)

    def test_cleanup_success_releases_box_id(self) -> None:
        adapter.ACTIVE_IDS.add(322)
        with patch.object(adapter.subprocess, "run", return_value=SimpleNamespace(returncode=0)):
            self.assertTrue(adapter.cleanup_box(322))
        self.assertNotIn(322, adapter.ACTIVE_IDS)

    def test_prune_removes_only_expired_completed_jobs(self) -> None:
        adapter.JOBS.update({
            "done-old": {"status_id": 3, "_created_at": 100.0},
            "queued-old": {"status_id": 1, "_created_at": 100.0},
            "running-old": {"status_id": 2, "_created_at": 100.0},
            "done-new": {"status_id": 3, "_created_at": 900.0},
        })
        adapter.prune_jobs(700.0)
        self.assertNotIn("done-old", adapter.JOBS)
        self.assertIn("queued-old", adapter.JOBS)
        self.assertIn("running-old", adapter.JOBS)
        self.assertIn("done-new", adapter.JOBS)

    def test_schedule_releases_slot_when_retained_job_cap_is_full(self) -> None:
        adapter.JOBS["active"] = {"status_id": 1, "_created_at": 100.0}
        with patch.object(adapter, "MAX_RETAINED_JOBS", 1):
            self.assertIsNone(adapter.schedule([{}]))
        self.assertTrue(adapter.SLOTS.acquire(blocking=False))
        adapter.SLOTS.release()

    def test_unexpected_item_exception_does_not_strand_batch(self) -> None:
        adapter.JOBS.update({
            "first": {"status_id": 1, "_created_at": 10.0},
            "second": {"status_id": 1, "_created_at": 10.0},
        })
        self.assertTrue(adapter.SLOTS.acquire(blocking=False))
        with patch.object(adapter, "execute", side_effect=[RuntimeError("synthetic"), {"status_id": 3, "exit_code": 0}]):
            adapter.process_batch([("first", {}), ("second", {})])
        self.assertEqual(adapter.JOBS["first"]["status_id"], 13)
        self.assertEqual(adapter.JOBS["second"]["status_id"], 3)
        self.assertTrue(adapter.SLOTS.acquire(blocking=False))
        adapter.SLOTS.release()


if __name__ == "__main__":
    unittest.main(verbosity=2)
