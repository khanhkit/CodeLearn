"""Read-only snapshot verifier;does not run application or install packages."""
from pathlib import Path
import hashlib,json,sys,os
r=Path(sys.argv[1] if len(sys.argv)>1 else Path(__file__).resolve().parents[1]).resolve();m=json.loads((r/'WORKSPACE_MANIFEST.json').read_text());actual={str(p.relative_to(r)) for p in r.rglob('*') if (p.is_file() or p.is_symlink()) and p!=r/'WORKSPACE_MANIFEST.json'}
assert actual==set(m['files']),'Snapshot inventory changed'
for name,row in m['files'].items():
 p=r/name
 if row['kind']=='symlink':assert p.is_symlink() and os.readlink(p)==row['target'],name
 else:assert not p.is_symlink() and p.stat().st_size==row['bytes'] and hashlib.sha256(p.read_bytes()).hexdigest()==row['sha256'],name
print('Snapshot verified:',len(actual),'files/symlinks. Not authenticity or production certification.')
