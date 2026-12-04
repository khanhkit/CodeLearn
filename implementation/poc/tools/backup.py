"""Explicit full CURRENT workspace snapshot,not automatic/background backup. No overwrite."""
from pathlib import Path
import json,hashlib,os,stat,zipfile,argparse,datetime
p=argparse.ArgumentParser();p.add_argument('--output',required=True);a=p.parse_args();r=Path(__file__).resolve().parents[1];out=Path(a.output).resolve();assert not out.exists() and not out.is_relative_to(r),'Choose a NEW ZIP outside workspace'
excluded={'.local-data','.git','__pycache__'};files=[p for p in sorted(r.rglob('*')) if (p.is_file() or p.is_symlink()) and not any(x in excluded for x in p.relative_to(r).parts) and p!=r/'WORKSPACE_MANIFEST.json' and p.name!='.env'];rows={}
with zipfile.ZipFile(out,'x',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for f in files:
  name=str(f.relative_to(r))
  if f.is_symlink():
   target=os.readlink(f);assert not Path(target).is_absolute() and f.resolve().is_relative_to(r),name
   rows[name]={'kind':'symlink','target':target};info=zipfile.ZipInfo(name);info.create_system=3;info.external_attr=(stat.S_IFLNK|0o777)<<16;z.writestr(info,target)
  else:
   rows[name]={'kind':'file','bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'mode':f.stat().st_mode&0o777};z.write(f,name)
 z.writestr('WORKSPACE_MANIFEST.json',json.dumps({'version':'0.5.0-poc','created_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'excluded':['.local-data','.env','.git','__pycache__'],'files':rows},indent=2))
with zipfile.ZipFile(out) as z:
 assert z.testzip() is None
 for name,row in rows.items():
  data=z.read(name)
  assert (data.decode()==row['target']) if row['kind']=='symlink' else (len(data)==row['bytes'] and hashlib.sha256(data).hexdigest()==row['sha256']),name
print('Full CURRENT workspace snapshot created/verified:',out.name,len(rows),'entries',out.stat().st_size,'bytes')
