"""Adversarial, dependency-free tests for source snapshot restoration."""
from pathlib import Path
import hashlib
import json
import os
import stat
import subprocess
import sys
import tempfile
import warnings
import zipfile

ROOT = Path(__file__).resolve().parents[1]
RESTORE = ROOT / 'tools' / 'restore_zip.py'
VERIFY = ROOT / 'tools' / 'verify_workspace.py'
checks = 0


def archive(path: Path, entries: list[tuple[str, str, bytes | str]], *, bad_hash: bool = False) -> None:
    files = {}
    with warnings.catch_warnings():
        warnings.simplefilter('ignore', UserWarning)
        with zipfile.ZipFile(path, 'w', compression=zipfile.ZIP_DEFLATED) as output:
            for name, kind, value in entries:
                if kind == 'file':
                    data = value if isinstance(value, bytes) else value.encode()
                    files[name] = {'kind': 'file', 'bytes': len(data), 'sha256': ('0' * 64 if bad_hash else hashlib.sha256(data).hexdigest()), 'mode': 0o640}
                    output.writestr(name, data)
                else:
                    target = str(value)
                    files[name] = {'kind': 'symlink', 'target': target}
                    info = zipfile.ZipInfo(name)
                    info.create_system = 3
                    info.external_attr = (stat.S_IFLNK | 0o777) << 16
                    output.writestr(info, target)
            output.writestr('WORKSPACE_MANIFEST.json', json.dumps({'version': 'test', 'files': files}))


def run_case(name: str, entries: list[tuple[str, str, bytes | str]], expected_ok: bool, *, bad_hash: bool = False, duplicate: bool = False) -> None:
    global checks
    with tempfile.TemporaryDirectory(prefix='codelearn-restore-test-') as temporary:
        base = Path(temporary)
        zip_path, destination = base / 'snapshot.zip', base / 'restored'
        archive(zip_path, entries, bad_hash=bad_hash)
        if duplicate:
            with warnings.catch_warnings():
                warnings.simplefilter('ignore', UserWarning)
                with zipfile.ZipFile(zip_path, 'a') as output:
                    output.writestr(entries[0][0], b'duplicate')
        result = subprocess.run([sys.executable, str(RESTORE), str(zip_path), str(destination)], capture_output=True, text=True)
        if expected_ok:
            assert result.returncode == 0, (name, result.stdout, result.stderr)
            verify = subprocess.run([sys.executable, str(VERIFY), str(destination)], capture_output=True, text=True)
            assert verify.returncode == 0, (name, verify.stdout, verify.stderr)
            if name.startswith('valid '):
                assert (destination / 'src' / 'current.c').is_symlink()
                assert (destination / 'src' / 'current.c').read_text() == 'int main(void){return 0;}'
                assert (destination / '.env.example').read_bytes() == b'JUDGE0_EXECUTION_ENABLED=false'
                assert (destination / 'src' / 'main.c').stat().st_mode & 0o777 == 0o640
        else:
            assert result.returncode != 0, (name, 'malicious archive unexpectedly restored')
            assert not destination.exists(), (name, 'destination created before validation completed')
        checks += 1
        print('PASS', name)


run_case('valid regular file and relative symlink round-trip', [('src/main.c', 'file', b'int main(void){return 0;}'), ('.env.example', 'file', b'JUDGE0_EXECUTION_ENABLED=false'), ('src/current.c', 'symlink', 'main.c')], True)
run_case('path traversal rejected before destination creation', [('../escape.txt', 'file', b'no')], False)
run_case('secret env file rejected before destination creation', [('.env', 'file', b'secret')], False)
run_case('symlink escape rejected before destination creation', [('shortcut', 'symlink', '../../outside')], False)
run_case('symlink parent conflict rejected before destination creation', [('shortcut', 'symlink', 'safe'), ('shortcut/file.txt', 'file', b'no')], False)
run_case('manifest path collision rejected before destination creation', [('WORKSPACE_MANIFEST.json/child', 'file', b'no')], False)
run_case('content hash mismatch rejected before destination creation', [('safe.txt', 'file', b'no')], False, bad_hash=True)
run_case('duplicate ZIP member rejected before destination creation', [('safe.txt', 'file', b'one')], False, duplicate=True)
# Safety guards must survive Python optimization, which strips assert statements.
unsafe_output = ROOT / f'.backup-guard-{os.getpid()}.zip'
try:
    result = subprocess.run([sys.executable, '-O', str(ROOT / 'tools' / 'backup.py'), '--output', str(unsafe_output)], capture_output=True, text=True)
    assert result.returncode != 0 and not unsafe_output.exists(), (result.stdout, result.stderr)
    checks += 1
    print('PASS optimized backup refuses an output path inside the workspace')
finally:
    unsafe_output.unlink(missing_ok=True)

with tempfile.TemporaryDirectory(prefix='codelearn-backup-guard-') as temporary:
    outside = Path(temporary) / 'outside.txt'
    archive_path = Path(temporary) / 'backup.zip'
    unsafe_link = ROOT / f'.backup-guard-link-{os.getpid()}'
    outside.write_text('outside workspace')
    try:
        unsafe_link.symlink_to(outside)
        result = subprocess.run([sys.executable, '-O', str(ROOT / 'tools' / 'backup.py'), '--output', str(archive_path)], capture_output=True, text=True)
        assert result.returncode != 0 and 'Backup symlink escapes workspace' in result.stderr + result.stdout and not archive_path.exists()
        checks += 1
        print('PASS optimized backup rejects a symlink that resolves outside the workspace')
    finally:
        unsafe_link.unlink(missing_ok=True)
        archive_path.unlink(missing_ok=True)

# The verifier must not become a no-op under Python -O and must reject manifest traversal.
with tempfile.TemporaryDirectory(prefix='codelearn-verify-guard-') as temporary:
    base = Path(temporary)
    snapshot = base / 'snapshot'
    snapshot.mkdir()
    outside = base / 'outside.txt'
    outside.write_text('outside file')
    (snapshot / 'WORKSPACE_MANIFEST.json').write_text(json.dumps({'files': {
        '../outside.txt': {'kind': 'file', 'bytes': outside.stat().st_size, 'sha256': hashlib.sha256(outside.read_bytes()).hexdigest(), 'mode': outside.stat().st_mode & 0o777}
    }}))
    result = subprocess.run([sys.executable, '-O', str(VERIFY), str(snapshot)], capture_output=True, text=True)
    assert result.returncode != 0, (result.stdout, result.stderr)
    checks += 1
    print('PASS optimized verifier rejects manifest path traversal')

with tempfile.TemporaryDirectory(prefix='codelearn-verify-link-') as temporary:
    base = Path(temporary)
    snapshot = base / 'snapshot'
    snapshot.mkdir()
    outside = base / 'outside.txt'
    outside.write_text('outside file')
    (snapshot / 'escape').symlink_to(outside)
    (snapshot / 'WORKSPACE_MANIFEST.json').write_text(json.dumps({'files': {
        'escape': {'kind': 'symlink', 'target': str(outside)}
    }}))
    result = subprocess.run([sys.executable, '-O', str(VERIFY), str(snapshot)], capture_output=True, text=True)
    assert result.returncode != 0, (result.stdout, result.stderr)
    checks += 1
    print('PASS optimized verifier rejects a symlink escaping the snapshot root')

with tempfile.TemporaryDirectory(prefix='codelearn-verify-tamper-') as temporary:
    base = Path(temporary)
    zip_path, destination = base / 'snapshot.zip', base / 'restored'
    archive(zip_path, [('src/main.c', 'file', b'int main(void){return 0;}')])
    restored = subprocess.run([sys.executable, str(RESTORE), str(zip_path), str(destination)], capture_output=True, text=True)
    assert restored.returncode == 0, (restored.stdout, restored.stderr)
    (destination / 'src' / 'main.c').write_text('tampered')
    result = subprocess.run([sys.executable, '-O', str(VERIFY), str(destination)], capture_output=True, text=True)
    assert result.returncode != 0, (result.stdout, result.stderr)
    checks += 1
    print('PASS optimized verifier detects post-restore content tampering')

with tempfile.TemporaryDirectory(prefix='codelearn-verify-mode-') as temporary:
    base = Path(temporary)
    zip_path, destination = base / 'snapshot.zip', base / 'restored'
    archive(zip_path, [('src/main.c', 'file', b'int main(void){return 0;}')])
    restored = subprocess.run([sys.executable, str(RESTORE), str(zip_path), str(destination)], capture_output=True, text=True)
    assert restored.returncode == 0, (restored.stdout, restored.stderr)
    (destination / 'src' / 'main.c').chmod(0o600)
    result = subprocess.run([sys.executable, '-O', str(VERIFY), str(destination)], capture_output=True, text=True)
    assert result.returncode != 0, (result.stdout, result.stderr)
    checks += 1
    print('PASS optimized verifier detects post-restore file-mode tampering')

with tempfile.TemporaryDirectory(prefix='codelearn-verify-size-') as temporary:
    snapshot = Path(temporary) / 'snapshot'
    snapshot.mkdir()
    file_path = snapshot / 'small.txt'
    file_path.write_text('small')
    (snapshot / 'WORKSPACE_MANIFEST.json').write_text(json.dumps({'files': {
        'small.txt': {'kind': 'file', 'bytes': 64 * 1024 * 1024 + 1, 'sha256': hashlib.sha256(b'small').hexdigest(), 'mode': file_path.stat().st_mode & 0o777}
    }}))
    result = subprocess.run([sys.executable, '-O', str(VERIFY), str(snapshot)], capture_output=True, text=True)
    assert result.returncode != 0, (result.stdout, result.stderr)
    checks += 1
    print('PASS optimized verifier enforces the per-file size ceiling before reading content')

print('Backup/restore security checks passed:', checks)