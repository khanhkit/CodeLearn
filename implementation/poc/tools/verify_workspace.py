"""Read-only snapshot verifier; does not run application or install packages."""
from pathlib import Path, PurePosixPath
import hashlib
import json
import os
import re
import sys

root = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]).resolve()
manifest_path = root / 'WORKSPACE_MANIFEST.json'
if manifest_path.is_symlink() or not manifest_path.is_file():
    raise SystemExit('Snapshot manifest is missing or not a regular file')
if manifest_path.stat().st_size > 16 * 1024 * 1024:
    raise SystemExit('Snapshot manifest exceeds safe size limit')
manifest = json.loads(manifest_path.read_text())
files = manifest.get('files') if isinstance(manifest, dict) else None
if not isinstance(files, dict):
    raise SystemExit('Snapshot manifest file map is invalid')

actual = {
    str(path.relative_to(root))
    for path in root.rglob('*')
    if (path.is_file() or path.is_symlink()) and path != manifest_path
}
if len(actual) > 19999 or actual != set(files):
    raise SystemExit('Snapshot inventory changed or exceeds the entry limit')
total_bytes = 0

excluded = {'.git', '.local-data', '__pycache__', 'node_modules', '.cache', '.vite', '.turbo', 'coverage', 'build', 'dist'}
for name, row in files.items():
    relative = PurePosixPath(name)
    if (not name or relative.is_absolute() or any(part in ('', '.', '..') for part in name.split('/'))
            or any(char in name for char in ('\\', ':', '\0'))
            or any(part in excluded for part in relative.parts)
            or (relative.name.startswith('.env') and relative.name != '.env.example')
            or not isinstance(row, dict)):
        raise SystemExit('Snapshot path or metadata rejected: ' + str(name))
    path = root / name
    if not path.resolve().is_relative_to(root):
        raise SystemExit('Snapshot path escapes root: ' + name)
    if row.get('kind') == 'symlink':
        target = row.get('target')
        if (not isinstance(target, str) or not target or PurePosixPath(target).is_absolute()
                or any(char in target for char in ('\\', ':', '\0')) or not path.is_symlink()
                or os.readlink(path) != target):
            raise SystemExit('Snapshot symlink mismatch: ' + name)
        total_bytes += len(target.encode())
        depth = len(relative.parent.parts)
        for part in PurePosixPath(target).parts:
            depth += -1 if part == '..' else 1 if part not in ('', '.') else 0
            if depth < 0:
                raise SystemExit('Snapshot symlink escapes root: ' + name)
    elif row.get('kind') == 'file':
        size, mode, digest = row.get('bytes'), row.get('mode'), row.get('sha256')
        if (not isinstance(size, int) or isinstance(size, bool) or size < 0
                or not isinstance(mode, int) or isinstance(mode, bool) or not 0 <= mode <= 0o777
                or not isinstance(digest, str) or not re.fullmatch(r'[a-f0-9]{64}', digest)
                or path.is_symlink() or not path.is_file()):
            raise SystemExit('Snapshot file metadata rejected: ' + name)
        if size > 64 * 1024 * 1024:
            raise SystemExit('Snapshot file exceeds safe size limit: ' + name)
        total_bytes += size
        if total_bytes > 500 * 1024 * 1024:
            raise SystemExit('Snapshot exceeds safe total size limit')
        metadata = path.stat()
        if (metadata.st_size != size or metadata.st_mode & 0o777 != mode
                or hashlib.sha256(path.read_bytes()).hexdigest() != digest):
            raise SystemExit('Snapshot file integrity mismatch: ' + name)
    else:
        raise SystemExit('Snapshot entry kind rejected: ' + name)

print('Snapshot verified:', len(actual), 'files/symlinks. Not authenticity or production certification.')