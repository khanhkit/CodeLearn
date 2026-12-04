from pathlib import Path
import os,subprocess,socket,tempfile,select,time,json,urllib.request
ROOT=Path(__file__).resolve().parents[1]
def port():
 s=socket.socket();s.bind(('127.0.0.1',0));p=s.getsockname()[1];s.close();return p
hp,pp=port(),port()
env={**os.environ,'CLAB_MODE':'local-poc','PORT':str(hp),'CLAB_PG_PORT':str(pp),'CLAB_DATA_DIR':tempfile.mkdtemp(prefix='clab-launcher-test-'),'CLAB_ADMIN_EMAIL':'owner@test.invalid','CLAB_ADMIN_PASSWORD':'temporary-launcher-test-password'}
p=subprocess.Popen(['node','node_modules/tsx/dist/cli.mjs','tools/local.ts'],cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
try:
 deadline=time.monotonic()+40;found=False
 while time.monotonic()<deadline:
  if p.poll() is not None:raise AssertionError('Launcher exited:'+p.stdout.read())
  ready,_,_=select.select([p.stdout],[],[],1)
  if ready and p.stdout.readline().startswith('CodeLearn POC at '):found=True;break
 assert found
 with urllib.request.urlopen('http://127.0.0.1:'+str(hp)+'/api/health',timeout=3) as r:health=json.load(r)
 assert health['postgres'] and health['fastify'] and not health['productionReady']
 (ROOT/'evidence/launcher-tests.json').write_text(json.dumps({'status':'passed','scope':'Actual local.ts launcher health on native PostgreSQL;no live DB in workspace.','health':health,'cleanup':'SIGTERM graceful shutdown'},indent=2));print('Launcher passed')
finally:
 if p.poll() is None:p.terminate();p.wait(timeout=15)