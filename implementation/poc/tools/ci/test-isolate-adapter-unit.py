#!/usr/bin/env python3
"""PostgreSQL-backed tests for the CI Isolate adapter's state and sandbox boundaries."""
from __future__ import annotations

import importlib.util
import os
import sys
import tempfile
import time
import unittest
import uuid
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

adapter_path = Path(__file__).with_name("judge0-isolate-adapter.py")
spec = importlib.util.spec_from_file_location("judge0_isolate_adapter", adapter_path)
assert spec and spec.loader
adapter = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = adapter
spec.loader.exec_module(adapter)

if not adapter.DATABASE_URL.startswith(("postgres://", "postgresql://")):
    raise SystemExit("DATABASE_URL must point to the shared PostgreSQL test database")


class AdapterStateTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory(prefix="codelearn-adapter-test-")
        self.lock_root = Path(self.temp_dir.name) / "locks"
        self.lock_root.mkdir(mode=0o700)
        self.lock_patch = patch.object(adapter, "LOCK_ROOT", self.lock_root)
        self.lock_patch.start()
        self.root_uid_patch = patch.object(adapter, "ROOT_UID", os.geteuid())
        self.root_uid_patch.start()
        with adapter.ID_LOCK:
            adapter.ACTIVE_IDS.clear()
        adapter.SLOTS = __import__("threading").BoundedSemaphore(4)

    def tearDown(self) -> None:
        self.root_uid_patch.stop()
        self.lock_patch.stop()
        self.temp_dir.cleanup()

    def rows(self, tokens):
        with adapter.job_db() as connection:
            return connection.execute(
                f"SELECT token,status,created_at FROM {adapter.job_table()} WHERE token = ANY(%s) ORDER BY token",
                (tokens,),
            ).fetchall()

    def insert(self, status_id: int, created_at: float | None = None) -> str:
        token = str(uuid.uuid4())
        created_at = time.time() if created_at is None else created_at
        adapter.persist_job(token, {"status_id": status_id, "_created_at": created_at})
        return token

    def set_updated_at(self, tokens, timestamp: float) -> None:
        with adapter.job_db() as connection:
            connection.execute(
                f"UPDATE {adapter.job_table()} SET updated_at=to_timestamp(%s) WHERE token = ANY(%s)",
                (timestamp, tokens),
            )

    def test_completed_result_round_trips_as_postgresql_jsonb(self) -> None:
        token = str(uuid.uuid4())
        adapter.persist_job(token, {
            "status_id": 3, "stdout": "YWJj", "exit_code": 0, "_created_at": time.time(),
        })
        row = self.rows([token])[0]
        self.assertEqual(row[0], token)
        self.assertEqual(row[1]["status_id"], 3)
        self.assertEqual(row[1]["stdout"], "YWJj")

    def test_completed_result_survives_adapter_restart(self) -> None:
        token = self.insert(3)
        adapter.restore_jobs()
        row = self.rows([token])[0]
        self.assertEqual(row[1]["status_id"], 3)

    def test_interrupted_jobs_fail_closed_after_adapter_restart(self) -> None:
        queued, running = self.insert(1), self.insert(2)
        adapter.restore_jobs()
        statuses = {row[0]: row[1] for row in self.rows([queued, running])}
        for token in (queued, running):
            self.assertEqual(statuses[token]["status_id"], 13)
            self.assertEqual(statuses[token]["message"], "RUNNER_RESTARTED_OUTCOME_UNKNOWN")

    def test_prune_expires_stale_active_jobs_and_retains_new_terminal_results(self) -> None:
        old = time.time() - 1200
        done_old = self.insert(3, old)
        queued_old = self.insert(1, old)
        running_old = self.insert(2, old)
        done_new = self.insert(3)
        self.set_updated_at([done_old, queued_old, running_old], old)

        adapter.prune_jobs()

        rows = {row[0]: row[1] for row in self.rows([done_old, queued_old, running_old, done_new])}
        self.assertNotIn(done_old, rows)
        for token in (queued_old, running_old):
            self.assertEqual(rows[token]["status_id"], 13)
            self.assertEqual(rows[token]["message"], "RUNNER_JOB_LEASE_EXPIRED")
        self.assertEqual(rows[done_new]["status_id"], 3)

        # A late worker completion must not overwrite a fail-closed expiry.
        adapter.persist_job(queued_old, {"status_id": 3, "_created_at": old})
        row = self.rows([queued_old])[0]
        self.assertEqual(row[1]["status_id"], 13)
        self.assertEqual(row[1]["message"], "RUNNER_JOB_LEASE_EXPIRED")

    def test_schedule_persists_queue_before_dispatch(self) -> None:
        with patch.object(adapter.EXECUTOR, "submit") as submit:
            tokens = adapter.schedule([{"source_code": "YQ=="}, {"source_code": "Yg=="}])
        self.assertEqual(len(tokens or []), 2)
        statuses = {row[0]: row[1]["status_id"] for row in self.rows(tokens or [])}
        self.assertEqual(set(statuses), set(tokens or []))
        self.assertEqual(set(statuses.values()), {1})
        submit.assert_called_once()

    def test_schedule_releases_slot_when_retained_job_cap_is_full(self) -> None:
        self.insert(1)
        with patch.object(adapter, "MAX_RETAINED_JOBS", 1):
            self.assertIsNone(adapter.schedule([{}]))
        self.assertTrue(adapter.SLOTS.acquire(blocking=False))
        adapter.SLOTS.release()

    def test_schedule_releases_slot_when_postgresql_write_fails(self) -> None:
        with patch.object(adapter, "job_db", side_effect=OSError("database unavailable")):
            with self.assertRaisesRegex(OSError, "database unavailable"):
                adapter.schedule([{}])
        self.assertTrue(adapter.SLOTS.acquire(blocking=False))
        adapter.SLOTS.release()

    def test_executor_submission_failure_marks_persisted_jobs_failed_closed(self) -> None:
        token = str(uuid.uuid4())
        with patch.object(adapter.uuid, "uuid4", return_value=uuid.UUID(token)), \
             patch.object(adapter.EXECUTOR, "submit", side_effect=RuntimeError("executor unavailable")):
            with self.assertRaisesRegex(RuntimeError, "executor unavailable"):
                adapter.schedule([{}])
        row = self.rows([token])[0]
        self.assertEqual(row[1]["status_id"], 13)
        self.assertEqual(row[1]["message"], "JOB_DISPATCH_FAILED")
        self.assertTrue(adapter.SLOTS.acquire(blocking=False))
        adapter.SLOTS.release()

    def test_result_json_is_bounded_before_postgresql_write(self) -> None:
        with patch.object(adapter, "MAX_RESULT_BYTES", 32):
            status = adapter.status_payload({"status_id": 3, "stdout": "x" * 100})
        self.assertEqual(status["status_id"], 13)
        self.assertEqual(status["message"], "RUNNER_RESULT_TOO_LARGE")

    def test_database_requires_postgresql_url(self) -> None:
        with patch.object(adapter, "DATABASE_URL", "mysql://localhost/test"):
            with self.assertRaisesRegex(RuntimeError, "shared PostgreSQL"):
                with adapter.job_db():
                    pass

    def test_database_schema_identifier_is_validated(self) -> None:
        with patch.object(adapter, "DB_SCHEMA", 'clab";DROP SCHEMA public;--'):
            with self.assertRaisesRegex(RuntimeError, "schema identifier"):
                adapter.job_table()

    def test_startup_fails_closed_when_postgresql_migration_is_missing(self) -> None:
        with patch.object(adapter, "DB_SCHEMA", "missing_runner_schema"):
            with self.assertRaisesRegex(RuntimeError, "migration is missing"):
                adapter.restore_jobs()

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


if __name__ == "__main__":
    unittest.main(verbosity=2)
