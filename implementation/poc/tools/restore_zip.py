"""Restore a source snapshot after complete archive/path/hash validation. Never executes code."""
from pathlib import Path, PurePosixPath
import argparse
import hashlib
import json
import re
import zipfile

MAX_ENTRIES = 20_000
MAX_FILE_BYTES = 64 * 1024 * 1024
MAX_TOTAL_BYTES = 512 * 1024 * 1024
EXCLUDED = {'.git', '.local-data', '__pycache__', 'node_modules', '.cache', '.vite', '.turbo', 'coverage', 'build', 'dist'}


def safe_link_target(link: PurePosixPath, target: str) -> bool:
    if not target or PurePosixPath(target).is_absolute() or any(c in target for c in ('\\', ':', '\0')):
        return False
    depth = len(link.parent.parts)
    for part in PurePosixPath(target).parts:
        if part == '..':
            depth -= 1
        elif part not in ('', '.'):
            depth += 1
        if depth < 0:
            return False
    return True


def validate_archive(archive: zipfile.ZipFile) -> dict:
    infos = archive.infolist()
    if not infos or len(infos) > MAX_ENTRIES:
        raise ValueError('ARCHIVE_ENTRY_LIMIT')
    if any(info.file_size > MAX_FILE_BYTES for info in infos):
        raise ValueError('ARCHIVE_FILE_TOO_LARGE')
    if sum(info.file_size for info in infos) > MAX_TOTAL_BYTES:
        raise ValueError('ARCHIVE_TOTAL_TOO_LARGE')
    if any(info.compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED) for info in infos):
        raise ValueError('ARCHIVE_COMPRESSION_UNSUPPORTED')
    names = [info.filename for info in infos]
    if len(names) != len(set(names)) or 'WORKSPACE_MANIFEST.json' not in names:
        raise ValueError('ARCHIVE_DUPLICATE_OR_MISSING_MANIFEST')
    if archive.testzip() is not None:
        raise ValueError('ARCHIVE_CRC_FAILED')

    manifest = json.loads(archive.read('WORKSPACE_MANIFEST.json'))
    files = manifest.get('files') if isinstance(manifest, dict) else None
    if not isinstance(files, dict) or set(names) != set(files) | {'WORKSPACE_MANIFEST.json'}:
        raise ValueError('ARCHIVE_MANIFEST_MISMATCH')

    paths = {}
    for name, row in files.items():
        parts = name.split('/')
        rel = PurePosixPath(name)
        if (not name or name == 'WORKSPACE_MANIFEST.json' or 'WORKSPACE_MANIFEST.json' in parts[:-1]
                or rel.is_absolute() or any(part in ('', '.', '..') for part in parts)
                or any(c in name for c in ('\\', ':', '\0')) or any(part in EXCLUDED for part in rel.parts)
                or (rel.name.startswith('.env') and rel.name != '.env.example')):
            raise ValueError('ARCHIVE_PATH_REJECTED')
        if not isinstance(row, dict) or row.get('kind') not in ('file', 'symlink'):
            raise ValueError('ARCHIVE_ENTRY_INVALID')
        if row['kind'] == 'file':
            size, mode, digest = row.get('bytes'), row.get('mode'), row.get('sha256')
            if (not isinstance(size, int) or isinstance(size, bool) or size < 0 or size > MAX_FILE_BYTES
                    or not isinstance(mode, int) or isinstance(mode, bool) or not 0 <= mode <= 0o777
                    or not isinstance(digest, str) or not re.fullmatch(r'[a-f0-9]{64}', digest)):
                raise ValueError('ARCHIVE_FILE_METADATA_INVALID')
            data = archive.read(name)
            if len(data) != size or hashlib.sha256(data).hexdigest() != digest:
                raise ValueError('ARCHIVE_FILE_HASH_MISMATCH')
        else:
            target = row.get('target')
            if not isinstance(target, str) or not safe_link_target(rel, target):
                raise ValueError('ARCHIVE_SYMLINK_REJECTED')
            if archive.read(name).decode() != target:
                raise ValueError('ARCHIVE_SYMLINK_MISMATCH')
        paths[name] = row['kind']

    # A member may not be nested below another member; in particular, never write through an archive symlink.
    for name in paths:
        for parent in PurePosixPath(name).parents:
            parent_name = str(parent)
            if parent_name != '.' and parent_name in paths:
                raise ValueError('ARCHIVE_PATH_CONFLICT')
    return manifest


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('archive')
    parser.add_argument('destination')
    args = parser.parse_args()
    destination = Path(args.destination).resolve()
    if destination.exists():
        raise SystemExit('Destination must not exist')

    with zipfile.ZipFile(args.archive) as archive:
        manifest = validate_archive(archive)
        destination.mkdir(parents=True)
        files = manifest['files']
        # Write regular files first; validated symlinks are created only after all file writes.
        for name, row in files.items():
            if row['kind'] == 'symlink':
                continue
            target = destination / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(archive.read(name))
            target.chmod(row['mode'])
        for name, row in files.items():
            if row['kind'] != 'symlink':
                continue
            target = destination / name
            target.parent.mkdir(parents=True, exist_ok=True)
            if not target.parent.resolve().is_relative_to(destination):
                raise ValueError('RESTORE_PARENT_ESCAPED')
            link_target = row['target']
            if not (target.parent / link_target).resolve().is_relative_to(destination):
                raise ValueError('RESTORE_SYMLINK_ESCAPED')
            target.symlink_to(link_target)
        (destination / 'WORKSPACE_MANIFEST.json').write_text(json.dumps(manifest, indent=2))
    print('Restored snapshot to', destination, ';run tools/verify_workspace.py before executing anything.')


if __name__ == '__main__':
    main()