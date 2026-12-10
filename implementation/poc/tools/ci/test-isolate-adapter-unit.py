#!/usr/bin/env python3
"""Small stdlib-only tests for the CI Isolate adapter's failure boundaries."""
from __future__ import annotations

import importlib.util
import os
import sys
import tempfile
import time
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
        self.temp_dir = tempfile.TemporaryDirectory(prefix="codelearn-adapter-test-")
        self.db_patch = patch.object(adapter, "JOB_DB", Path(self.temp_dir.name) / "jobs.sqlite3")
        self.db_patch.start()
        self.lock_root = Path(self.temp_dir.name) / "locks"
        self.lock_root.mkdir()
        self.lock_patch = patch.object(adapter, "LOCK_ROOT", self.lock_root)
        self.lock_patch.start()
        self.root_uid_patch = patch.object(adapter, "ROOT_UID", os.geteuid())
        self.root_uid_patch.start()
        with adapter.JOBS_LOCK:
            adapter.JOBS.clear()
        with adapter.ID_LOCK:
            adapter.ACTIVE_IDS.clear()

    def tearDown(self) -> None:
        self.root_uid_patch.stop()
        self.lock_patch.stop()
        self.db_patch.stop()
        self.temp_dir.cleanup()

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

    def test_cleanup_does_not_release_id_if_box_directory_remains(self) -> None:
        box_root = Path(self.temp_dir.name) / "boxes"
        box_root.mkdir()
        (box_root / "323").mkdir()
        adapter.ACTIVE_IDS.add(323)
        with patch.object(adapter, "BOX_ROOT", box_root), patch.object(adapter.subprocess, "run", return_value=SimpleNamespace(returncode=0)):
            self.assertFalse(adapter.cleanup_box(323))
        self.assertIn(323, adapter.ACTIVE_IDS)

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

    def test_completed_job_survives_adapter_restart(self) -> None:
        adapter.JOBS["completed-token"] = {
            "status_id": 3, "stdout": "YWJj", "exit_code": 0, "_created_at": time.time(),
        }
        adapter.persist_job("completed-token", adapter.JOBS["completed-token"])
        adapter.JOBS.clear()
        adapter.restore_jobs()
        self.assertEqual(adapter.JOBS["completed-token"]["status_id"], 3)
        self.assertEqual(adapter.JOBS["completed-token"]["stdout"], "YWJj")
        self.assertGreater(adapter.JOBS["completed-token"]["_created_at"], 0)
        self.assertEqual(adapter.JOB_DB.stat().st_mode & 0o777, 0o600)

    def test_interrupted_jobs_fail_closed_after_adapter_restart(self) -> None:
        for token, status_id in (("queued-token", 1), ("running-token", 2)):
            job = {"status_id": status_id, "_created_at": time.time()}
            adapter.JOBS[token] = job
            adapter.persist_job(token, job)
        adapter.JOBS.clear()
        adapter.restore_jobs()
        for token in ("queued-token", "running-token"):
            self.assertEqual(adapter.JOBS[token]["status_id"], 13)
            self.assertEqual(adapter.JOBS[token]["message"], "RUNNER_RESTARTED_OUTCOME_UNKNOWN")

    def test_job_database_rejects_symlink_path(self) -> None:
        target = Path(self.temp_dir.name) / "target.sqlite3"
        target.touch()
        link = Path(self.temp_dir.name) / "link.sqlite3"
        link.symlink_to(target)
        with patch.object(adapter, "JOB_DB", link):
            with self.assertRaisesRegex(RuntimeError, "symlink"):
                adapter.open_job_db()

    def test_job_database_rejects_shared_directory(self) -> None:
        shared = Path(self.temp_dir.name) / "shared"
        shared.mkdir(mode=0o777)
        shared.chmod(0o755)
        with patch.object(adapter, "JOB_DB", shared / "jobs.sqlite3"):
            with self.assertRaisesRegex(RuntimeError, "directory must be private"):
                adapter.open_job_db()

    def test_job_database_rejects_shared_existing_file(self) -> None:
        database = Path(self.temp_dir.name) / "shared.sqlite3"
        database.touch(mode=0o600)
        database.chmod(0o644)
        with patch.object(adapter, "JOB_DB", database):
            with self.assertRaisesRegex(RuntimeError, "file must be private"):
                adapter.open_job_db()

    def test_startup_reconciles_stale_numeric_boxes(self) -> None:
        box_root = Path(self.temp_dir.name) / "boxes"
        box_root.mkdir()
        stale = box_root / "123"
        stale.mkdir()
        lock_file = self.lock_root / "123"
        lock_file.write_bytes(b"lock-record")
        def cleanup_stale(box_id: int) -> bool:
            stale.rmdir()
            lock_file.write_bytes(b"")
            return True
        with patch.object(adapter, "BOX_ROOT", box_root), patch.object(adapter, "cleanup_box", side_effect=cleanup_stale) as cleanup:
            adapter.reconcile_boxes()
        cleanup.assert_called_once_with(123)
        self.assertFalse(stale.exists())
        self.assertEqual(lock_file.stat().st_size, 0)

    def test_startup_reconciles_cgroup_only_orphan_from_lock_record(self) -> None:
        box_root = Path(self.temp_dir.name) / "boxes"
        box_root.mkdir()
        lock_file = self.lock_root / "124"
        lock_file.write_bytes(b"orphan-cgroup-lock")
        with patch.object(adapter, "BOX_ROOT", box_root), patch.object(adapter, "cleanup_box", side_effect=lambda box_id: (lock_file.write_bytes(b"") or True)) as cleanup:
            adapter.reconcile_boxes()
        cleanup.assert_called_once_with(124)
        self.assertEqual(lock_file.stat().st_size, 0)

    def test_startup_fails_closed_on_symlink_box(self) -> None:
        box_root = Path(self.temp_dir.name) / "boxes"
        box_root.mkdir()
        target = Path(self.temp_dir.name) / "target"
        target.mkdir()
        (box_root / "123").symlink_to(target, target_is_directory=True)
        with patch.object(adapter, "BOX_ROOT", box_root):
            with self.assertRaisesRegex(RuntimeError, "invalid stale Isolate box"):
                adapter.reconcile_boxes()

    def test_startup_fails_closed_on_out_of_range_box_id(self) -> None:
        box_root = Path(self.temp_dir.name) / "boxes"
        box_root.mkdir()
        (box_root / "12").mkdir()
        with patch.object(adapter, "BOX_ROOT", box_root):
            with self.assertRaisesRegex(RuntimeError, "invalid stale Isolate box"):
                adapter.reconcile_boxes()

    def test_startup_ignores_empty_out_of_range_lock_records(self) -> None:
        (self.lock_root / "12").touch()
        box_root = Path(self.temp_dir.name) / "boxes"
        box_root.mkdir()
        with patch.object(adapter, "BOX_ROOT", box_root):
            adapter.reconcile_boxes()

    def test_startup_fails_closed_on_nonempty_out_of_range_lock_record(self) -> None:
        (self.lock_root / "12").write_bytes(b"stale")
        box_root = Path(self.temp_dir.name) / "boxes"
        box_root.mkdir()
        with patch.object(adapter, "BOX_ROOT", box_root):
            with self.assertRaisesRegex(RuntimeError, "invalid Isolate lock record"):
                adapter.reconcile_boxes()

    def test_startup_fails_closed_on_symlink_lock_record(self) -> None:
        target = Path(self.temp_dir.name) / "lock-target"
        target.write_bytes(b"lock")
        (self.lock_root / "123").symlink_to(target)
        box_root = Path(self.temp_dir.name) / "boxes"
        box_root.mkdir()
        with patch.object(adapter, "BOX_ROOT", box_root):
            with self.assertRaisesRegex(RuntimeError, "invalid Isolate lock record"):
                adapter.reconcile_boxes()

    def test_startup_fails_closed_on_unexpected_lock_root_entry(self) -> None:
        (self.lock_root / "unexpected").touch()
        box_root = Path(self.temp_dir.name) / "boxes"
        box_root.mkdir()
        with patch.object(adapter, "BOX_ROOT", box_root):
            with self.assertRaisesRegex(RuntimeError, "unexpected entry in Isolate lock_root"):
                adapter.reconcile_boxes()

    def test_startup_fails_closed_on_group_writable_box_root(self) -> None:
        box_root = Path(self.temp_dir.name) / "boxes"
        box_root.mkdir()
        box_root.chmod(0o775)
        with patch.object(adapter, "BOX_ROOT", box_root):
            with self.assertRaisesRegex(RuntimeError, "box_root must be root-owned"):
                adapter.reconcile_boxes()

    def test_startup_fails_closed_on_group_writable_lock_root(self) -> None:
        self.lock_root.chmod(0o775)
        box_root = Path(self.temp_dir.name) / "boxes"
        box_root.mkdir()
        with patch.object(adapter, "BOX_ROOT", box_root):
            with self.assertRaisesRegex(RuntimeError, "lock_root must be root-owned"):
                adapter.reconcile_boxes()

    def test_startup_fails_closed_on_unexpected_box_root_entry(self) -> None:
        box_root = Path(self.temp_dir.name) / "boxes"
        box_root.mkdir()
        (box_root / "unexpected.txt").touch()
        with patch.object(adapter, "BOX_ROOT", box_root):
            with self.assertRaisesRegex(RuntimeError, "unexpected entry"):
                adapter.reconcile_boxes()

    def test_startup_fails_closed_when_stale_box_cleanup_fails(self) -> None:
        box_root = Path(self.temp_dir.name) / "boxes"
        box_root.mkdir()
        (box_root / "123").mkdir()
        with patch.object(adapter, "BOX_ROOT", box_root), patch.object(adapter, "cleanup_box", return_value=False):
            with self.assertRaisesRegex(RuntimeError, "cleanup failed"):
                adapter.reconcile_boxes()

    def test_prune_deletes_expired_persisted_job(self) -> None:
        job = {"status_id": 3, "_created_at": 100.0}
        adapter.JOBS["expired-token"] = job
        adapter.persist_job("expired-token", job)
        adapter.prune_jobs(1000.0)
        with adapter.job_db() as connection:
            count = connection.execute("SELECT count(*) FROM submissions WHERE token='expired-token'").fetchone()[0]
        self.assertEqual(count, 0)

    def test_state_persistence_failure_does_not_strand_batch_slot(self) -> None:
        adapter.JOBS["persist-failure"] = {"status_id": 1, "_created_at": 10.0}
        self.assertTrue(adapter.SLOTS.acquire(blocking=False))
        with patch.object(adapter, "persist_job", side_effect=OSError("disk unavailable")):
            adapter.process_batch([("persist-failure", {})])
        self.assertEqual(adapter.JOBS["persist-failure"]["status_id"], 13)
        self.assertEqual(adapter.JOBS["persist-failure"]["message"], "JOB_STATE_PERSISTENCE_FAILED")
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
