/** Live HTTP E2E against PostgreSQL and a CI-only Judge0-compatible sandbox adapter. */
import EmbeddedPostgres from 'embedded-postgres';
import {Pool} from 'pg';
import {randomBytes} from 'node:crypto';
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import net from 'node:net';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createApp} from '../apps/api/src/app.js';
import {migrate} from '../apps/api/src/store.js';

const root=resolve('.');
const external=process.env.E2E_EXTERNAL==='true';
const judgeUrl=process.env.JUDGE0_URL||'';
if(!external&&!/^http:\/\/127\.0\.0\.1:2358\/?$/.test(judgeUrl))throw Error('LIVE_E2E_REQUIRES_LOOPBACK_CI_RUNNER');
async function freePort(){return await new Promise<number>((resolvePort,reject)=>{const server=net.createServer();server.once('error',reject);server.listen(0,'127.0.0.1',()=>{const port=(server.address() as net.AddressInfo).port;server.close(error=>error?reject(error):resolvePort(port));});});}
const pgPort=external?0:await freePort(),httpPort=external?0:await freePort();
const origin=external?(process.env.E2E_ORIGIN||''):`http://127.0.0.1:${httpPort}`;
if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))throw Error('LIVE_E2E_ORIGIN_MUST_BE_LOOPBACK');
const directory=external?'':mkdtempSync(join(tmpdir(),'codelearn-live-e2e-'));
const pgPassword=randomBytes(24).toString('hex');
const adminEmail=process.env.CLAB_ADMIN_EMAIL||'ci-owner@example.invalid',adminPassword=process.env.CLAB_ADMIN_PASSWORD||'';
if(!adminPassword)throw Error('CLAB_ADMIN_PASSWORD_REQUIRED');
const db=external?undefined:new EmbeddedPostgres({databaseDir:join(directory,'postgres'),user:'clab',password:pgPassword,port:pgPort,persistent:true,createPostgresUser:false,autoRehydrateSymlinks:true,onLog:()=>{},onError:()=>{}});
const pool=external?undefined:new Pool({host:'127.0.0.1',port:pgPort,user:'clab',password:pgPassword,database:'postgres',max:8});
type Session={cookie:string;csrf:string};
let app:Awaited<ReturnType<typeof createApp>>|undefined,started=false;
const checks:string[]=[];
function check(name:string,condition:unknown){assert.ok(condition,name);checks.push(name);}
async function startApp(){
  if(!pool)throw Error('LOCAL_E2E_DATABASE_NOT_INITIALIZED');
  app=await createApp({pool,root,origin,adminBootstrap:{email:adminEmail,password:adminPassword,displayName:'CI Owner'},judge0:{url:judgeUrl,languageId:50,enabled:true}});
  await app.listen({host:'127.0.0.1',port:httpPort});
}
async function call(method:string,path:string,payload?:unknown,session?:Session,extra:Record<string,string>={}){
  const response=await fetch(origin+path,{method,headers:{
    host:new URL(origin).host,origin,
    ...(payload===undefined?{}:{'content-type':'application/json'}),
    ...(session?{cookie:session.cookie,'x-csrf-token':session.csrf}:{}),
    ...extra,
  },body:payload===undefined?undefined:JSON.stringify(payload),redirect:'error'});
  const text=await response.text();
  let data:any={};try{data=text?JSON.parse(text):{};}catch{throw Error(`Non-JSON response ${method} ${path}: ${text.slice(0,200)}`);}
  return {status:response.status,data,headers:response.headers};
}
async function waitForHealth(){
  const deadline=Date.now()+120000;let last='not reachable';
  while(Date.now()<deadline){
    try{const result=await call('GET','/api/health');if(result.status===200&&result.data.postgres===true)return result;last=JSON.stringify(result.data);}
    catch(error){last=String(error);}
    await new Promise(resolveDelay=>setTimeout(resolveDelay,1000));
  }
  throw Error('APP_HEALTH_TIMEOUT: '+last);
}
async function login(email:string,password:string):Promise<Session>{
  const result=await call('POST','/api/auth/login',{email,password});
  assert.equal(result.status,200,JSON.stringify(result.data));
  const cookie=result.headers.get('set-cookie')?.split(';',1)[0]||'';
  assert.match(cookie,/^clab_session=[a-f0-9]{64}$/);
  return {cookie,csrf:result.data.csrfToken};
}
async function pollJob(session:Session,jobId:string,expected:string){
  const deadline=Date.now()+65000;let latest:any;
  while(Date.now()<deadline){
    const response=await call('GET',`/api/execution-jobs/${jobId}`,undefined,session);
    assert.equal(response.status,200,JSON.stringify(response.data));
    latest=response.data;
    if(!['QUEUED','RUNNING'].includes(latest.state))break;
    await new Promise(resolveDelay=>setTimeout(resolveDelay,650));
  }
  assert.equal(latest?.state,expected,JSON.stringify(latest));
  return latest;
}
const evidence=Object.fromEntries(['source','rights','statement','reference','tests','reviewer'].map(key=>[key,{status:'passed',evidence:['Synthetic fixture created only inside disposable GitHub Actions test database; not learner content.']}]));
const record={
  public:{
    id:'bt-9998',version:'ci-live-e2e-1',title:'CI-only month quarter fixture',
    statement:'Synthetic CI-only task: read month m and print its quarter.',
    input:'One integer m in [1,12].',output:'The quarter number 1..4.',
    constraints:'1 <= m <= 12.',origin:'Synthetic GitHub Actions fixture; not learner content.',
    tags:['C','ci-e2e'],difficulty:'beginner',
    examples:[{input:'1\n',output:'1\n'},{input:'12\n',output:'4\n'}],
  },
  private:{
    referenceSolution:'#include <stdio.h>\nint main(void){int m;if(scanf("%d",&m)!=1)return 1;printf("%d\\n",(m-1)/3+1);return 0;}',
    hints:['Map each group of three months to one quarter.'],
    tests:[
      {id:'month-one',input:'1\n',output:'1\n',points:30,criterionId:'correctness',visibility:'hidden'},
      {id:'month-six',input:'6\n',output:'2\n',points:30,criterionId:'correctness',visibility:'hidden'},
      {id:'month-twelve',input:'12\n',output:'4\n',points:40,criterionId:'correctness',visibility:'hidden'},
    ],
    assessment:{
      version:'1.0.0',scoringMode:'weighted-testcases',totalPoints:100,passingPoints:100,
      checker:{id:'exact-output',version:'1.0.0',normalization:'c17-stdout-v1'},
      criteria:[{id:'correctness',label:'Correctness',points:100}],
    },
  },
  evidence,
};
const correct='#include <stdio.h>\nint main(void){int m;if(scanf("%d",&m)!=1)return 1;printf("%d\\n",(m-1)/3+1);return 0;}';
async function createAttempt(session:Session){
  const result=await call('POST','/api/attempts',{exerciseId:'bt-9998',version:'ci-live-e2e-1',mode:'independent'},session);
  assert.equal(result.status,201,JSON.stringify(result.data));return result.data.id as string;
}
async function submitAndPoll(session:Session,attemptId:string,source:string,key:string,expected:string){
  const response=await call('POST','/api/submissions',{attemptId,source},session,{'idempotency-key':key});
  assert.equal(response.status,202,JSON.stringify(response.data));
  return await pollJob(session,response.data.jobId,expected);
}

try{
  if(external){
    await waitForHealth();
  }else{
    await db!.initialise();await db!.start();started=true;
    await migrate(pool!,root);
    await startApp();
  }

  const health=await call('GET','/api/health');
  check('live HTTP health reports PostgreSQL and configured CI runner',health.status===200&&health.data.postgres===true&&health.data.executionConfigured===true&&health.data.executionOptIn===true);
  const admin=await login(adminEmail,adminPassword);
  check('owner admin authenticates through real HTTP and receives session cookie',true);
  const imported=await call('POST','/api/admin/catalog/import',{records:[record]},admin);
  assert.equal(imported.status,200,JSON.stringify(imported.data));
  const published=await call('POST','/api/admin/catalog/bt-9998/ci-live-e2e-1/publish',{},admin);
  assert.equal(published.status,200,JSON.stringify(published.data));
  const publicCatalog=await call('GET','/api/catalog');
  const catalogText=JSON.stringify(publicCatalog.data);
  check('synthetic exercise is published through the real publication gate',published.data.published===true&&publicCatalog.data.records.some((x:any)=>x.id==='bt-9998'));
  check('public catalogue does not expose hidden testcase inputs or expected outputs',!catalogText.includes('month-one')&&!catalogText.includes('month-six')&&!catalogText.includes('month-twelve'));

  const registered=await call('POST','/api/auth/register',{email:'ci-learner@example.invalid',password:'ci-only-learner-password-2026',displayName:'CI Learner'});
  assert.equal(registered.status,200,JSON.stringify(registered.data));
  const learnerCookie=registered.headers.get('set-cookie')?.split(';',1)[0]||'';
  const learner:Session={cookie:learnerCookie,csrf:registered.data.csrfToken};
  check('learner registration creates a persisted session through real HTTP',/^clab_session=[a-f0-9]{64}$/.test(learner.cookie));
  const me=await call('GET','/api/me',undefined,learner);
  check('learner session resolves to the expected account and role',me.status===200&&me.data.role==='learner'&&me.data.email==='ci-learner@example.invalid');

  const acceptedAttempt=await createAttempt(learner);
  const saved=await call('PUT',`/api/attempts/${acceptedAttempt}/draft`,{source:correct,revision:0},learner);
  check('learner draft is saved to PostgreSQL with revision CAS',saved.status===200&&saved.data.revision===1);
  const accepted=await submitAndPoll(learner,acceptedAttempt,correct,'ci-live-accepted-0001','ACCEPTED');
  check('real C17 source compiles and executes inside the cgroup-v2 sandbox for all hidden cases',accepted.result?.testsPassed===3&&accepted.result?.testsTotal===3);
  check('weighted grading returns the full 100-point rubric summary',accepted.result?.score===100&&accepted.result?.scoreTotal===100&&accepted.result?.scorePercentage===100);
  const progress=await call('GET','/api/progress',undefined,learner);
  check('accepted independent submission persists learner progress',progress.status===200&&progress.data.independent.some((x:any)=>x.exercise_id==='bt-9998'));

  const wrongAttempt=await createAttempt(learner);
  const wrong=await submitAndPoll(learner,wrongAttempt,'#include <stdio.h>\nint main(void){puts("1");return 0;}','ci-live-wrong-0001','WRONG_ANSWER');
  check('wrong C solution is graded WRONG_ANSWER with a partial weighted score',wrong.result?.testsPassed===1&&wrong.result?.score===30&&wrong.result?.scoreTotal===100);

  const compileAttempt=await createAttempt(learner);
  const compileError=await submitAndPoll(learner,compileAttempt,'int main(void) { this is not valid C; }','ci-live-compile-0001','COMPILE_ERROR');
  check('invalid C source is reported as COMPILE_ERROR rather than accepted',typeof compileError.result?.compileOutput==='string'&&compileError.result.compileOutput.length>0);

  const isolationAttempt=await createAttempt(learner);
  const isolationSource='#include <stdio.h>\n#include <unistd.h>\n#include <sys/socket.h>\n#include <arpa/inet.h>\nint main(void){FILE*f=fopen("/etc/passwd","r");if(f){fclose(f);return 1;}int s=socket(AF_INET,SOCK_STREAM,0);if(s<0)return 0;struct sockaddr_in a={0};a.sin_family=AF_INET;a.sin_port=htons(80);inet_pton(AF_INET,"1.1.1.1",&a.sin_addr);int r=connect(s,(struct sockaddr*)&a,sizeof(a));close(s);return r==0?2:0;}';
  const isolationResponse=await call('POST','/api/runs',{attemptId:isolationAttempt,source:isolationSource},learner,{'idempotency-key':'ci-live-isolation-0001'});
  assert.equal(isolationResponse.status,202,JSON.stringify(isolationResponse.data));
  const isolation=await pollJob(learner,isolationResponse.data.jobId,'FINISHED');
  check('sandbox cannot read host /etc/passwd or reach an external network address',isolation.result?.exitCode===0);

  const timeoutAttempt=await createAttempt(learner);
  const timeoutResponse=await call('POST','/api/runs',{attemptId:timeoutAttempt,source:'int main(void){volatile unsigned long n=0;for(;;)n++;return 0;}'},learner,{'idempotency-key':'ci-live-timeout-0001'});
  assert.equal(timeoutResponse.status,202,JSON.stringify(timeoutResponse.data));
  const timeout=await pollJob(learner,timeoutResponse.data.jobId,'TIME_LIMIT_EXCEEDED');
  check('infinite-loop run is stopped by the sandbox CPU/wall limit',timeout.state==='TIME_LIMIT_EXCEEDED');

  const memoryAttempt=await createAttempt(learner);
  const memorySource='#include <stddef.h>\n#include <stdlib.h>\nint main(void){size_t n=256u*1024u*1024u;volatile unsigned char*p=malloc(n);if(!p)return 3;for(size_t i=0;i<n;i+=4096)p[i]=1;return p[n-1]?0:4;}';
  const memoryResponse=await call('POST','/api/runs',{attemptId:memoryAttempt,source:memorySource},learner,{'idempotency-key':'ci-live-memory-0001'});
  assert.equal(memoryResponse.status,202,JSON.stringify(memoryResponse.data));
  const memory=await pollJob(learner,memoryResponse.data.jobId,'RUNTIME_ERROR');
  check('cgroup memory.max kills a process that touches 256 MiB under the 128 MiB sandbox cap',memory.result?.stderr?.includes('Memory Limit Exceeded')&&typeof memory.result?.memory==='number'&&memory.result.memory>=64*1024*1024&&memory.result.memory<=160*1024*1024);

  const outputAttempt=await createAttempt(learner);
  const outputResponse=await call('POST','/api/runs',{attemptId:outputAttempt,source:'#include <stdio.h>\nint main(void){for(int i=0;i<512*1024;i++)if(putchar(65)==EOF)return 2;return 0;}'},learner,{'idempotency-key':'ci-live-output-0001'});
  assert.equal(outputResponse.status,202,JSON.stringify(outputResponse.data));
  const output=await pollJob(learner,outputResponse.data.jobId,'RUNTIME_ERROR');
  check('RLIMIT_FSIZE stops output above 256 KiB and returns an explicit output-limit verdict',output.result?.outputLimitExceeded===true&&output.result?.stderr?.includes('Output Limit Exceeded')&&Buffer.byteLength(output.result?.stdout||'')<=256*1024);

  const pidAttempt=await createAttempt(learner);
  const pidSource = `#define _POSIX_C_SOURCE 200809L
#include <errno.h>
#include <stdio.h>
#include <time.h>
#include <sys/types.h>
#include <sys/wait.h>
#include <unistd.h>
int main(void) {
  int made = 0;
  for (int i = 0; i < 32; i++) {
    pid_t p = fork();
    if (p == 0) {
      struct timespec delay = {0, 100000000};
      nanosleep(&delay, NULL);
      _exit(0);
    }
    if (p < 0) {
      if (errno == EAGAIN) break;
      return 2;
    }
    made++;
  }
  for (int i = 0; i < made; i++) if (wait(NULL) < 0) return 3;
  printf("%d", made);
  putchar(10);
  return 0;
}`;
  const pidResponse=await call('POST','/api/runs',{attemptId:pidAttempt,source:pidSource},learner,{'idempotency-key':'ci-live-pids-0001'});
  assert.equal(pidResponse.status,202,JSON.stringify(pidResponse.data));
  const pidResult=await pollJob(learner,pidResponse.data.jobId,'FINISHED');
  const createdChildren=Number.parseInt(pidResult.result?.stdout||'',10);
  check('pids.max caps child creation below 32 processes without destabilizing the runner',Number.isInteger(createdChildren)&&createdChildren>=8&&createdChildren<32);

  const other=await call('POST','/api/auth/register',{email:'ci-other@example.invalid',password:'ci-only-other-password-2026',displayName:'Other Learner'});
  assert.equal(other.status,200,JSON.stringify(other.data));
  const otherSession:Session={cookie:other.headers.get('set-cookie')?.split(';',1)[0]||'',csrf:other.data.csrfToken};
  const denied=await call('GET',`/api/attempts/${acceptedAttempt}`,undefined,otherSession);
  check('cross-account attempt access is denied',denied.status===404);

  const sourceSnapshot=await call('GET',`/api/execution-jobs/${accepted.jobId}/source`,undefined,learner);
  check('execution source snapshot is retrievable only by its owner and remains hash-addressed',sourceSnapshot.status===200&&sourceSnapshot.data.contentSha256?.length===64&&sourceSnapshot.data.source===correct);
  check('learner-visible result contains no private testcase identifiers or expected outputs',!JSON.stringify(accepted).includes('month-one')&&!JSON.stringify(accepted).includes('month-six'));

  const browser=spawnSync('python3',[join(root,'tests/live-browser.py')],{cwd:root,env:{...process.env,E2E_ORIGIN:origin},encoding:'utf8',timeout:120000});
  assert.equal(browser.status,0,`Live browser E2E failed.\n${browser.stdout}\n${browser.stderr}`);
  check('real Chromium learner flow completes login, catalogue, Run, Submit/Accepted, progress and reload/resume',browser.stdout.includes('PASS: real browser login'));

  if(external){
    const containerName=process.env.E2E_CONTAINER_NAME||'';
    assert.ok(containerName,'E2E_CONTAINER_NAME is required for container restart test');
    const restarted=spawnSync('docker',['restart','--time','30',containerName],{cwd:root,encoding:'utf8',timeout:60000});
    assert.equal(restarted.status,0,`Docker app restart failed.\n${restarted.stdout}\n${restarted.stderr}`);
    await waitForHealth();
  }else{
    await app!.close();app=undefined;
    await startApp();
  }
  const afterRestart=await call('GET',`/api/attempts/${acceptedAttempt}`,undefined,learner);
  check('database-backed learner session and attempt survive application restart',afterRestart.status===200&&afterRestart.data.draft.source===correct);
  const afterRestartProgress=await call('GET','/api/progress',undefined,learner);
  check('accepted progress survives application restart',afterRestartProgress.status===200&&afterRestartProgress.data.independent.some((x:any)=>x.exercise_id==='bt-9998'));

  const runnerUnit=process.env.E2E_RUNNER_SYSTEMD_UNIT||'';
  if(runnerUnit){
    if(!/^[A-Za-z0-9_.@:-]+\.service$/.test(runnerUnit))throw Error('E2E_RUNNER_SYSTEMD_UNIT_INVALID');
    const unavailableAttempt=await createAttempt(learner);
    const stop=spawnSync('sudo',['systemctl','stop',runnerUnit],{cwd:root,encoding:'utf8',timeout:15000});
    assert.equal(stop.status,0,'Could not stop CI runner: '+stop.stderr);
    const unavailable=await call('POST','/api/runs',{attemptId:unavailableAttempt,source:correct},learner,{'idempotency-key':'ci-live-runner-down-0001'});
    let unavailableJob:any;
    for(let attempt=0;attempt<12;attempt++){
      if(unavailable.status!==202||!unavailable.data.jobId)break;
      unavailableJob=await call('GET','/api/execution-jobs/'+unavailable.data.jobId,undefined,learner);
      if(unavailableJob.status===200&&unavailableJob.data.state==='SYSTEM_FAILED')break;
      await new Promise(resolve=>setTimeout(resolve,550));
    }
    const failedAttempt=await call('GET','/api/attempts/'+unavailableAttempt,undefined,learner);
    check('runner outage returns durable HTTP 202 acceptance with a job ID before async dispatch',unavailable.status===202&&typeof unavailable.data.jobId==='string');
    check('runner outage is reconciled asynchronously to SYSTEM_FAILED without a fabricated learner verdict',unavailableJob?.status===200&&unavailableJob.data.state==='SYSTEM_FAILED'&&unavailableJob.data.result?.error==='RUNNER_SUBMISSION_UNCONFIRMED'&&failedAttempt.status===200&&failedAttempt.data.jobs[0]?.state==='SYSTEM_FAILED'&&failedAttempt.data.jobs[0]?.result?.error==='RUNNER_SUBMISSION_UNCONFIRMED');
  }

  const report={status:'PASS',checkCount:checks.length,checks,runtime:external?'CodeLearn production Docker image + persistent named volume in ephemeral GitHub Actions':'Fastify process + embedded PostgreSQL',runner:process.env.E2E_RUNNER_KIND||'Judge0-compatible CI adapter',judge0Ce:'not exercised; production provider remains a separate gate'};
  mkdirSync(join(root,'evidence'),{recursive:true});writeFileSync(join(root,'evidence/live-e2e.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
}catch(error){
  const report={status:'FAIL',checkCount:checks.length,checks,error:error instanceof Error?error.stack:String(error)};
  mkdirSync(join(root,'evidence'),{recursive:true});writeFileSync(join(root,'evidence/live-e2e.json'),JSON.stringify(report,null,2)+'\n');
  console.error(JSON.stringify(report,null,2));
  process.exitCode=1;
}finally{
  if(app)await app.close().catch(()=>{});
  if(pool)await pool.end().catch(()=>{});
  if(started&&db)await db.stop().catch(()=>{});
  if(directory)rmSync(directory,{recursive:true,force:true});
}
