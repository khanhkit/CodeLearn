from pathlib import Path
import subprocess,os,socket,time,select,json,hashlib
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
def port():
 s=socket.socket();s.bind(('127.0.0.1',0));p=s.getsockname()[1];s.close();return p
checks=[];errors=[]
def check(name):checks.append({'name':name,'status':'passed'})
def launch(fixture):
 http_port,pg_port=port(),port()
 while pg_port==http_port:pg_port=port()
 env={**os.environ,'PORT':str(http_port),'CLAB_PG_PORT':str(pg_port),'CLAB_TEST_FIXTURE':'yes' if fixture else 'no'}
 p=subprocess.Popen(['node','--import','tsx/esm','tools/browser-fixture-server.ts'],cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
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
def set_editor_source(page,value):
 editor=page.locator('#editor')
 editor.evaluate("(element,value)=>{const setter=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;setter.call(element,value);element.dispatchEvent(new Event('input',{bubbles:true}));}",value)
 expect(editor).to_have_value(value)
screens=ROOT/'evidence/screens';screens.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 # Let the pinned Playwright package resolve its own browser-cache layout; the
 # directory names differ between Playwright releases and Linux distributions.
 browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
 p,url=launch(False)
 try:
  context=browser.new_context(viewport={'width':1440,'height':1000});page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url)
  expect(page.get_by_text('Catalogue chưa có bài được duyệt',exact=True)).to_be_visible(timeout=15000);check('real empty catalog honest,no fabricated exercises')
  page.get_by_label('Email').fill('owner@test.invalid');page.get_by_label('Mật khẩu').fill('temporary-browser-test-password');page.locator('.login > button').click()
  expect(page.get_by_text('Đăng nhập thành công.',exact=True)).to_be_visible(timeout=10000);expect(page.get_by_role('button',name='Đăng xuất')).to_be_visible();expect(page.get_by_role('heading',name='Quản trị catalogue')).to_be_visible();check('owner authentication and admin role work')
  assert next(c for c in context.cookies() if c['name']=='clab_session')['httpOnly'];check('HttpOnly session cookie browser verified')
  page.screenshot(path=str(screens/'empty-desktop.png'),full_page=True)
  for w in [900,390,375]:
   page.set_viewport_size({'width':w,'height':900});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');check('responsive empty '+str(w))
  page.screenshot(path=str(screens/'empty-mobile.png'),full_page=True);context.close()
 finally:stop(p)
 p,url=launch(True)
 try:
  context=browser.new_context(viewport={'width':1440,'height':1000},accept_downloads=True);page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url)
  page.route('**/api/progress',lambda route:route.fulfill(status=200,content_type='application/json',body=json.dumps({'independent':[{'exercise_id':'bt-0001','exercise_version':'TEST-ONLY','title':'Browser independent fixture','classification':'independent','completed_at':'2026-12-06T00:00:00Z'}],'guided':[{'exercise_id':'bt-9002','exercise_version':'1','title':'Browser guided fixture','classification':'guided','completed_at':'2026-12-05T00:00:00Z'}]})))
  page.get_by_label('Email').fill('owner@test.invalid');page.get_by_label('Mật khẩu').fill('temporary-browser-test-password');page.locator('.login > button').click()
  expect(page.locator('.progress-list li').filter(has_text='Browser independent fixture')).to_be_visible(timeout=10000);expect(page.locator('.progress-list li').filter(has_text='Browser guided fixture')).to_be_visible();expect(page.locator('.progress-counts > div').nth(0).locator('strong')).to_have_text('1');expect(page.locator('.progress-counts > div').nth(1).locator('strong')).to_have_text('1');expect(page.locator('.progress-kind.guided')).to_contain_text('Có hướng dẫn');check('authenticated progress panel renders independent and guided completion from API')
  expect(page.get_by_role('button',name='TEST FIXTURE',exact=False)).to_be_visible(timeout=15000);expect(page.locator('.task').filter(has_text='bt-0001')).to_contain_text('Hoàn thành độc lập');page.locator('#search').fill('loops');expect(page.locator('.task')).to_have_count(1);page.locator('#search').fill('vong-lap');expect(page.locator('.task')).to_have_count(1);page.locator('#search').click();page.locator('#search').press('Control+A');page.locator('#search').press('Backspace');expect(page.locator('.catalog-entry')).to_have_count(3);check('catalogue search matches tags case-insensitively and ignores Vietnamese diacritics and clears via keyboard');page.locator('.catalog-entry').nth(2).locator('.task').click();expect(page.locator('.publication-checklist')).to_be_visible();expect(page.locator('.publication-checklist')).to_contain_text('0/6 gates ready');expect(page.locator('.publication-checklist')).to_contain_text('Source provenance');page.locator('.catalog-entry').nth(2).get_by_role('button',name='Publish').click();expect(page.locator('#message')).to_contain_text('PUBLICATION_GATE_INCOMPLETE');check('admin publication checklist mirrors the server gate and incomplete draft remains unpublished')
  def attempt_history(route):
   if route.request.method=='GET':
    response=route.fetch();payload=response.json()
    if payload.get('id'):
     payload['jobs']=[{'id':'00000000-0000-4000-8000-000000000102','kind':'submit','state':'ACCEPTED','result':{'testsPassed':2,'testsTotal':2},'createdAt':'2026-12-06T00:02:00Z','snapshotId':'snapshot-2','sourceHash':'b'*64},{'id':'00000000-0000-4000-8000-000000000101','kind':'run','state':'FINISHED','result':{'stdout':'previous output','exitCode':0},'createdAt':'2026-12-06T00:01:00Z','snapshotId':'snapshot-1','sourceHash':'a'*64}]
     payload['job']=payload['jobs'][0]
    route.fulfill(response=response,body=json.dumps(payload))
   else:route.continue_()
  page.route('**/api/attempts/*',attempt_history)
  page.route('**/api/execution-jobs/*/source',lambda route:route.fulfill(status=200,content_type='application/json',body=json.dumps({'source':'/* historical snapshot */\nint main(void){return 0;}','contentSha256':'a'*64,'createdAt':'2026-12-06T00:01:00Z'})))
  page.locator('.task').filter(has_text='bt-0001').click();expect(page.locator('.job-history')).to_contain_text('2 gần nhất');expect(page.locator('.job-history')).to_contain_text('Run · FINISHED');page.locator('.job-history').locator('summary').click();expect(page.locator('.job-history')).to_contain_text('SHA-256');page.locator('.job-history').get_by_role('button',name='Run · FINISHED').click();expect(page.locator('.job-panel')).to_contain_text('Run đã hoàn tất');check('attempt history shows bounded Run/Submit results and lets learner reopen an earlier result');
  with page.expect_download() as historical_download:page.locator('.job-history').get_by_role('button',name='Tải code').last.click()
  assert historical_download.value.suggested_filename=='bt-0001-00000000.c';check('learner can download the exact source snapshot associated with a historical execution');expect(page.locator('.examples-panel')).to_be_visible();expect(page.locator('.example-case').first).to_contain_text('1');check('published problem renders public input/output examples');expect(page.locator('.assessment-panel')).to_contain_text('Correctness');expect(page.locator('.assessment-panel')).to_contain_text('100 điểm');expect(page.locator('.private-review')).to_contain_text('fixture-case-1');expect(page.locator('.private-review')).to_contain_text('100 điểm');check('published problem renders the versioned rubric while admin QA shows testcase weight metadata');expect(page.locator('.review-evidence')).to_be_visible();check('admin review evidence panel visible for draft metadata');expect(page.locator('.private-review')).to_be_visible();expect(page.locator('.private-review')).to_contain_text('Reviewed hints · 5');check('admin private QA review panel includes the reviewed hint ladder');expect(page.locator('.ai-response .markdown-body')).to_contain_text('AI provider chưa được kết nối.');expect(page.locator('.ai-response')).to_be_visible();check('AI Markdown area is labelled as an unconnected preview');expect(page.locator('#editor')).to_be_enabled();check('synthetic temporary test fixture opens attempt')
  expect(page.locator('.recent-attempts')).to_contain_text('TEST FIXTURE — không phải bài phục hồi');page.locator('.recent-attempts').get_by_role('button',name='Mở lại').click();expect(page.locator('#editor')).to_be_enabled();check('recent attempt list resumes the exact persisted attempt')
  set_editor_source(page,'int main(void){return 0;}');expect(page.locator('.draft-status')).to_contain_text('Có thay đổi chưa lưu');page.locator('#editor').evaluate('(editor)=>editor.setSelectionRange(0,0)');page.locator('#editor').press('Tab');expect(page.locator('#editor')).to_have_value('    int main(void){return 0;}');check('code editor inserts four spaces for Tab')
  navigation_source='/* auto-save on problem navigation */ int main(void){return 7;}'
  set_editor_source(page,navigation_source);expect(page.locator('.draft-status')).to_contain_text('Có thay đổi chưa lưu');
  with page.expect_request(lambda request:request.method=='PUT' and request.url.endswith('/draft')) as navigation_save:page.get_by_role('button',name='SECOND FIXTURE',exact=False).click()
  assert navigation_save.value.post_data_json['source']==navigation_source;expect(page.locator('article h2')).to_have_text('SECOND FIXTURE — navigation');page.locator('.recent-attempts li').filter(has_text='bt-0001').get_by_role('button',name='Mở lại').click();expect(page.locator('#editor')).to_have_value(navigation_source);check('switching problems auto-saves and exact resume restores the prior source')
  set_editor_source(page,'/* browser persistence */\nint main(void){return 0;}');expect(page.locator('.draft-status')).to_contain_text('Có thay đổi chưa lưu');assert page.evaluate("() => { const e = new Event('beforeunload', {cancelable:true}); window.dispatchEvent(e); return e.defaultPrevented; }");check('unsaved editor changes activate the beforeunload guard');page.locator('#editor').press('Control+s');expect(page.locator('#message')).to_contain_text('Đã lưu nháp PostgreSQL');expect(page.locator('.draft-status')).to_contain_text('Nháp đã đồng bộ');check('Ctrl+S saves the draft through revision CAS and updates dirty-state feedback')
  page.reload();page.locator('.task').filter(has_text='bt-0001').click();expect(page.locator('#editor')).to_have_value('/* browser persistence */\nint main(void){return 0;}');check('reload retrieves DB draft')
  page2=context.new_page();page2.goto(url);page2.locator('.task').filter(has_text='bt-0001').click();page2.get_by_role('button',name='Mở gợi ý tiếp theo').click();expect(page2.locator('#help-state')).to_contain_text('Có hướng dẫn');expect(page2.locator('.hint-panel')).to_contain_text('Browser hint level 1: restate the goal.');expect(page2.locator('.recent-attempts li').filter(has_text='bt-0001')).to_contain_text('Có hướng dẫn');page2.close();page.reload();page.locator('.task').filter(has_text='bt-0001').click();expect(page.locator('#help-state')).to_contain_text('Có hướng dẫn');expect(page.locator('.recent-attempts li').filter(has_text='bt-0001')).to_contain_text('Có hướng dẫn');check('CSRF token shared safely across tabs; hint exposure and guided classification persist across reload')
  auto_saved='/* auto-save before Run */\nint main(void){return 0;}'
  set_editor_source(page,auto_saved);page.get_by_role('button',name='Run',exact=True).click();expect(page.locator('#message')).to_contain_text('Code chưa được gửi đi');assert page.evaluate("() => !Object.keys(localStorage).some(key=>key.startsWith('clab-execution:'))");page.reload();page.locator('.task').filter(has_text='bt-0001').click();expect(page.locator('#editor')).to_have_value(auto_saved);check('Run auto-saves the current draft before sandbox admission')
  page.route('**/api/attempts/*/draft',lambda route:route.fulfill(status=409,content_type='application/json',body='{"error":"REVISION_CONFLICT"}'))
  dispatched=[]
  page.route('**/api/runs',lambda route:(dispatched.append(route.request.url),route.fulfill(status=503,content_type='application/json',body='{"error":"RUNNER_SUBMISSION_UNCONFIRMED"}')))
  set_editor_source(page,'/* stale concurrent editor */\nint main(void){return 1;}');page.get_by_role('button',name='Run',exact=True).click();expect(page.locator('#message')).to_contain_text('REVISION_CONFLICT');assert not dispatched;expect(page.locator('.draft-status')).to_contain_text('Có thay đổi chưa lưu');expect(page.locator('.draft-conflict')).to_be_visible();assert page.evaluate("() => !Object.keys(localStorage).some(key=>key.startsWith('clab-execution:'))");check('draft CAS conflict blocks Run and preserves unsaved editor source')
  with page.expect_download():page.locator('.draft-conflict').get_by_role('button',name='Tải bản local (.c)').click()
  page.unroute('**/api/attempts/*/draft');page.locator('.draft-conflict').get_by_role('button',name='Tải bản server mới (bỏ local)').click();expect(page.locator('#editor')).to_have_value(auto_saved);expect(page.locator('.draft-status')).to_contain_text('Nháp đã đồng bộ');check('CAS conflict recovery preserves a downloadable local copy and requires explicit server-draft replacement')
  page.unroute('**/api/runs')
  double_click_keys=[]
  def double_click_run(route):
   double_click_keys.append(route.request.headers.get('idempotency-key'));time.sleep(0.2);route.fulfill(status=503,content_type='application/json',body='{"error":"RUNNER_SUBMISSION_UNCONFIRMED"}')
  page.route('**/api/runs',double_click_run)
  page.get_by_role('button',name='Run',exact=True).evaluate('(button)=>{button.click();button.click();}')
  expect(page.locator('#message')).to_contain_text('Provider không xác nhận đã nhận job');assert len(double_click_keys)==1;check('rapid duplicate Run clicks cannot dispatch two requests while the first digest or request is in flight')
  page.unroute('**/api/runs')
  retry_keys=[]
  def fail_run(route):
   retry_keys.append(route.request.headers.get('idempotency-key'));route.fulfill(status=503,content_type='application/json',body='{"error":"RUNNER_SUBMISSION_UNCONFIRMED"}')
  page.route('**/api/runs',fail_run)
  page.get_by_role('button',name='Run',exact=True).click();expect(page.locator('#message')).to_contain_text('Provider không xác nhận đã nhận job')
  page.get_by_role('button',name='Run',exact=True).click();expect(page.locator('#message')).to_contain_text('Provider không xác nhận đã nhận job')
  assert len(retry_keys)==2 and retry_keys[0]==retry_keys[1];check('Run retry reuses the same idempotency key after a failed response')
  page.unroute('**/api/runs')
  replay_keys=[]
  def replay_run(route):
   replay_keys.append(route.request.headers.get('idempotency-key'))
   if len(replay_keys)==1:route.fulfill(status=503,content_type='application/json',body='{"error":"RUNNER_SUBMISSION_UNCONFIRMED"}')
   else:route.fulfill(status=202,content_type='application/json',body=json.dumps({'jobId':'00000000-0000-4000-8000-000000000001','state':'SYSTEM_FAILED','result':{'error':'RUNNER_SUBMISSION_UNCONFIRMED'},'replayed':True}))
  page.route('**/api/runs',replay_run)
  page.get_by_role('button',name='Run',exact=True).click();expect(page.locator('#message')).to_contain_text('Provider không xác nhận đã nhận job')
  page.get_by_role('button',name='Run',exact=True).click();expect(page.locator('#message')).to_contain_text('khôi phục kết quả Run trước đó');expect(page.locator('#message')).to_contain_text('không gửi lại code');assert len(replay_keys)==2 and replay_keys[0]==replay_keys[1];check('ambiguous dispatch retry reports the stored terminal replay and never claims a new queued execution')
  page.unroute('**/api/runs')
  reload_keys=[]
  def replay_after_reload(route):
   reload_keys.append(route.request.headers.get('idempotency-key'))
   if len(reload_keys)==1:route.fulfill(status=503,content_type='application/json',body='{"error":"RUNNER_SUBMISSION_UNCONFIRMED"}')
   else:route.fulfill(status=202,content_type='application/json',body=json.dumps({'jobId':'00000000-0000-4000-8000-000000000002','state':'SYSTEM_FAILED','result':{'error':'RUNNER_SUBMISSION_UNCONFIRMED'},'replayed':True}))
  page.route('**/api/runs',replay_after_reload)
  page.get_by_role('button',name='Run',exact=True).click();expect(page.locator('#message')).to_contain_text('Provider không xác nhận đã nhận job')
  pending_records=page.evaluate("() => Object.keys(localStorage).filter(key=>key.startsWith('clab-execution:')).map(key=>({key,value:localStorage.getItem(key)}))")
  assert len(pending_records)==1 and 'int main' not in json.dumps(pending_records);check('pending idempotency metadata stores only a payload digest and key, never source code')
  page.reload();page.locator('.task').filter(has_text='bt-0001').click();page.get_by_role('button',name='Run',exact=True).click();expect(page.locator('#message')).to_contain_text('khôi phục kết quả Run trước đó');assert len(reload_keys)==2 and reload_keys[0]==reload_keys[1]
  assert page.evaluate("() => Object.keys(localStorage).some(key=>key.startsWith('clab-execution:'))") is False;check('ambiguous Run dispatch survives a page reload with the same key and clears it after replay')
  page.unroute('**/api/runs')
  page.get_by_role('button',name='Run',exact=True).click();expect(page.locator('#message')).to_contain_text('Code chưa được gửi đi');assert page.evaluate("() => !Object.keys(localStorage).some(key=>key.startsWith('clab-execution:'))");check('runner fails closed and explains that no code was dispatched without sandbox configuration')
  fake_job='00000000-0000-4000-8000-000000000001'
  page.route('**/api/runs',lambda route:route.fulfill(status=200,content_type='application/json',body=json.dumps({'jobId':fake_job,'state':'QUEUED','snapshotId':'snapshot-run','sourceHash':'c'*64})))
  page.route('**/api/execution-jobs/*',lambda route:route.fulfill(status=200,content_type='application/json',body=json.dumps({'jobId':fake_job,'state':'COMPILE_ERROR','result':{'compileOutput':'main.c:3: error: expected ;'}})))
  page.get_by_role('button',name='Run',exact=True).click();expect(page.locator('.job-history')).to_contain_text('Run · QUEUED');
  if not page.locator('.job-history').evaluate('(details)=>details.open'):page.locator('.job-history').locator('summary').click()
  expect(page.locator('.job-history').get_by_role('button',name='Tải code')).to_have_count(3);expect(page.locator('.job-feedback')).to_contain_text('Đang chờ sandbox');page.get_by_role('button',name='Cập nhật kết quả').click();expect(page.locator('.job-feedback')).to_contain_text('Không biên dịch được');expect(page.locator('.output.error-output')).to_contain_text('main.c:3: error: expected ;');check('execution feedback distinguishes compile failure and preserves actual compiler diagnostic')
  page.unroute('**/api/runs');page.unroute('**/api/execution-jobs/*')
  page.get_by_role('button',name='Bắt đầu lượt mới').click();expect(page.locator('#editor')).to_have_value('#include <stdio.h>\n\nint main(void) {\n    return 0;\n}\n');expect(page.locator('.recent-attempts li').filter(has_text='bt-0001')).to_have_count(2);check('new practice attempt starts from the template and preserves earlier attempt history')
  with page.expect_download() as d:page.get_by_role('button',name='Tải .c').click()
  assert d.value.suggested_filename=='bt-0001.c';check('draft download')
  page.screenshot(path=str(screens/'test-fixture-desktop.png'),full_page=True)
  logout_source='/* auto-save before logout */\nint main(void){return 9;}'
  set_editor_source(page,logout_source)
  page.route('**/api/auth/session',lambda route:route.fulfill(status=503,content_type='application/json',body='{"error":"TEST_LOGOUT_FAILURE"}'))
  page.get_by_role('button',name='Đăng xuất').click();expect(page.locator('#message')).to_contain_text('TEST_LOGOUT_FAILURE');expect(page.locator('.account-bar')).to_contain_text('owner_admin');expect(page.locator('.draft-status')).to_contain_text('Nháp đã đồng bộ');check('logout auto-saves draft and failed revocation preserves authenticated UI and CSRF state')
  page.unroute('**/api/auth/session');page.reload();page.locator('.task').filter(has_text='bt-0001').click();expect(page.locator('#editor')).to_have_value(logout_source);check('logout auto-save survives reload after session revocation failure')
  for w in [390,375]:
   page.set_viewport_size({'width':w,'height':900});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');check('responsive editor '+str(w))
  context.close()
 finally:stop(p)
 version=browser.version;browser.close()
assert not errors,errors
(ROOT/'evidence/browser-tests.json').write_text(json.dumps({'status':'passed','checks':checks,'browser':'Chromium '+version,'page_errors':errors,'fixture':'Synthetic fixture ONLY temporary test DB;catalog remains otherwise empty.','scope':'Linux desktop/mobile emulation;not WCAG/security/cross-browser certification.','source_sha256':hashlib.sha256((ROOT/'apps/web/src/main.tsx').read_bytes()).hexdigest(),'cleanup':'All Fastify/PostgreSQL launcher processes stopped in finally.'},ensure_ascii=False,indent=2));print('BROWSER PASS',len(checks),'checks')