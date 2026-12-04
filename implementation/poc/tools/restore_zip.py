"""Restore a snapshot ZIP,with safe paths,hash checks and in-workspace relative symlinks. Never executes code."""
from pathlib import Path,PurePosixPath
import argparse,zipfile,json,hashlib,os
p=argparse.ArgumentParser();p.add_argument('archive');p.add_argument('destination');a=p.parse_args();dest=Path(a.destination).resolve();assert not dest.exists(),'Destination must not exist';dest.mkdir(parents=True)
with zipfile.ZipFile(a.archive) as z:
 assert z.testzip() is None;m=json.loads(z.read('WORKSPACE_MANIFEST.json'));assert set(z.namelist())==set(m['files'])|{'WORKSPACE_MANIFEST.json'}
 for name,row in m['files'].items():
  rel=PurePosixPath(name);assert not rel.is_absolute() and '..' not in rel.parts and '\\' not in name and ':' not in name
  data=z.read(name);assert data.decode()==row['target'] if row['kind']=='symlink' else len(data)==row['bytes'] and hashlib.sha256(data).hexdigest()==row['sha256']
 # Files first;symlinks second,so no ZIP member can be written through a symlink.
 for name,row in m['files'].items():
  if row['kind']=='symlink':continue
  f=dest/name;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(z.read(name));f.chmod(row['mode'])
 for name,row in m['files'].items():
  if row['kind']!='symlink':continue
  f=dest/name;f.parent.mkdir(parents=True,exist_ok=True);target=row['target'];assert not Path(target).is_absolute() and (f.parent/target).resolve().is_relative_to(dest)
  f.symlink_to(target)
 (dest/'WORKSPACE_MANIFEST.json').write_text(json.dumps(m,indent=2))
print('Restored snapshot to',dest,';run tools/verify_workspace.py before executing anything.')
