from pathlib import Path
import subprocess,os,socket,time,select,json,hashlib
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
def port():
 s=socket.socket();s.bind(('127.0.0.1',0));p=s.getsockname()[1];s.close();return p
checks=[];errors=[]
def check(name):checks.append({'name':name,'status':'passed'})
def launch(fixture):
 env={**os.environ,'PORT':str(port()),'CLAB_PG_PORT':str(port()),'CLAB_TEST_FIXTURE':'yes' if fixture else 'no'}
 p=subprocess.Popen(['node','node_modules/tsx/dist/cli.mjs','tools/browser-fixture-server.ts'],cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
 deadline=time.monotonic()+40;lines=[]
 while time.monotonic()<deadline:
  if p.poll() is not None:raise AssertionError('Launcher exited:'+''.join(lines)+p.stdout.read())
  ready,_,_=select.select([p.stdout],[],[],1)
  if ready:
   line=p.stdout.readline();lines.append(line)
   if line.startswith('BROWSER_URL '):return p,line.strip().split(' ',1)[1]
 p.terminate();p.wait(timeout=15);raise AssertionError('No URL:'+''.join(lines))
def stop(p):
 if p.poll() is None:
  p.terminate()
  try:p.wait(timeout=15)
  except subprocess.TimeoutExpired:p.kill();p.wait()
screens=ROOT/'evidence/screens';screens.mkdir(exist_ok=True)
with sync_playwright() as pw:
 binary=next(Path('/opt/pw-browsers').glob('chromium-*/chrome-linux64/chrome'));browser=pw.chromium.launch(executable_path=str(binary),headless=True,args=['--no-sandbox'])
 p,url=launch(False)
 try:
  context=browser.new_context(viewport={'width':1440,'height':1000});page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url)
  expect(page.get_by_text('Catalogue chưa có bài được duyệt',exact=True)).to_be_visible(timeout=15000);check('real empty catalog honest,no fabricated exercises')
  page.get_by_label('Email').fill('owner@test.invalid');page.get_by_label('Mật khẩu').fill('temporary-browser-test-password');page.locator('.login > button').click()
  expect(page.get_by_text('Đã đăng nhập · owner_admin')).to_be_visible(timeout=10000);check('owner authentication works')
  assert next(c for c in context.cookies() if c['name']=='clab_session')['httpOnly'];check('HttpOnly session cookie browser verified')
  page.screenshot(path=str(screens/'empty-desktop.png'),full_page=True)
  for w in [900,390,375]:
   page.set_viewport_size({'width':w,'height':900});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');check('responsive empty '+str(w))
  page.screenshot(path=str(screens/'empty-mobile.png'),full_page=True);context.close()
 finally:stop(p)
 p,url=launch(True)
 try:
  context=browser.new_context(viewport={'width':1440,'height':1000},accept_downloads=True);page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url)
  page.get_by_label('Email').fill('owner@test.invalid');page.get_by_label('Mật khẩu').fill('temporary-browser-test-password');page.locator('.login > button').click()
  expect(page.get_by_role('button',name='TEST FIXTURE',exact=False)).to_be_visible(timeout=15000);page.locator('.task').click();expect(page.locator('#editor')).to_be_enabled();check('synthetic temporary test fixture opens attempt')
  page.locator('#editor').fill('/* browser persistence */\nint main(void){return 0;}');page.locator('#save').click();expect(page.locator('#message')).to_contain_text('Đã lưu nháp PostgreSQL');check('UI save real PostgreSQL')
  page.reload();page.locator('.task').click();expect(page.locator('#editor')).to_have_value('/* browser persistence */\nint main(void){return 0;}');check('reload retrieves DB draft')
  page2=context.new_page();page2.goto(url);page2.locator('.task').click();page2.get_by_role('button',name='Ghi nhận đã dùng hỗ trợ').click();expect(page2.locator('#help-state')).to_contain_text('Có hướng dẫn');page2.close();page.reload();page.locator('.task').click();expect(page.locator('#help-state')).to_contain_text('Có hướng dẫn');check('CSRF token shared safely across tabs and help persisted across reload')
  page.get_by_role('button',name='Run',exact=True).click();expect(page.locator('#message')).to_contain_text('JUDGE0_NOT_CONFIGURED');check('runner fails closed without configured external sandbox')
  with page.expect_download() as d:page.get_by_role('button',name='Tải .c').click()
  assert d.value.suggested_filename=='bt-0001.c';check('draft download')
  page.screenshot(path=str(screens/'test-fixture-desktop.png'),full_page=True)
  for w in [390,375]:
   page.set_viewport_size({'width':w,'height':900});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');check('responsive editor '+str(w))
  context.close()
 finally:stop(p)
 version=browser.version;browser.close()
assert not errors,errors
(ROOT/'evidence/browser-tests.json').write_text(json.dumps({'status':'passed','checks':checks,'browser':'Chromium '+version,'page_errors':errors,'fixture':'Synthetic fixture ONLY temporary test DB;catalog remains otherwise empty.','scope':'Linux desktop/mobile emulation;not WCAG/security/cross-browser certification.','source_sha256':hashlib.sha256((ROOT/'apps/web/src/main.tsx').read_bytes()).hexdigest(),'cleanup':'All Fastify/PostgreSQL launcher processes stopped in finally.'},ensure_ascii=False,indent=2));print('BROWSER PASS',len(checks),'checks')