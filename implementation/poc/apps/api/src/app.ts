import Fastify from 'fastify';
import type {Pool} from 'pg';
import {randomBytes,randomUUID,scryptSync,timingSafeEqual} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {hash,importReviewedCatalog} from './store.js';

type Role='owner_admin'|'learner';
type Identity={id:string;role:Role;csrf:string;token:string};
type Bootstrap={code:string;id:string;role:Role};
type AdminBootstrap={email:string;password:string;displayName?:string};
type JudgeConfig={url:string;token?:string;languageId:number};
declare module 'fastify'{interface FastifyRequest{identity:Identity|null}}
const fail=(status:number,message:string)=>Object.assign(new Error(message),{statusCode:status});
const same=(a:string,b:string)=>Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const emailPattern=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const sourceOk=(s:string)=>typeof s==='string'&&Buffer.byteLength(s)<=32768&&s.trim().length>0;
function passwordHash(password:string){
  const salt=randomBytes(16),derived=scryptSync(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024});
  return `scrypt$32768$8$1$${salt.toString('hex')}$${derived.toString('hex')}`;
}
function passwordVerify(password:string,encoded:string){
  const [kind,n,r,p,salt,digest]=encoded.split('$');
  if(kind!=='scrypt'||!salt||!digest)return false;
  const actual=scryptSync(password,Buffer.from(salt,'hex'),64,{N:Number(n),r:Number(r),p:Number(p),maxmem:64*1024*1024});
  const expected=Buffer.from(digest,'hex');
  return actual.length===expected.length&&timingSafeEqual(actual,expected);
}
const safeText=(value:unknown,max=16000)=>typeof value==='string'?value.slice(0,max):'';
const normalizeOutput=(s:string)=>s.replace(/\r\n/g,'\n').replace(/[ \t]+\n/g,'\n').replace(/\n+$/,'');
export async function createApp({pool,root,origin,bootstrap=[],adminBootstrap,judge0}:{pool:Pool;root:string;origin:string;bootstrap?:Bootstrap[];adminBootstrap?:AdminBootstrap;judge0?:JudgeConfig}){
  const app=Fastify({logger:false,bodyLimit:65536,requestTimeout:10000,ajv:{customOptions:{removeAdditional:false}}});
  app.decorateRequest('identity',null);
  const legacyCodes=new Map(bootstrap.map(b=>[hash(b.code),b]));
  const limits=new Map<string,{n:number;until:number}>();
  const rate=(key:string,max:number,windowMs:number)=>{
    const now=Date.now(),prior=limits.get(key);
    if(prior&&prior.until>now&&prior.n>=max)throw fail(429,'RATE_LIMIT');
    limits.set(key,{n:prior&&prior.until>now?prior.n+1:1,until:now+windowMs});
  };
  for(const b of bootstrap){
    await pool.query('INSERT INTO clab_recreated.users(id,role) VALUES($1,$2) ON CONFLICT DO NOTHING',[b.id,b.role]);
    const role=await pool.query('SELECT role FROM clab_recreated.users WHERE id=$1',[b.id]);
    if(role.rows[0]?.role!==b.role)throw Error('ROLE_CONFLICT');
  }
  if(adminBootstrap){
    if(!emailPattern.test(adminBootstrap.email)||adminBootstrap.password.length<14)throw Error('ADMIN_BOOTSTRAP_INVALID');
    const existing=await pool.query('SELECT id,role FROM clab_recreated.users WHERE lower(email)=lower($1)',[adminBootstrap.email]);
    if(existing.rowCount){
      if(existing.rows[0].role!=='owner_admin')throw Error('ADMIN_EMAIL_ROLE_CONFLICT');
    }else{
      await pool.query('INSERT INTO clab_recreated.users(id,role,email,password_hash,display_name) VALUES($1,\'owner_admin\',$2,$3,$4)',[randomUUID(),adminBootstrap.email,passwordHash(adminBootstrap.password),adminBootstrap.displayName||'Owner']);
    }
  }
  app.setErrorHandler((e,_req,reply)=>{
    const x=e as Error&{statusCode?:number;validation?:unknown};
    const status=x.statusCode||500;
    const safe503=['JUDGE0_NOT_CONFIGURED','RUNNER_UNAVAILABLE','RUNNER_INVALID_RESPONSE'];reply.code(status).send({error:x.validation?'INVALID_REQUEST':status>=500&&!(status===503&&safe503.includes(x.message))?'SERVICE_UNAVAILABLE':x.message});
  });
  app.addHook('onRequest',async(req,reply)=>{
    reply.headers({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self';script-src 'self';style-src 'self';connect-src 'self';object-src 'none';base-uri 'none';frame-ancestors 'none'"});
    if(req.headers.host!==new URL(origin).host||req.headers.origin&&req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site')throw fail(403,'ORIGIN_DENIED');
    if(!['GET','HEAD'].includes(req.method)&&req.headers.origin!==origin)throw fail(403,'ORIGIN_REQUIRED');
  });
  const cookieToken=(req:{headers:Record<string,unknown>})=>String(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('clab_session='))?.slice(13)||'';
  app.addHook('preHandler',async req=>{
    const publicRoute=req.url==='/api/health'||req.url==='/api/catalog'&&req.method==='GET'||req.url==='/api/auth/register'&&req.method==='POST'||req.url==='/api/auth/login'&&req.method==='POST'||req.url==='/api/session'&&req.method==='POST'&&legacyCodes.size>0;
    if(!req.url.startsWith('/api/')||publicRoute)return;
    const token=cookieToken(req);
    if(!/^[a-f0-9]{64}$/.test(token))throw fail(401,'AUTH_REQUIRED');
    const r=await pool.query("SELECT s.owner_id,s.csrf_hash,u.role,u.status FROM clab_recreated.sessions s JOIN clab_recreated.users u ON u.id=s.owner_id WHERE token_hash=$1 AND expires_at>now()",[hash(token)]);
    if(!r.rowCount)throw fail(401,'SESSION_EXPIRED');
    if(r.rows[0].status!=='active')throw fail(403,'ACCOUNT_RESTRICTED');
    req.identity={id:r.rows[0].owner_id,role:r.rows[0].role,csrf:r.rows[0].csrf_hash,token:hash(token)};
    if(!['GET','HEAD'].includes(req.method)&&!same(hash(String(req.headers['x-csrf-token']||'')),req.identity.csrf))throw fail(403,'CSRF_DENIED');
  });
  async function issueSession(user:{id:string;role:Role},reply:any){
    const token=randomBytes(32).toString('hex'),csrf=randomBytes(32).toString('hex');
    await pool.query("INSERT INTO clab_recreated.sessions VALUES($1,$2,$3,now()+interval '7 days')",[hash(token),user.id,hash(csrf)]);
    reply.header('Set-Cookie',`clab_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800${origin.startsWith('https:')?'; Secure':''}`);
    return {csrfToken:csrf,role:user.role};
  }
  app.get('/api/health',async()=>{
    await pool.query('SELECT 1');
    return {version:'0.6.0-poc',fastify:true,postgres:true,productionReady:false,execution:Boolean(judge0),executionProvider:judge0?'judge0-ce':'not-configured'};
  });
  app.post('/api/auth/register',{schema:{body:{type:'object',additionalProperties:false,required:['email','password','displayName'],properties:{email:{type:'string',minLength:5,maxLength:254},password:{type:'string',minLength:12,maxLength:128},displayName:{type:'string',minLength:1,maxLength:80}}}}},async(req,reply)=>{
    rate('register:'+req.ip,5,60000);
    const b=req.body as {email:string;password:string;displayName:string},email=b.email.trim().toLowerCase();
    if(!emailPattern.test(email))throw fail(400,'INVALID_EMAIL');
    const id=randomUUID();
    try{await pool.query("INSERT INTO clab_recreated.users(id,role,email,password_hash,display_name) VALUES($1,'learner',$2,$3,$4)",[id,email,passwordHash(b.password),b.displayName.trim()]);}
    catch(e){if((e as {code?:string}).code==='23505')throw fail(409,'EMAIL_ALREADY_REGISTERED');throw e;}
    return issueSession({id,role:'learner'},reply);
  });
  app.post('/api/auth/login',{schema:{body:{type:'object',additionalProperties:false,required:['email','password'],properties:{email:{type:'string',minLength:5,maxLength:254},password:{type:'string',minLength:1,maxLength:128}}}}},async(req,reply)=>{
    rate('login:'+req.ip,10,60000);
    const b=req.body as {email:string;password:string};
    const r=await pool.query("SELECT id,role,password_hash,status FROM clab_recreated.users WHERE lower(email)=lower($1)",[b.email.trim()]);
    if(!r.rowCount||!r.rows[0].password_hash||!passwordVerify(b.password,r.rows[0].password_hash))throw fail(401,'INVALID_CREDENTIALS');
    if(r.rows[0].status!=='active')throw fail(403,'ACCOUNT_RESTRICTED');
    return issueSession({id:r.rows[0].id,role:r.rows[0].role},reply);
  });
  if(legacyCodes.size){
    app.post('/api/session',{schema:{body:{type:'object',additionalProperties:false,required:['code'],properties:{code:{type:'string',minLength:32,maxLength:128}}}}},async(req,reply)=>{
      rate('bootstrap:'+req.ip,5,60000);
      const code=(req.body as {code:string}).code,b=legacyCodes.get(hash(code));
      if(!b)throw fail(401,'INVALID_CODE');
      legacyCodes.delete(hash(code));
      return issueSession({id:b.id,role:b.role},reply);
    });
  }
  app.get('/api/me',async req=>{const r=await pool.query('SELECT email,display_name FROM clab_recreated.users WHERE id=$1',[req.identity!.id]);return {id:req.identity!.id,role:req.identity!.role,email:r.rows[0]?.email||null,displayName:r.rows[0]?.display_name||null};});
  app.delete('/api/auth/session',async(req,reply)=>{
    await pool.query('DELETE FROM clab_recreated.sessions WHERE token_hash=$1',[req.identity!.token]);
    reply.header('Set-Cookie',`clab_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${origin.startsWith('https:')?'; Secure':''}`);
    return {ok:true};
  });
  app.get('/api/catalog',async()=>{
    const r=await pool.query('SELECT public_view FROM clab_recreated.exercises WHERE published=true ORDER BY id,version');
    return {records:r.rows.map(x=>x.public_view),missingOriginals:r.rowCount===0,scope:'public-published-only'};
  });
  app.get('/api/admin/catalog',async req=>{
    if(req.identity!.role!=='owner_admin')throw fail(403,'OWNER_ADMIN_REQUIRED');
    const r=await pool.query('SELECT id,version,public_view,published,publication_evidence FROM clab_recreated.exercises ORDER BY id,version');
    return {records:r.rows.map(x=>({...x.public_view,_published:x.published,_evidence:x.publication_evidence})),scope:'owner-admin-review'};
  });
  app.post('/api/admin/catalog/import',{schema:{body:{type:'object',additionalProperties:false,required:['records'],properties:{records:{type:'array',minItems:1,maxItems:100,items:{type:'object'}}}}}},async req=>{
    if(req.identity!.role!=='owner_admin')throw fail(403,'OWNER_ADMIN_REQUIRED');
    await importReviewedCatalog(pool,(req.body as {records:unknown[]}).records);
    return {imported:(req.body as {records:unknown[]}).records.length,published:false};
  });
  app.post('/api/admin/catalog/:id/:version/publish',{schema:{body:{type:'object',additionalProperties:false},params:{type:'object',required:['id','version'],properties:{id:{type:'string',pattern:'^bt-[0-9]{4}$'},version:{type:'string',minLength:1,maxLength:100}}}}},async req=>{
    if(req.identity!.role!=='owner_admin')throw fail(403,'OWNER_ADMIN_REQUIRED');
    const {id,version}=req.params as {id:string;version:string};
    const r=await pool.query('SELECT private_data,publication_evidence,published FROM clab_recreated.exercises WHERE id=$1 AND version=$2',[id,version]);
    if(!r.rowCount)throw fail(404,'EXERCISE_NOT_FOUND');
    if(r.rows[0].published)return {published:true,unchanged:true};
    const evidence=r.rows[0].publication_evidence||{},required=['source','rights','statement','reference','tests','reviewer'];
    const complete=required.every(k=>evidence[k]?.status==='passed'&&Array.isArray(evidence[k]?.evidence)&&evidence[k].evidence.length>0);
    if(!complete||!Array.isArray(r.rows[0].private_data?.tests)||!r.rows[0].private_data.tests.length)throw fail(409,'PUBLICATION_GATE_INCOMPLETE');
    await pool.query('UPDATE clab_recreated.exercises SET published=true WHERE id=$1 AND version=$2',[id,version]);
    return {published:true,id,version};
  });
  app.get('/api/progress',async req=>{const r=await pool.query('SELECT exercise_id,exercise_version,classification,completed_at FROM clab_recreated.exercise_completions WHERE owner_id=$1 ORDER BY completed_at DESC',[req.identity!.id]);return {independent:r.rows.filter(x=>x.classification==='independent'),guided:r.rows.filter(x=>x.classification==='guided')};});
  app.post('/api/attempts',{schema:{body:{type:'object',additionalProperties:false,required:['exerciseId','version','mode'],properties:{exerciseId:{type:'string',pattern:'^bt-[0-9]{4}$'},version:{type:'string',minLength:1,maxLength:100},mode:{enum:['independent','guided']}}}}},async(req,reply)=>{
    const b=req.body as {exerciseId:string;version:string;mode:string};
    const e=await pool.query('SELECT published FROM clab_recreated.exercises WHERE id=$1 AND version=$2',[b.exerciseId,b.version]);
    if(!e.rowCount)throw fail(404,'EXERCISE_NOT_FOUND');
    if(!e.rows[0].published)throw fail(409,'NOT_PUBLISHED');
    const id=randomUUID();
    await pool.query('INSERT INTO clab_recreated.attempts(id,owner_id,exercise_id,exercise_version,mode) VALUES($1,$2,$3,$4,$5)',[id,req.identity!.id,b.exerciseId,b.version,b.mode]);
    reply.code(201);return {id};
  });
  app.get('/api/attempts',async req=>{
    const r=await pool.query('SELECT id,exercise_id,exercise_version,mode,max_hint_level FROM clab_recreated.attempts WHERE owner_id=$1 ORDER BY created_at DESC LIMIT 100',[req.identity!.id]);
    return {attempts:r.rows};
  });
  const params={type:'object',required:['id'],properties:{id:{type:'string',format:'uuid'}}};
  async function own(id:string,owner:string){
    const r=await pool.query('SELECT * FROM clab_recreated.attempts WHERE id=$1 AND owner_id=$2',[id,owner]);
    if(!r.rowCount)throw fail(404,'ATTEMPT_NOT_FOUND');return r.rows[0];
  }
  app.get('/api/attempts/:id',{schema:{params}},async req=>{
    const a=await own((req.params as {id:string}).id,req.identity!.id);
    const d=await pool.query('SELECT source,revision FROM clab_recreated.drafts WHERE attempt_id=$1',[a.id]);
    return {id:a.id,exerciseId:a.exercise_id,version:a.exercise_version,mode:a.mode,maxHintLevel:a.max_hint_level,help:a.mode==='guided'||a.max_hint_level>0||a.diagram_viewed?'guided':'independent',draft:d.rows[0]||{source:'',revision:0}};
  });
  app.put('/api/attempts/:id/draft',{schema:{params,body:{type:'object',additionalProperties:false,required:['source','revision'],properties:{source:{type:'string',maxLength:32768},revision:{type:'integer',minimum:0}}}}},async req=>{
    const a=await own((req.params as {id:string}).id,req.identity!.id),b=req.body as {source:string;revision:number};
    if(Buffer.byteLength(b.source)>32768)throw fail(413,'SOURCE_TOO_LARGE');
    let r;
    if(b.revision===0)r=await pool.query('INSERT INTO clab_recreated.drafts VALUES($1,$2,1,now()) ON CONFLICT DO NOTHING RETURNING revision',[a.id,b.source]);
    else r=await pool.query('UPDATE clab_recreated.drafts SET source=$2,revision=revision+1,updated_at=now() WHERE attempt_id=$1 AND revision=$3 RETURNING revision',[a.id,b.source,b.revision]);
    if(!r.rowCount)throw fail(409,'REVISION_CONFLICT');return r.rows[0];
  });
  app.post('/api/attempts/:id/hints',{schema:{params,body:{type:'object',additionalProperties:false,required:['level'],properties:{level:{type:'integer',minimum:0,maximum:3}}}}},async req=>{
    const a=await own((req.params as {id:string}).id,req.identity!.id),level=(req.body as {level:number}).level,c=await pool.connect();
    try{await c.query('BEGIN');const r=await c.query('UPDATE clab_recreated.attempts SET max_hint_level=GREATEST(max_hint_level,$2) WHERE id=$1 RETURNING max_hint_level',[a.id,level]);await c.query('INSERT INTO clab_recreated.help_events(id,attempt_id,level) VALUES($1,$2,$3)',[randomUUID(),a.id,level]);await c.query('COMMIT');return {maxHintLevel:r.rows[0].max_hint_level};}
    catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
  });
  async function judgeRequest(path:string,body?:unknown){
    if(!judge0)throw fail(503,'JUDGE0_NOT_CONFIGURED');
    const headers:Record<string,string>={'Content-Type':'application/json'};
    if(judge0.token)headers['X-Auth-Token']=judge0.token;
    const response=await fetch(new URL(path,judge0.url),{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(8000),redirect:'error'});
    if(!response.ok)throw fail(503,'RUNNER_UNAVAILABLE');
    return response.json() as Promise<Record<string,any>>;
  }
  async function createExecution(req:any,reply:any,kind:'run'|'submit'){
    rate('execution:'+req.identity!.id,10,60000);
    const b=req.body as {attemptId:string;source:string;stdin?:string},key=String(req.headers['idempotency-key']||'');
    if(kind==='submit'&&b.stdin!==undefined)throw fail(400,'STDIN_NOT_ALLOWED_FOR_SUBMIT');
    if(!/^[A-Za-z0-9._:-]{8,120}$/.test(key))throw fail(400,'IDEMPOTENCY_KEY_REQUIRED');
    if(!sourceOk(b.source))throw fail(413,'SOURCE_INVALID_OR_TOO_LARGE');
    if(typeof b.stdin==='string'&&Buffer.byteLength(b.stdin)>32768)throw fail(413,'STDIN_TOO_LARGE');
    if(!judge0)throw fail(503,'JUDGE0_NOT_CONFIGURED');
    const attempt=await own(b.attemptId,req.identity!.id);
    const requestHash=hash(JSON.stringify({attemptId:b.attemptId,source:b.source,stdin:b.stdin||''}));
    const prior=await pool.query('SELECT id,request_hash,state FROM clab_recreated.execution_jobs WHERE owner_id=$1 AND kind=$2 AND idempotency_key=$3',[req.identity!.id,kind,key]);
    if(prior.rowCount){
      if(prior.rows[0].request_hash!==requestHash)throw fail(409,'IDEMPOTENCY_CONFLICT');
      reply.code(202);return {jobId:prior.rows[0].id,state:prior.rows[0].state,replayed:true};
    }
    const exercise=await pool.query('SELECT published,private_data FROM clab_recreated.exercises WHERE id=$1 AND version=$2',[attempt.exercise_id,attempt.exercise_version]);
    if(!exercise.rowCount||!exercise.rows[0].published)throw fail(409,'PROBLEM_VERSION_RETIRED');
    const tests=kind==='submit'?exercise.rows[0].private_data?.tests:[{input:b.stdin||'',output:null}];
    if(!Array.isArray(tests)||!tests.length||tests.length>20)throw fail(409,'TEST_SUITE_NOT_CONFIGURED');
    for(const t of tests)if(typeof t.input!=='string'||kind==='submit'&&typeof t.output!=='string')throw fail(409,'TEST_SUITE_INVALID');
    const id=randomUUID(),reservation=await pool.connect();
    try{
      await reservation.query('BEGIN');
      await reservation.query('SELECT pg_advisory_xact_lock(112605)');
      const repeated=await reservation.query('SELECT id,request_hash,state FROM clab_recreated.execution_jobs WHERE owner_id=$1 AND kind=$2 AND idempotency_key=$3',[req.identity!.id,kind,key]);
      if(repeated.rowCount){
        if(repeated.rows[0].request_hash!==requestHash)throw fail(409,'IDEMPOTENCY_CONFLICT');
        await reservation.query('COMMIT');reply.code(202);return {jobId:repeated.rows[0].id,state:repeated.rows[0].state,replayed:true};
      }
      await reservation.query("UPDATE clab_recreated.execution_jobs SET state='SYSTEM_FAILED',result_public='{}'::jsonb,updated_at=now() WHERE state IN ('QUEUED','RUNNING') AND updated_at<now()-interval '10 minutes'");
      const active=await reservation.query("SELECT count(*)::int n FROM clab_recreated.execution_jobs WHERE state IN ('QUEUED','RUNNING')");
      if(active.rows[0].n>=4)throw fail(429,'QUEUE_FULL');
      const snapshotId=randomUUID();
      await reservation.query('INSERT INTO clab_recreated.source_snapshots(id,owner_id,attempt_id,source,content_sha256) VALUES($1,$2,$3,$4,$5)',[snapshotId,req.identity!.id,attempt.id,b.source,hash(b.source)]);
      await reservation.query("INSERT INTO clab_recreated.execution_jobs(id,owner_id,attempt_id,exercise_id,exercise_version,kind,state,idempotency_key,request_hash,provider_tokens,policy_version,source_snapshot_id) VALUES($1,$2,$3,$4,$5,$6,'QUEUED',$7,$8,'[]'::jsonb,'c17-small-1',$9)",[id,req.identity!.id,attempt.id,attempt.exercise_id,attempt.exercise_version,kind,key,requestHash,snapshotId]);
      await reservation.query('COMMIT');
    }catch(e){await reservation.query('ROLLBACK');if((e as {code?:string}).code==='23505')throw fail(429,'QUEUE_FULL');throw e;}finally{reservation.release();}
    const tokens:Array<{token:string;expected:string|null}>=[];
    try{
      const payloads=tests.map(testCase=>({language_id:judge0.languageId,source_code:Buffer.from(b.source).toString('base64'),compiler_options:'-std=c17 -O0 -Wall -Wextra',stdin:Buffer.from(testCase.input).toString('base64'),cpu_time_limit:2,cpu_extra_time:0.5,wall_time_limit:5,memory_limit:131072,stack_limit:32768,max_processes_and_or_threads:16,max_file_size:256,number_of_runs:1,enable_per_process_and_thread_time_limit:false,enable_per_process_and_thread_memory_limit:false,enable_network:false,redirect_stderr_to_stdout:false}));
      if(payloads.length===1){
        const result=await judgeRequest('/submissions?base64_encoded=true&wait=false',payloads[0]);
        if(typeof result.token!=='string')throw fail(503,'RUNNER_INVALID_RESPONSE');
        tokens.push({token:result.token,expected:kind==='submit'?tests[0].output:null});
      }else{
        const results=await judgeRequest('/submissions/batch?base64_encoded=true',{submissions:payloads});
        if(!Array.isArray(results)||results.length!==tests.length||results.some(x=>typeof x.token!=='string'))throw fail(503,'RUNNER_INVALID_RESPONSE');
        for(let i=0;i<results.length;i++)tokens.push({token:results[i].token,expected:tests[i].output});
      }
      await pool.query('UPDATE clab_recreated.execution_jobs SET provider_tokens=$2,updated_at=now() WHERE id=$1',[id,JSON.stringify(tokens)]);
    }catch(e){
      await pool.query("UPDATE clab_recreated.execution_jobs SET state='SYSTEM_FAILED',result_public='{}'::jsonb,updated_at=now() WHERE id=$1",[id]);
      if((e as {statusCode?:number}).statusCode)throw e;
      throw fail(503,'RUNNER_UNAVAILABLE');
    }
    reply.code(202);return {jobId:id,state:'QUEUED',poll:'/api/execution-jobs/'+id};
  }
  for(const [path,kind] of [['/api/runs','run'],['/api/submissions','submit']] as const){
    app.post(path,{schema:{body:{type:'object',additionalProperties:false,required:['attemptId','source'],properties:{attemptId:{type:'string',format:'uuid'},source:{type:'string',minLength:1,maxLength:32768},stdin:{type:'string',maxLength:32768}}}}},(req,reply)=>createExecution(req,reply,kind));
  }
  app.get('/api/execution-jobs/:id',{schema:{params}},async req=>{
    const id=(req.params as {id:string}).id;
    const job=await pool.query('SELECT * FROM clab_recreated.execution_jobs WHERE id=$1 AND owner_id=$2',[id,req.identity!.id]);
    if(!job.rowCount)throw fail(404,'EXECUTION_JOB_NOT_FOUND');
    const row=job.rows[0],tokens=row.provider_tokens as Array<{token:string;expected:string|null}>;
    if(!tokens.length)return {jobId:id,state:row.state};
    if(!['FINISHED','COMPILE_ERROR','RUNTIME_ERROR','TIME_LIMIT_EXCEEDED','WRONG_ANSWER','ACCEPTED','SYSTEM_FAILED','REJECTED'].includes(row.state)){
      try{
        const batch=await judgeRequest('/submissions/batch?tokens='+tokens.map(x=>encodeURIComponent(x.token)).join(',')+'&base64_encoded=true&fields=token,status_id,stdout,stderr,compile_output,message,exit_code,time,memory');
        const returned=Array.isArray(batch.submissions)?batch.submissions:[];
        if(returned.length!==tokens.length)throw fail(503,'RUNNER_INVALID_RESPONSE');
        const byToken=new Map<string,Record<string,any>>(returned.map((item:any)=>[String(item.token),item] as const));
        const results=tokens.map(item=>byToken.get(item.token));
        if(byToken.size!==tokens.length||results.some(item=>!item))throw fail(503,'RUNNER_INVALID_RESPONSE');
        const ordered=results as Record<string,any>[];
        const statusId=(x:any)=>Number(x.status_id??x.status?.id);
        const pending=ordered.some(x=>![3,4,5,6,7,8,9,10,11,12,13,14].includes(statusId(x)));
        if(!pending){
          const compile=ordered.find(x=>statusId(x)===6);
          const timeout=ordered.find(x=>statusId(x)===5);
          const systemFailure=ordered.some(x=>statusId(x)===13);
          const runtime=ordered.find(x=>[7,8,9,10,11,12,14].includes(statusId(x)));
          const passed=ordered.filter((x,i)=>statusId(x)===3&&(row.kind==='run'||normalizeOutput(Buffer.from(String(x.stdout||''),'base64').toString())===normalizeOutput(tokens[i].expected||''))).length;
          const state=systemFailure?'SYSTEM_FAILED':compile?'COMPILE_ERROR':timeout?'TIME_LIMIT_EXCEEDED':runtime?'RUNTIME_ERROR':row.kind==='run'?'FINISHED':passed===results.length?'ACCEPTED':'WRONG_ANSWER';
          const first=ordered[0];
          const diagnostic=compile||runtime||timeout||first;
          const outputLimitExceeded=ordered.some(x=>statusId(x)===8);
          const publicResult=row.kind==='run'?{stdout:safeText(Buffer.from(String(first.stdout||''),'base64').toString()),stderr:safeText(Buffer.from(String(first.stderr||''),'base64').toString()),compileOutput:safeText(Buffer.from(String(first.compile_output||''),'base64').toString()),exitCode:first.exit_code??null,time:first.time??null,memory:first.memory??null,outputLimitExceeded}:{testsPassed:passed,testsTotal:ordered.length,outputLimitExceeded,...(compile?{compileOutput:safeText(Buffer.from(String(diagnostic.compile_output||''),'base64').toString())}:runtime?{stderr:safeText(Buffer.from(String(diagnostic.stderr||''),'base64').toString())}:{})};
          const commit=await pool.connect();
          try{
            await commit.query('BEGIN');
            await commit.query('UPDATE clab_recreated.execution_jobs SET state=$2,result_public=$3,updated_at=now() WHERE id=$1',[id,state,publicResult]);
            if(row.kind==='submit'&&state==='ACCEPTED'){
              const a=await commit.query('SELECT owner_id,exercise_id,exercise_version,mode,max_hint_level,diagram_viewed FROM clab_recreated.attempts WHERE id=$1',[row.attempt_id]);
              if(a.rowCount){const x=a.rows[0],classification=x.mode==='guided'||x.max_hint_level>0||x.diagram_viewed?'guided':'independent';await commit.query('INSERT INTO clab_recreated.exercise_completions(owner_id,exercise_id,exercise_version,attempt_id,classification) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',[x.owner_id,x.exercise_id,x.exercise_version,row.attempt_id,classification]);}
            }
            await commit.query('COMMIT');
          }catch(e){await commit.query('ROLLBACK');throw e;}finally{commit.release();}
          return {jobId:id,state,result:publicResult};
        }
        await pool.query("UPDATE clab_recreated.execution_jobs SET state='RUNNING',updated_at=now() WHERE id=$1",[id]);
        return {jobId:id,state:'RUNNING'};
      }catch(e){
        if((e as {statusCode?:number}).statusCode)throw e;
        throw fail(503,'RUNNER_UNAVAILABLE');
      }
    }
    return {jobId:id,state:row.state,result:row.result_public};
  });
  for(const url of ['/','/index.html'])app.get(url,async(_req,reply)=>reply.type('text/html').send(readFileSync(join(root,'dist/web/index.html'))));
  app.get('/assets/:file',async(req,reply)=>{
    const name=(req.params as {file:string}).file;
    if(!/^[A-Za-z0-9_.-]+\.(js|css)$/.test(name))throw fail(404,'NOT_FOUND');
    try{return reply.type(name.endsWith('.js')?'text/javascript':'text/css').send(readFileSync(join(root,'dist/web/assets',name)));}
    catch{throw fail(404,'NOT_FOUND');}
  });
  app.setNotFoundHandler((_req,reply)=>reply.code(404).send({error:'NOT_FOUND'}));
  return app;
}