"""Explicit full CURRENT workspace snapshot, not automatic/background backup. No overwrite."""
from pathlib import Path, PurePosixPath
import argparse
import datetime
import hashlib
import json
import os
import stat
import zipfile

parser = argparse.ArgumentParser()
parser.add_argument('--output', required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
output = Path(args.output).resolve()
if output.exists() or output.is_relative_to(root):
    raise SystemExit('Choose a NEW ZIP outside workspace')

excluded = {'.local-data', '.git', '__pycache__', 'node_modules', '.cache', '.vite', '.turbo', 'coverage', 'build', 'dist'}
files = [
    path for path in sorted(root.rglob('*'))
    if (path.is_file() or path.is_symlink())
    and not any(part in excluded for part in path.relative_to(root).parts)
    and path != root / 'WORKSPACE_MANIFEST.json'
    and (path.name == '.env.example' or not path.name.startswith('.env'))
]
sizes = [len(os.readlink(path).encode()) if path.is_symlink() else path.stat().st_size for path in files]
if len(files) > 19999 or any(size > 64 * 1024 * 1024 for size in sizes) or sum(sizes) > 500 * 1024 * 1024:
    raise SystemExit('Workspace exceeds safe backup limits (19,999 entries, 64 MiB/file, 500 MiB total)')

symlink_targets = {}
for path in files:
    if path.is_symlink():
        name = str(path.relative_to(root))
        target = os.readlink(path)
        depth = len(PurePosixPath(name).parent.parts)
        for part in PurePosixPath(target).parts:
            depth += -1 if part == '..' else 1 if part not in ('', '.') else 0
            if depth < 0:
                raise SystemExit('Backup symlink escapes workspace: ' + name)
        if (PurePosixPath(target).is_absolute() or any(char in target for char in ('\\', ':', '\0'))
                or not path.resolve().is_relative_to(root)):
            raise SystemExit('Backup symlink escapes workspace: ' + name)
        symlink_targets[path] = target

rows = {}
with zipfile.ZipFile(output, 'x', zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
    for path in files:
        name = str(path.relative_to(root))
        if path.is_symlink():
            target = symlink_targets[path]
            rows[name] = {'kind': 'symlink', 'target': target}
            info = zipfile.ZipInfo(name)
            info.create_system = 3
            info.external_attr = (stat.S_IFLNK | 0o777) << 16
            archive.writestr(info, target)
        else:
            rows[name] = {
                'kind': 'file',
                'bytes': path.stat().st_size,
                'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
                'mode': path.stat().st_mode & 0o777,
            }
            archive.write(path, name)
    archive.writestr('WORKSPACE_MANIFEST.json', json.dumps({
        'version': json.loads((root / 'package.json').read_text())['version'],
        'created_utc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'excluded': ['.local-data', '.env* except .env.example', '.git', '__pycache__', 'node_modules', '.cache', '.vite', '.turbo', 'coverage', 'build', 'dist'],
        'files': rows,
    }, indent=2))

with zipfile.ZipFile(output) as archive:
    if archive.testzip() is not None:
        raise SystemExit('Backup ZIP CRC verification failed')
    for name, row in rows.items():
        data = archive.read(name)
        valid = data.decode() == row['target'] if row['kind'] == 'symlink' else len(data) == row['bytes'] and hashlib.sha256(data).hexdigest() == row['sha256']
        if not valid:
            raise SystemExit('Backup content verification failed: ' + name)
print('Full CURRENT workspace snapshot created/verified:', output.name, len(rows), 'entries', output.stat().st_size, 'bytes')