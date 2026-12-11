import Fastify from 'fastify';
import type {Pool} from 'pg';
import {randomBytes,randomUUID,scryptSync,timingSafeEqual} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {basename,join} from 'node:path';
import {hash,importReviewedCatalog} from './store.js';
import {summarizeAssessment,validateAssessment} from './grading.js';

type Role='owner_admin'|'learner';
type Identity={id:string;role:Role;csrf:string;token:string};
type Bootstrap={code:string;id:string;role:Role};
type AdminBootstrap={email:string;password:string;displayName?:string};
type JudgeConfig={url:string;token?:string;languageId:number;enabled:boolean};
declare module 'fastify'{interface FastifyRequest{identity:Identity|null}}
const fail=(status:number,message:string)=>Object.assign(new Error(message),{statusCode:status});
const same=(a:string,b:string)=>Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const emailOk=(value:string)=>{
  const at=value.indexOf('@');
  if(at<=0||at!==value.lastIndexOf('@')||at===value.length-1)return false;
  const local=value.slice(0,at),domain=value.slice(at+1);
  if(local.length>64||local.startsWith('.')||local.endsWith('.')||local.includes('..'))return false;
  const localChars="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.!#$%&'*+-/=?^_`{|}~";
  for(const char of local)if(!localChars.includes(char))return false;
  const labels=domain.split('.');
  if(labels.length<2)return false;
  for(const label of labels){
    if(!label.length||label.length>63||label.startsWith('-')||label.endsWith('-'))return false;
    for(const char of label)if(!/[A-Za-z0-9-]/.test(char))return false;
  }
  return labels[labels.length-1].length>=2;
};
const sourceOk=(s:string)=>typeof s==='string'&&Buffer.byteLength(s)<=32768&&s.trim().length>0;
function passwordHash(password:string){
  const salt=randomBytes(16),derived=scryptSync(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024});
  return `scrypt$32768$8$1$${salt.toString('hex')}$${derived.toString('hex')}`;
}
function passwordVerify(password:string,encoded:string){
  const [kind,n,r,p,salt,digest]=encoded.split(String.fromCharCode(36));
  if(kind!=='scrypt'||n!=='32768'||r!=='8'||p!=='1'||! /^[a-f0-9]{32}$/.test(salt||'')||! /^[a-f0-9]{128}$/.test(digest||''))return false;
  const actual=scryptSync(password,Buffer.from(salt,'hex'),64,{N:32768,r:8,p:1,maxmem:64*1024*1024});
  const expected=Buffer.from(digest,'hex');
  return actual.length===expected.length&&timingSafeEqual(actual,expected);
}
const safeText=(value:unknown,max=16000)=>typeof value==='string'?value.slice(0,max):'';
export function createRateLimiter(maxBuckets=10000){
  const limits=new Map<string,{n:number;until:number}>();
  return (key:string,max:number,windowMs:number,now=Date.now())=>{
    const prior=limits.get(key);
    if(prior&&prior.until>now){
      if(prior.n>=max)throw fail(429,'RATE_LIMIT');
      limits.set(key,{n:prior.n+1,until:prior.until});
      return;
    }
    if(prior)limits.delete(key);
    else if(limits.size>=maxBuckets){
      for(const [candidate,bucket] of limits)if(bucket.until<=now)limits.delete(candidate);
      if(limits.size>=maxBuckets)throw fail(503,'RATE_LIMIT_CAPACITY');
    }
    limits.set(key,{n:1,until:now+windowMs});
  };
}
const normalizeOutput=(s:string)=>s.replace(/\r\n/g,'\n').replace(/[ \t]+(?=\n|$)/g,'').replace(/\n+$/,'');
const readJsonLimited=async(response:Response):Promise<unknown>=>{
  const maxBytes=16*1024*1024,declared=Number(response.headers.get('content-length')||0);
  if(declared>maxBytes){await response.body?.cancel().catch(()=>{});throw fail(503,'RUNNER_INVALID_RESPONSE');}
  const reader=response.body?.getReader();if(!reader)throw fail(503,'RUNNER_INVALID_RESPONSE');
  const chunks:Uint8Array[]=[];let size=0;
  try{
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes){await reader.cancel().catch(()=>{});throw fail(503,'RUNNER_INVALID_RESPONSE');}chunks.push(value);}
  }catch(error){if((error as Error).message==='RUNNER_INVALID_RESPONSE')throw error;throw fail(503,'RUNNER_UNAVAILABLE');}
  finally{reader.releaseLock();}
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw fail(503,'RUNNER_INVALID_RESPONSE');}
};
const providerTokenOk=(value:unknown):value is string=>typeof value==='string'&&value.length>0&&value.length<=512&&value.trim()===value;
const decodeBase64=(value:unknown)=>{
  if(value===undefined||value===null)return '';
  if(typeof value!=='string')throw fail(503,'RUNNER_INVALID_RESPONSE');
  const unpadded=value.replace(/=+$/,''),padding=value.length-unpadded.length,expected=(4-unpadded.length%4)%4;
  if(!/^[A-Za-z0-9+/]*={0,2}$/.test(value)||unpadded.length%4===1||padding>0&&(value.length%4!==0||padding!==expected))throw fail(503,'RUNNER_INVALID_RESPONSE');
  const normalized=unpadded+'='.repeat(expected),decoded=Buffer.from(normalized,'base64');
  if(decoded.toString('base64')!==normalized)throw fail(503,'RUNNER_INVALID_RESPONSE');
  return decoded.toString('utf8');
};

export async function createApp({pool,root,origin,bootstrap=[],adminBootstrap,judge0}:{pool:Pool;root:string;origin:string;bootstrap?:Bootstrap[];adminBootstrap?:AdminBootstrap;judge0?:JudgeConfig}){
  let originUrl:URL;
  try{originUrl=new URL(origin);}catch{throw Error('APP_ORIGIN_INVALID');}
  if(!['http:','https:'].includes(originUrl.protocol)||originUrl.username||originUrl.password||originUrl.pathname!=='/'||originUrl.search||originUrl.hash)throw Error('APP_ORIGIN_INVALID');
  const canonicalOrigin=originUrl.origin;
  if(judge0){
    let endpoint:URL;
    try{endpoint=new URL(judge0.url);}catch{throw Error('JUDGE0_CONFIG_INVALID');}
    if(!['http:','https:'].includes(endpoint.protocol)||endpoint.username||endpoint.password||endpoint.search||endpoint.hash||!Number.isSafeInteger(judge0.languageId)||judge0.languageId<1||typeof judge0.enabled!=='boolean'||judge0.token!==undefined&&(typeof judge0.token!=='string'||judge0.token.length>4096||/[\u0000-\u001f\u007f]/.test(judge0.token)))throw Error('JUDGE0_CONFIG_INVALID');
  }
  const app=Fastify({logger:false,bodyLimit:65536,requestTimeout:10000,ajv:{customOptions:{removeAdditional:false}}});
  app.decorateRequest('identity',null);
  const legacyCodes=new Map(bootstrap.map(b=>[hash(b.code),b]));
  const rate=createRateLimiter();

  const dummyPasswordHash=passwordHash(randomBytes(24).toString('hex'));
  for(const b of bootstrap){
    await pool.query('INSERT INTO clab_recreated.users(id,role) VALUES($1,$2) ON CONFLICT DO NOTHING',[b.id,b.role]);
    const role=await pool.query('SELECT role FROM clab_recreated.users WHERE id=$1',[b.id]);
    if(role.rows[0]?.role!==b.role)throw Error('ROLE_CONFLICT');
  }
  if(adminBootstrap){
    if(!emailOk(adminBootstrap.email.trim().toLowerCase())||adminBootstrap.password.length<14)throw Error('ADMIN_BOOTSTRAP_INVALID');
    const existing=await pool.query('SELECT id,role,password_hash FROM clab_recreated.users WHERE lower(email)=lower($1)',[adminBootstrap.email]);
    if(existing.rowCount){
      if(existing.rows[0].role!=='owner_admin')throw Error('ADMIN_EMAIL_ROLE_CONFLICT');
      if(!existing.rows[0].password_hash)await pool.query('UPDATE clab_recreated.users SET password_hash=$2,display_name=COALESCE(display_name,$3) WHERE id=$1 AND password_hash IS NULL',[existing.rows[0].id,passwordHash(adminBootstrap.password),adminBootstrap.displayName||'Owner']);
    }else{
      await pool.query('INSERT INTO clab_recreated.users(id,role,email,password_hash,display_name) VALUES($1,\'owner_admin\',$2,$3,$4)',[randomUUID(),adminBootstrap.email,passwordHash(adminBootstrap.password),adminBootstrap.displayName||'Owner']);
    }
  }
  app.setErrorHandler((e,_req,reply)=>{
    const x=e as Error&{statusCode?:number;validation?:unknown};
    const status=x.statusCode||500;
    const safe503=['JUDGE0_NOT_CONFIGURED','EXECUTION_DISABLED','RUNNER_UNAVAILABLE','RUNNER_INVALID_RESPONSE','RUNNER_REJECTED','RUNNER_SUBMISSION_UNCONFIRMED'];reply.code(status).send({error:x.validation?'INVALID_REQUEST':status>=500&&!(status===503&&safe503.includes(x.message))?'SERVICE_UNAVAILABLE':x.message});
  });
  app.addHook('onRequest',async(req,reply)=>{
    const headers:Record<string,string>={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'self';script-src 'self';style-src 'self';connect-src 'self';object-src 'none';base-uri 'none';frame-ancestors 'none'"};
    if(canonicalOrigin.startsWith('https:'))headers['Strict-Transport-Security']='max-age=31536000';
    reply.headers(headers);
    if(req.headers.host!==originUrl.host||req.headers.origin&&req.headers.origin!==canonicalOrigin||req.headers['sec-fetch-site']==='cross-site')throw fail(403,'ORIGIN_DENIED');
    if(!['GET','HEAD'].includes(req.method)&&req.headers.origin!==canonicalOrigin)throw fail(403,'ORIGIN_REQUIRED');
  });
  const cookieToken=(req:{headers:Record<string,unknown>})=>String(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('clab_session='))?.slice(13)||'';
  // Shared bounded route limits run before every handler; authenticated routes also receive per-identity limits.
  app.addHook('preHandler',async req=>{
    const path=req.url.split('?')[0],routeKey=req.routeOptions.url||path;
    if(path.startsWith('/api/'))rate('api-route:'+req.method+':'+routeKey,6000,60000);
    else if(path==='/'||path==='/index.html'||path.startsWith('/assets/'))rate('static-route:'+routeKey,6000,60000);
    const publicRoute=path==='/api/health'||path==='/api/catalog'&&req.method==='GET'||path==='/api/auth/register'&&req.method==='POST'||path==='/api/auth/login'&&req.method==='POST'||path==='/api/session'&&req.method==='POST'&&legacyCodes.size>0;
    if(!path.startsWith('/api/')||publicRoute)return;
    const token=cookieToken(req);
    if(!/^[a-f0-9]{64}$/.test(token))throw fail(401,'AUTH_REQUIRED');
    const r=await pool.query("SELECT s.owner_id,s.csrf_hash,u.role,u.status FROM clab_recreated.sessions s JOIN clab_recreated.users u ON u.id=s.owner_id WHERE token_hash=$1 AND expires_at>now()",[hash(token)]);
    if(!r.rowCount)throw fail(401,'SESSION_EXPIRED');
    if(r.rows[0].status!=='active')throw fail(403,'ACCOUNT_RESTRICTED');
    req.identity={id:r.rows[0].owner_id,role:r.rows[0].role,csrf:r.rows[0].csrf_hash,token:hash(token)};
    rate('api-user:'+req.identity.id+':'+req.method+':'+routeKey,120,60000);
    if(!['GET','HEAD'].includes(req.method)&&!same(hash(String(req.headers['x-csrf-token']||'')),req.identity.csrf))throw fail(403,'CSRF_DENIED');
  });
  async function issueSession(user:{id:string;role:Role},reply:any){
    const token=randomBytes(32).toString('hex'),csrf=randomBytes(32).toString('hex');
    await pool.query("INSERT INTO clab_recreated.sessions VALUES($1,$2,$3,now()+interval '7 days')",[hash(token),user.id,hash(csrf)]);
    reply.header('Set-Cookie',`clab_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800${canonicalOrigin.startsWith('https:')?'; Secure':''}`);
    return {csrfToken:csrf,role:user.role};
  }
  app.get('/api/health',async()=>{
    await pool.query('SELECT 1');
    return {version:'0.7.0-poc',fastify:true,postgres:true,productionReady:false,execution:false,executionConfigured:Boolean(judge0),executionOptIn:judge0?.enabled===true,executionProvider:judge0?'judge0-ce':'not-configured',executionProviderHealth:'not-probed'};
  });
  app.post('/api/auth/register',{schema:{body:{type:'object',additionalProperties:false,required:['email','password','displayName'],properties:{email:{type:'string',minLength:5,maxLength:254},password:{type:'string',minLength:12,maxLength:128},displayName:{type:'string',minLength:1,maxLength:80}}}}},async(req,reply)=>{
    rate('register:'+req.ip,5,60000);
    const b=req.body as {email:string;password:string;displayName:string},email=b.email.trim().toLowerCase(),displayName=b.displayName.trim();
    if(!emailOk(email))throw fail(400,'INVALID_EMAIL');
    if(!displayName)throw fail(400,'INVALID_DISPLAY_NAME');
    const id=randomUUID();
    try{await pool.query("INSERT INTO clab_recreated.users(id,role,email,password_hash,display_name) VALUES($1,'learner',$2,$3,$4)",[id,email,passwordHash(b.password),displayName]);}
    catch(e){if((e as {code?:string}).code==='23505')throw fail(409,'EMAIL_ALREADY_REGISTERED');throw e;}
    return issueSession({id,role:'learner'},reply);
  });
  app.post('/api/auth/login',{schema:{body:{type:'object',additionalProperties:false,required:['email','password'],properties:{email:{type:'string',minLength:5,maxLength:254},password:{type:'string',minLength:1,maxLength:128}}}}},async(req,reply)=>{
    rate('login:'+req.ip,10,60000);
    const b=req.body as {email:string;password:string};
    const r=await pool.query("SELECT id,role,password_hash,status FROM clab_recreated.users WHERE lower(email)=lower($1)",[b.email.trim()]);
    const user=r.rows[0] as {id:string;role:Role;password_hash:string|null;status:string}|undefined;
    if(!user||!user.password_hash){passwordVerify(b.password,dummyPasswordHash);throw fail(401,'INVALID_CREDENTIALS');}
    if(!passwordVerify(b.password,user.password_hash))throw fail(401,'INVALID_CREDENTIALS');
    if(user.status!=='active')throw fail(403,'ACCOUNT_RESTRICTED');
    return issueSession({id:user.id,role:user.role},reply);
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
    reply.header('Set-Cookie',`clab_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${canonicalOrigin.startsWith('https:')?'; Secure':''}`);
    return {ok:true};
  });
  app.get('/api/catalog',async()=>{
    const r=await pool.query("SELECT public_view,private_data->'assessment' AS assessment FROM clab_recreated.exercises WHERE published=true ORDER BY id,version");
    return {records:r.rows.map(x=>({...x.public_view,...(x.assessment?{assessment:x.assessment}:{})})),missingOriginals:r.rowCount===0,scope:'public-published-only'};
  });
  app.get('/api/admin/catalog',async req=>{
    if(req.identity!.role!=='owner_admin')throw fail(403,'OWNER_ADMIN_REQUIRED');
    const r=await pool.query('SELECT id,version,public_view,published,publication_evidence FROM clab_recreated.exercises ORDER BY id,version');
    return {records:r.rows.map(x=>({...x.public_view,_published:x.published,_evidence:x.publication_evidence})),scope:'owner-admin-review'};
  });
  app.get('/api/admin/catalog/:id/:version',{
    schema:{params:{
      type:'object',
      required:['id','version'],
      properties:{
        id:{type:'string',pattern:'^bt-[0-9]{4}',minLength:7,maxLength:7},
        version:{type:'string',minLength:1,maxLength:100}
      }
    }}
  },async req=>{
    if(req.identity!.role!=='owner_admin')throw fail(403,'OWNER_ADMIN_REQUIRED');
    const {id,version}=req.params as {id:string;version:string};
    const r=await pool.query('SELECT public_view,private_data,publication_evidence,published FROM clab_recreated.exercises WHERE id=$1 AND version=$2',[id,version]);
    if(!r.rowCount)throw fail(404,'EXERCISE_NOT_FOUND');
    return {public:r.rows[0].public_view,privateData:r.rows[0].private_data,evidence:r.rows[0].publication_evidence,published:r.rows[0].published,scope:'owner-admin-private-review'};
  });
  app.post('/api/admin/catalog/import',{schema:{body:{type:'object',additionalProperties:false,required:['records'],properties:{records:{type:'array',minItems:1,maxItems:100,items:{type:'object'}}}}}},async req=>{
    if(req.identity!.role!=='owner_admin')throw fail(403,'OWNER_ADMIN_REQUIRED');
    const records=(req.body as {records:unknown[]}).records;
    try{await importReviewedCatalog(pool,records);}
    catch(e){
      const code=(e as Error).message;
      if(code==='IMMUTABLE_VERSION_CONFLICT')throw fail(409,code);
      if(['INVALID_REVIEW_RECORD','PRIVATE_OR_UNKNOWN_FIELD','INVALID_PRIVATE_FIELDS','INVALID_EVIDENCE','INVALID_TEST_SUITE','INVALID_TEST_CASE','INVALID_ASSESSMENT'].includes(code))throw fail(400,code);
      throw e;
    }
    return {imported:records.length,published:false};
  });
  app.post('/api/admin/catalog/:id/:version/publish',{schema:{body:{type:'object',additionalProperties:false},params:{type:'object',required:['id','version'],properties:{id:{type:'string',pattern:'^bt-[0-9]{4}$'},version:{type:'string',minLength:1,maxLength:100}}}}},async req=>{
    if(req.identity!.role!=='owner_admin')throw fail(403,'OWNER_ADMIN_REQUIRED');
    const {id,version}=req.params as {id:string;version:string};
    const r=await pool.query('SELECT public_view,private_data,publication_evidence,published FROM clab_recreated.exercises WHERE id=$1 AND version=$2',[id,version]);
    if(!r.rowCount)throw fail(404,'EXERCISE_NOT_FOUND');
    if(r.rows[0].published)return {published:true,unchanged:true};
    const evidence=r.rows[0].publication_evidence||{},required=['source','rights','statement','reference','tests','reviewer'];
    const complete=required.every(k=>evidence[k]?.status==='passed'&&Array.isArray(evidence[k]?.evidence)&&evidence[k].evidence.length>0&&evidence[k].evidence.every((v:unknown)=>typeof v==='string'&&Boolean(v.trim())));
    const publicView=r.rows[0].public_view,privateData=r.rows[0].private_data||{};
    const contentComplete=['origin','input','output'].every(k=>typeof publicView?.[k]==='string'&&Boolean(publicView[k].trim()))&&typeof privateData.referenceSolution==='string'&&Boolean(privateData.referenceSolution.trim());
    let assessmentComplete=false;try{validateAssessment(privateData.assessment,privateData.tests);assessmentComplete=true;}catch{}
    if(!complete||!contentComplete||!Array.isArray(privateData.tests)||!privateData.tests.length||!assessmentComplete)throw fail(409,'PUBLICATION_GATE_INCOMPLETE');
    await pool.query('UPDATE clab_recreated.exercises SET published=true WHERE id=$1 AND version=$2',[id,version]);
    return {published:true,id,version};
  });
  app.get('/api/progress',async req=>{const r=await pool.query("SELECT c.exercise_id,c.exercise_version,e.public_view->>'title' AS title,c.classification,c.completed_at FROM clab_recreated.exercise_completions c LEFT JOIN clab_recreated.exercises e ON e.id=c.exercise_id AND e.version=c.exercise_version WHERE c.owner_id=$1 ORDER BY c.completed_at DESC",[req.identity!.id]);return {independent:r.rows.filter(x=>x.classification==='independent'),guided:r.rows.filter(x=>x.classification==='guided')};});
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
    const r=await pool.query("SELECT a.id,a.exercise_id,a.exercise_version,a.mode,a.max_hint_level,a.diagram_viewed,GREATEST(a.created_at,COALESCE(d.updated_at,a.created_at),COALESCE(job_activity.last_job_at,a.created_at),COALESCE(help_activity.last_help_at,a.created_at)) AS updated_at,e.public_view->>'title' AS title FROM clab_recreated.attempts a LEFT JOIN clab_recreated.drafts d ON d.attempt_id=a.id LEFT JOIN LATERAL (SELECT MAX(created_at) AS last_job_at FROM clab_recreated.execution_jobs j WHERE j.attempt_id=a.id AND j.owner_id=a.owner_id) job_activity ON true LEFT JOIN LATERAL (SELECT MAX(created_at) AS last_help_at FROM clab_recreated.help_events h WHERE h.attempt_id=a.id) help_activity ON true LEFT JOIN clab_recreated.exercises e ON e.id=a.exercise_id AND e.version=a.exercise_version WHERE a.owner_id=$1 ORDER BY updated_at DESC,a.id DESC LIMIT 20",[req.identity!.id]);
    return {attempts:r.rows};
  });
  const params={type:'object',required:['id'],properties:{id:{type:'string',format:'uuid'}}};
  async function own(id:string,owner:string){
    const r=await pool.query('SELECT * FROM clab_recreated.attempts WHERE id=$1 AND owner_id=$2',[id,owner]);
    if(!r.rowCount)throw fail(404,'ATTEMPT_NOT_FOUND');return r.rows[0];
  }
  app.get('/api/attempts/:id',{schema:{params}},async req=>{
    const a=await own((req.params as {id:string}).id,req.identity!.id);
    const [d,h,j]=await Promise.all([pool.query('SELECT source,revision FROM clab_recreated.drafts WHERE attempt_id=$1',[a.id]),pool.query("SELECT private_data->'hints' AS hints FROM clab_recreated.exercises WHERE id=$1 AND version=$2",[a.exercise_id,a.exercise_version]),pool.query('SELECT j.id,j.kind,j.state,j.result_public,j.created_at,s.id AS snapshot_id,s.content_sha256 AS source_hash FROM clab_recreated.execution_jobs j LEFT JOIN clab_recreated.source_snapshots s ON s.id=j.source_snapshot_id AND s.owner_id=j.owner_id AND s.attempt_id=j.attempt_id WHERE j.attempt_id=$1 AND j.owner_id=$2 ORDER BY j.created_at DESC,j.id DESC LIMIT 10',[a.id,req.identity!.id])]);
    const hints=Array.isArray(h.rows[0]?.hints)?h.rows[0].hints.slice(0,a.max_hint_level):[],jobs=j.rows.map(row=>({id:row.id,kind:row.kind,state:row.state,result:row.result_public,createdAt:row.created_at,snapshotId:row.snapshot_id,sourceHash:row.source_hash})),latest=jobs[0]||null;
    return {id:a.id,exerciseId:a.exercise_id,version:a.exercise_version,mode:a.mode,maxHintLevel:a.max_hint_level,help:a.mode==='guided'||a.max_hint_level>0||a.diagram_viewed?'guided':'independent',hints,job:latest,jobs,draft:d.rows[0]||{source:'',revision:0}};
  });
  app.put('/api/attempts/:id/draft',{schema:{params,body:{type:'object',additionalProperties:false,required:['source','revision'],properties:{source:{type:'string',maxLength:32768},revision:{type:'integer',minimum:0}}}}},async req=>{
    const a=await own((req.params as {id:string}).id,req.identity!.id),b=req.body as {source:string;revision:number};
    if(Buffer.byteLength(b.source)>32768)throw fail(413,'SOURCE_TOO_LARGE');
    let r;
    if(b.revision===0)r=await pool.query('INSERT INTO clab_recreated.drafts VALUES($1,$2,1,now()) ON CONFLICT DO NOTHING RETURNING revision',[a.id,b.source]);
    else r=await pool.query('UPDATE clab_recreated.drafts SET source=$2,revision=revision+1,updated_at=now() WHERE attempt_id=$1 AND revision=$3 RETURNING revision',[a.id,b.source,b.revision]);
    if(!r.rowCount)throw fail(409,'REVISION_CONFLICT');return r.rows[0];
  });
  app.post('/api/attempts/:id/hints',{schema:{params,body:{type:'object',additionalProperties:false,required:['level'],properties:{level:{type:'integer',minimum:1,maximum:5}}}}},async req=>{
    const attemptId=(req.params as {id:string}).id,a=await own(attemptId,req.identity!.id),level=(req.body as {level:number}).level;rate('hint:'+req.identity!.id+':'+attemptId,8,60000);
    if(level>a.max_hint_level+1)throw fail(409,'HINT_LEVEL_LOCKED');
    const configured=await pool.query("SELECT private_data->'hints' AS hints FROM clab_recreated.exercises WHERE id=$1 AND version=$2",[a.exercise_id,a.exercise_version]);
    const hint=configured.rows[0]?.hints?.[level-1];
    if(typeof hint!=='string'||!hint.trim())throw fail(409,'HINT_NOT_CONFIGURED');
    const c=await pool.connect();
    try{await c.query('BEGIN');const r=await c.query('UPDATE clab_recreated.attempts SET max_hint_level=GREATEST(max_hint_level,$2) WHERE id=$1 RETURNING max_hint_level',[a.id,level]);await c.query('INSERT INTO clab_recreated.help_events(id,attempt_id,level) VALUES($1,$2,$3)',[randomUUID(),a.id,level]);await c.query('COMMIT');return {maxHintLevel:r.rows[0].max_hint_level,hint};}
    catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
  });
  async function judgeRequest(path:string,body?:unknown):Promise<any>{
    if(!judge0)throw fail(503,'JUDGE0_NOT_CONFIGURED');
    const headers:Record<string,string>={'Content-Type':'application/json'};
    if(judge0.token)headers['X-Auth-Token']=judge0.token;
    const base=judge0.url.endsWith('/')?judge0.url:judge0.url+'/',endpoint=new URL(path.replace(/^\/+/,''),base);
    const response=await fetch(endpoint,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(8000),redirect:'error'});
    if(response.status>=400&&response.status<500&&![408,409,429].includes(response.status))throw fail(503,'RUNNER_REJECTED');
    if(!response.ok)throw fail(503,'RUNNER_UNAVAILABLE');
    const data=await readJsonLimited(response);
    if(!data||typeof data!=='object')throw fail(503,'RUNNER_INVALID_RESPONSE');
    return data;
  }
  const dispatchWorkerId='api-'+randomUUID();
  let dispatchStopping=false;
  let dispatchInFlight:Promise<void>|undefined;

  async function reconcileExpiredDispatchLeases(){
    const client=await pool.connect();
    try{
      await client.query('BEGIN');
      const expired=await client.query(`UPDATE clab_recreated.execution_outbox
        SET state='AMBIGUOUS',lease_owner=NULL,lease_expires_at=NULL,heartbeat_at=NULL,
            last_error_code='WORKER_LEASE_EXPIRED',updated_at=now()
        WHERE state='LEASED' AND lease_expires_at<now() RETURNING job_id`);
      if(expired.rowCount){
        await client.query(`UPDATE clab_recreated.execution_jobs j
          SET state='SYSTEM_FAILED',dispatch_state='AMBIGUOUS',
              result_public='{"error":"RUNNER_SUBMISSION_UNCONFIRMED"}'::jsonb,updated_at=now()
          FROM clab_recreated.execution_outbox o
          WHERE o.job_id=j.id AND o.state='AMBIGUOUS'
            AND o.last_error_code='WORKER_LEASE_EXPIRED'
            AND j.dispatch_state='SUBMITTING' AND j.state IN ('QUEUED','RUNNING')
            AND o.job_id=ANY($1::uuid[])`,[expired.rows.map((row:any)=>row.job_id)]);
      }
      await client.query('COMMIT');
    }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
  }

  async function dispatchOneOutboxJob():Promise<boolean>{
    const client=await pool.connect(),leaseOwner=dispatchWorkerId+'-'+randomUUID();
    let claimed:any;
    try{
      await client.query('BEGIN');
      const pending=await client.query(`SELECT o.id AS outbox_id,o.job_id,j.kind,j.exercise_id,j.exercise_version,j.stdin,
          s.source,s.content_sha256,e.published,e.private_data
        FROM clab_recreated.execution_outbox o
        JOIN clab_recreated.execution_jobs j ON j.id=o.job_id
        JOIN clab_recreated.source_snapshots s ON s.id=j.source_snapshot_id AND s.owner_id=j.owner_id AND s.attempt_id=j.attempt_id
        JOIN clab_recreated.exercises e ON e.id=j.exercise_id AND e.version=j.exercise_version
        WHERE o.state='PENDING' AND o.available_at<=now()
          AND j.state='QUEUED' AND j.dispatch_state='READY'
        ORDER BY o.available_at,o.created_at
        LIMIT 1 FOR UPDATE OF o,j SKIP LOCKED`);
      if(!pending.rowCount){await client.query('COMMIT');return false;}
      const row=pending.rows[0];
      const tests=row.kind==='submit'?row.private_data?.tests:[{input:row.stdin||'',output:null}];
      const invalidSource=typeof row.source!=='string'||hash(row.source)!==row.content_sha256;
      const invalidTests=!row.published||!Array.isArray(tests)||!tests.length||tests.length>20||tests.some((test:any)=>!test||typeof test.input!=='string'||row.kind==='submit'&&typeof test.output!=='string');
      if(invalidSource||invalidTests){
        const error=invalidSource?'SOURCE_SNAPSHOT_HASH_MISMATCH':'TEST_SUITE_INVALID';
        await client.query(`UPDATE clab_recreated.execution_jobs SET state='SYSTEM_FAILED',dispatch_state='REJECTED',
          result_public=$2::jsonb,updated_at=now() WHERE id=$1 AND state='QUEUED' AND dispatch_state='READY'`,[row.job_id,JSON.stringify({error})]);
        await client.query(`UPDATE clab_recreated.execution_outbox SET state='DEAD',last_error_code=$2,updated_at=now() WHERE id=$1`,[row.outbox_id,error]);
        await client.query('COMMIT');
        return true;
      }
      const job=await client.query(`UPDATE clab_recreated.execution_jobs SET dispatch_state='SUBMITTING',dispatch_started_at=now(),updated_at=now()
        WHERE id=$1 AND state='QUEUED' AND dispatch_state='READY' RETURNING id`,[row.job_id]);
      if(!job.rowCount){await client.query(`UPDATE clab_recreated.execution_outbox SET state='DEAD',last_error_code='JOB_NOT_DISPATCHABLE',updated_at=now() WHERE id=$1`,[row.outbox_id]);await client.query('COMMIT');return true;}
      await client.query(`UPDATE clab_recreated.execution_outbox SET state='LEASED',lease_owner=$2,
        lease_expires_at=now()+interval '30 seconds',heartbeat_at=now(),attempt_count=attempt_count+1,updated_at=now()
        WHERE id=$1 AND state='PENDING'`,[row.outbox_id,leaseOwner]);
      claimed={...row,tests,leaseOwner};
      await client.query('COMMIT');
    }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
    if(!claimed)return true;

    try{
      const payloads=claimed.tests.map((testCase:any)=>({language_id:judge0!.languageId,source_code:Buffer.from(claimed.source).toString('base64'),compiler_options:'-std=c17 -O0 -Wall -Wextra',stdin:Buffer.from(testCase.input).toString('base64'),cpu_time_limit:2,cpu_extra_time:0.5,wall_time_limit:5,memory_limit:131072,stack_limit:32768,max_processes_and_or_threads:16,max_file_size:256,number_of_runs:1,enable_per_process_and_thread_time_limit:false,enable_per_process_and_thread_memory_limit:false,enable_network:false,redirect_stderr_to_stdout:false}));
      const tokens:Array<{token:string;expected:string|null}>=[];
      if(payloads.length===1){
        const result=await judgeRequest('/submissions?base64_encoded=true&wait=false',payloads[0]);
        if(!providerTokenOk(result.token))throw fail(503,'RUNNER_INVALID_RESPONSE');
        tokens.push({token:result.token,expected:claimed.kind==='submit'?claimed.tests[0].output:null});
      }else{
        const results=await judgeRequest('/submissions/batch?base64_encoded=true',{submissions:payloads});
        if(!Array.isArray(results)||results.length!==claimed.tests.length||results.some((item:any)=>!item||typeof item!=='object'||!providerTokenOk(item.token))||new Set(results.map((item:any)=>item.token)).size!==results.length)throw fail(503,'RUNNER_INVALID_RESPONSE');
        for(let index=0;index<results.length;index++)tokens.push({token:results[index].token,expected:claimed.kind==='submit'?claimed.tests[index].output:null});
      }
      const commit=await pool.connect();
      try{
        await commit.query('BEGIN');
        const lease=await commit.query(`SELECT job_id FROM clab_recreated.execution_outbox
          WHERE id=$1 AND state='LEASED' AND lease_owner=$2 AND lease_expires_at>now() FOR UPDATE`,[claimed.outbox_id,claimed.leaseOwner]);
        if(!lease.rowCount){await commit.query('ROLLBACK');return true;}
        const updated=await commit.query(`UPDATE clab_recreated.execution_jobs SET provider_tokens=$2::jsonb,dispatch_state='SUBMITTED',next_poll_at=now(),
          dispatched_at=now(),updated_at=now() WHERE id=$1 AND state='QUEUED' AND dispatch_state='SUBMITTING' RETURNING id`,[claimed.job_id,JSON.stringify(tokens)]);
        if(!updated.rowCount){await commit.query('ROLLBACK');return true;}
        await commit.query(`UPDATE clab_recreated.execution_outbox SET state='DELIVERED',lease_owner=NULL,lease_expires_at=NULL,
          heartbeat_at=NULL,last_error_code=NULL,updated_at=now() WHERE id=$1 AND state='LEASED' AND lease_owner=$2`,[claimed.outbox_id,claimed.leaseOwner]);
        await commit.query('COMMIT');
      }catch(error){await commit.query('ROLLBACK');throw error;}finally{commit.release();}
    }catch(error){
      const rejected=(error as Error).message==='RUNNER_REJECTED';
      const code=rejected?'RUNNER_REJECTED':'RUNNER_SUBMISSION_UNCONFIRMED';
      const dispatchState=rejected?'REJECTED':'AMBIGUOUS';
      const outboxState=rejected?'DEAD':'AMBIGUOUS';
      const failure=await pool.connect();
      try{
        await failure.query('BEGIN');
        const lease=await failure.query(`SELECT job_id FROM clab_recreated.execution_outbox
          WHERE id=$1 AND state='LEASED' AND lease_owner=$2 FOR UPDATE`,[claimed.outbox_id,claimed.leaseOwner]);
        if(lease.rowCount){
          await failure.query(`UPDATE clab_recreated.execution_jobs SET state='SYSTEM_FAILED',dispatch_state=$2,
            result_public=$3::jsonb,updated_at=now() WHERE id=$1 AND state IN ('QUEUED','RUNNING') AND dispatch_state='SUBMITTING'`,
            [claimed.job_id,dispatchState,JSON.stringify({error:code})]);
          await failure.query(`UPDATE clab_recreated.execution_outbox SET state=$2,lease_owner=NULL,lease_expires_at=NULL,
            heartbeat_at=NULL,last_error_code=$3,updated_at=now() WHERE id=$1 AND state='LEASED' AND lease_owner=$4`,
            [claimed.outbox_id,outboxState,code,claimed.leaseOwner]);
        }
        await failure.query('COMMIT');
      }catch(persistError){
        await failure.query('ROLLBACK').catch(()=>{});
        console.error('execution-dispatch-state-persist-failed:',(persistError as Error).name);
      }finally{failure.release();}
    }
    return true;
  }

  async function drainExecutionOutbox(){
    if(!judge0?.enabled||dispatchStopping||dispatchInFlight)return;
    dispatchInFlight=(async()=>{
      await reconcileExpiredDispatchLeases();
      for(let index=0;index<2&&!dispatchStopping;index++)if(!await dispatchOneOutboxJob())break;
    })().catch(error=>console.error('execution-dispatch-worker-error:',(error as Error).name)).finally(()=>{dispatchInFlight=undefined;});
    await dispatchInFlight;
  }

  const terminalExecutionStates=new Set(['FINISHED','COMPILE_ERROR','RUNTIME_ERROR','TIME_LIMIT_EXCEEDED','WRONG_ANSWER','ACCEPTED','SYSTEM_FAILED','REJECTED']);
  const pollWorkerId='poll-'+randomUUID();
  let pollStopping=false;
  let pollInFlight:Promise<void>|undefined;

  async function claimExecutionPoll(id?:string,ownerId?:string){
    const client=await pool.connect(),claimOwner=pollWorkerId+'-'+randomUUID();
    try{
      await client.query('BEGIN');
      let result;
      if(id&&ownerId){
        result=await client.query(`UPDATE clab_recreated.execution_jobs
          SET poll_lease_owner=$3,poll_lease_expires_at=now()+interval '15 seconds',poll_attempt_count=poll_attempt_count+1
          WHERE id=$1 AND owner_id=$2 AND state IN ('QUEUED','RUNNING') AND dispatch_state='SUBMITTED'
            AND provider_tokens<>'[]'::jsonb AND next_poll_at<=now()
            AND (poll_lease_expires_at IS NULL OR poll_lease_expires_at<now())
          RETURNING *`,[id,ownerId,claimOwner]);
      }else{
        result=await client.query(`WITH due AS (
            SELECT id FROM clab_recreated.execution_jobs
            WHERE state IN ('QUEUED','RUNNING') AND dispatch_state='SUBMITTED'
              AND provider_tokens<>'[]'::jsonb AND next_poll_at<=now()
              AND created_at>=now()-interval '10 minutes'
              AND (poll_lease_expires_at IS NULL OR poll_lease_expires_at<now())
            ORDER BY next_poll_at,created_at LIMIT 4 FOR UPDATE SKIP LOCKED
          )
          UPDATE clab_recreated.execution_jobs j
          SET poll_lease_owner=$1,poll_lease_expires_at=now()+interval '15 seconds',poll_attempt_count=poll_attempt_count+1
          FROM due WHERE j.id=due.id RETURNING j.*`,[claimOwner]);
      }
      await client.query('COMMIT');
      return result.rows as any[];
    }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
  }

  async function pollClaimedExecution(row:any,propagateTransient=false){
    const id=String(row.id),leaseOwner=String(row.poll_lease_owner),tokens=row.provider_tokens as Array<{token:string;expected:string|null}>;
    const current=async()=>{
      const result=await pool.query('SELECT state,result_public FROM clab_recreated.execution_jobs WHERE id=$1',[id]);
      return {jobId:id,state:result.rows[0]?.state||'SYSTEM_FAILED',...(result.rows[0]?.result_public&&Object.keys(result.rows[0].result_public).length?{result:result.rows[0].result_public}:{})};
    };
    try{
      const batch=await judgeRequest('/submissions/batch?tokens='+tokens.map(x=>encodeURIComponent(x.token)).join(',')+'&base64_encoded=true&fields=token,status_id,stdout,stderr,compile_output,message,exit_code,time,memory');
      const returned=Array.isArray(batch.submissions)?batch.submissions:[];
      if(returned.length!==tokens.length||returned.some((item:any)=>!item||typeof item!=='object'||Array.isArray(item)||typeof item.token!=='string'||['stdout','stderr','compile_output'].some(k=>item[k]!==undefined&&item[k]!==null&&typeof item[k]!=='string')))throw fail(503,'RUNNER_INVALID_RESPONSE');
      const byToken=new Map<string,Record<string,any>>(returned.map((item:any)=>[String(item.token),item] as const));
      const results=tokens.map(item=>byToken.get(item.token));
      if(byToken.size!==tokens.length||results.some(item=>!item))throw fail(503,'RUNNER_INVALID_RESPONSE');
      const ordered=results as Record<string,any>[],statusId=(x:any)=>Number(x.status_id??x.status?.id),statuses=ordered.map(statusId);
      if(statuses.some(x=>!Number.isInteger(x)||x<1||x>14))throw fail(503,'RUNNER_INVALID_RESPONSE');
      const pending=statuses.some(x=>x===1||x===2);
      if(pending){
        const running=await pool.query(`UPDATE clab_recreated.execution_jobs
          SET state='RUNNING',next_poll_at=now()+interval '2 seconds',poll_lease_owner=NULL,poll_lease_expires_at=NULL,updated_at=now()
          WHERE id=$1 AND poll_lease_owner=$2 AND poll_lease_expires_at>now() AND state IN ('QUEUED','RUNNING') RETURNING state`,[id,leaseOwner]);
        return running.rowCount?{jobId:id,state:running.rows[0].state}:current();
      }
      const compile=ordered.find(x=>statusId(x)===6),timeout=ordered.find(x=>statusId(x)===5),systemFailure=ordered.some(x=>statusId(x)===13),runtime=ordered.find(x=>[7,8,9,10,11,12,14].includes(statusId(x)));
      const passedCases=ordered.map((x,i)=>statusId(x)===3&&(row.kind==='run'||normalizeOutput(decodeBase64(x.stdout))===normalizeOutput(tokens[i].expected||'')));
      const passed=passedCases.filter(Boolean).length;
      const state=systemFailure?'SYSTEM_FAILED':compile?'COMPILE_ERROR':timeout?'TIME_LIMIT_EXCEEDED':runtime?'RUNTIME_ERROR':row.kind==='run'?'FINISHED':passed===results.length?'ACCEPTED':'WRONG_ANSWER';
      const first=ordered[0],diagnostic=compile||runtime||timeout||first,outputLimitExceeded=ordered.some(x=>statusId(x)===8);
      let scoreSummary:Record<string,unknown>={};
      if(row.kind==='submit'&&!systemFailure){
        const content=await pool.query("SELECT private_data->'assessment' AS assessment,private_data->'tests' AS tests FROM clab_recreated.exercises WHERE id=$1 AND version=$2",[row.exercise_id,row.exercise_version]);
        if(content.rowCount&&content.rows[0].assessment){
          try{scoreSummary=summarizeAssessment(content.rows[0].assessment,content.rows[0].tests,passedCases) as unknown as Record<string,unknown>;}
          catch{throw fail(503,'ASSESSMENT_RESULT_INVALID');}
        }
      }
      const publicResult=row.kind==='run'?{stdout:safeText(decodeBase64(first.stdout)),stderr:safeText(decodeBase64(first.stderr)),compileOutput:safeText(decodeBase64(first.compile_output)),exitCode:first.exit_code??null,time:first.time??null,memory:first.memory??null,outputLimitExceeded}:{testsPassed:passed,testsTotal:ordered.length,outputLimitExceeded,...scoreSummary,...(compile?{compileOutput:safeText(decodeBase64(diagnostic.compile_output))}:runtime?{stderr:safeText(decodeBase64(diagnostic.stderr))}:{})};
      const commit=await pool.connect();let transitioned=false;
      try{
        await commit.query('BEGIN');
        const update=await commit.query(`UPDATE clab_recreated.execution_jobs
          SET state=$2,result_public=$3::jsonb,next_poll_at=NULL,poll_lease_owner=NULL,poll_lease_expires_at=NULL,updated_at=now()
          WHERE id=$1 AND poll_lease_owner=$4 AND poll_lease_expires_at>now() AND state IN ('QUEUED','RUNNING') RETURNING id`,[id,state,JSON.stringify(publicResult),leaseOwner]);
        transitioned=Boolean(update.rowCount);
        if(transitioned&&row.kind==='submit'&&state==='ACCEPTED'){
          const a=await commit.query('SELECT owner_id,exercise_id,exercise_version,mode,max_hint_level,diagram_viewed FROM clab_recreated.attempts WHERE id=$1',[row.attempt_id]);
          if(a.rowCount){const x=a.rows[0],classification=x.mode==='guided'||x.max_hint_level>0||x.diagram_viewed?'guided':'independent';await commit.query("INSERT INTO clab_recreated.exercise_completions(owner_id,exercise_id,exercise_version,attempt_id,classification) VALUES($1,$2,$3,$4,$5) ON CONFLICT(owner_id,exercise_id,exercise_version) DO UPDATE SET classification=CASE WHEN exercise_completions.classification='independent' OR EXCLUDED.classification='independent' THEN 'independent' ELSE 'guided' END,attempt_id=CASE WHEN exercise_completions.classification='guided' AND EXCLUDED.classification='independent' THEN EXCLUDED.attempt_id ELSE exercise_completions.attempt_id END,completed_at=CASE WHEN exercise_completions.classification='guided' AND EXCLUDED.classification='independent' THEN EXCLUDED.completed_at ELSE exercise_completions.completed_at END",[x.owner_id,x.exercise_id,x.exercise_version,row.attempt_id,classification]);}
        }
        await commit.query('COMMIT');
      }catch(error){await commit.query('ROLLBACK');throw error;}finally{commit.release();}
      return transitioned?{jobId:id,state,result:publicResult}:current();
    }catch(error){
      const code=(error as Error).message;
      if(['RUNNER_INVALID_RESPONSE','RUNNER_REJECTED','ASSESSMENT_RESULT_INVALID'].includes(code)){
        const failed=await pool.query(`UPDATE clab_recreated.execution_jobs
          SET state='SYSTEM_FAILED',result_public=$3::jsonb,next_poll_at=NULL,poll_lease_owner=NULL,poll_lease_expires_at=NULL,updated_at=now()
          WHERE id=$1 AND poll_lease_owner=$2 AND poll_lease_expires_at>now() AND state IN ('QUEUED','RUNNING') RETURNING state,result_public`,[id,leaseOwner,JSON.stringify({error:code})]);
        return failed.rowCount?{jobId:id,state:failed.rows[0].state,result:failed.rows[0].result_public}:current();
      }
      const backoff=Math.min(30,2**Math.min(Number(row.poll_attempt_count)||1,5));
      await pool.query(`UPDATE clab_recreated.execution_jobs
        SET next_poll_at=now()+($3::int*interval '1 second'),poll_lease_owner=NULL,poll_lease_expires_at=NULL
        WHERE id=$1 AND poll_lease_owner=$2 AND poll_lease_expires_at>now() AND state IN ('QUEUED','RUNNING')`,[id,leaseOwner,backoff]);
      if(propagateTransient)throw fail(503,'RUNNER_UNAVAILABLE');
      return current();
    }
  }

  async function expireOldExecutionJobs(){
    await pool.query(`WITH expired AS (
        UPDATE clab_recreated.execution_jobs
        SET state='SYSTEM_FAILED',
            dispatch_state=CASE WHEN provider_tokens='[]'::jsonb AND dispatch_state IN ('READY','SUBMITTING') THEN 'AMBIGUOUS' ELSE dispatch_state END,
            result_public='{"error":"RUNNER_JOB_TIMEOUT"}'::jsonb,
            next_poll_at=NULL,poll_lease_owner=NULL,poll_lease_expires_at=NULL,updated_at=now()
        WHERE state IN ('QUEUED','RUNNING') AND created_at<now()-interval '10 minutes'
        RETURNING id
      )
      UPDATE clab_recreated.execution_outbox o
      SET state='AMBIGUOUS',lease_owner=NULL,lease_expires_at=NULL,heartbeat_at=NULL,
          last_error_code='RUNNER_JOB_TIMEOUT',updated_at=now()
      FROM expired e WHERE o.job_id=e.id AND o.state IN ('PENDING','LEASED')`);
  }

  let lastExecutionExpirySweep=0;
  async function drainExecutionPolls(){
    if(!judge0?.enabled||pollStopping||pollInFlight)return;
    pollInFlight=(async()=>{
      if(Date.now()-lastExecutionExpirySweep>=5000){await expireOldExecutionJobs();lastExecutionExpirySweep=Date.now();}
      const due=await claimExecutionPoll();
      await Promise.all(due.filter(()=>!pollStopping).map(row=>pollClaimedExecution(row)));
    })().catch(error=>console.error('execution-poll-worker-error:',(error as Error).name)).finally(()=>{pollInFlight=undefined;});
    await pollInFlight;
  }

  async function createExecution(req:any,reply:any,kind:'run'|'submit'){
    rate('execution:'+req.identity!.id,30,60000);
    const b=req.body as {attemptId:string;source:string;stdin?:string},key=String(req.headers['idempotency-key']||'');
    if(kind==='submit'&&b.stdin!==undefined)throw fail(400,'STDIN_NOT_ALLOWED_FOR_SUBMIT');
    if(!/^[A-Za-z0-9._:-]{8,120}$/.test(key))throw fail(400,'IDEMPOTENCY_KEY_REQUIRED');
    if(!sourceOk(b.source))throw fail(413,'SOURCE_INVALID_OR_TOO_LARGE');
    if(typeof b.stdin==='string'&&Buffer.byteLength(b.stdin)>32768)throw fail(413,'STDIN_TOO_LARGE');
    const attempt=await own(b.attemptId,req.identity!.id);
    const requestHash=hash(JSON.stringify({attemptId:b.attemptId,source:b.source,stdin:b.stdin||''}));
    const prior=await pool.query('SELECT j.id,j.request_hash,j.state,j.result_public,s.id AS snapshot_id,s.content_sha256 AS source_hash FROM clab_recreated.execution_jobs j LEFT JOIN clab_recreated.source_snapshots s ON s.id=j.source_snapshot_id AND s.owner_id=j.owner_id AND s.attempt_id=j.attempt_id WHERE j.owner_id=$1 AND j.kind=$2 AND j.idempotency_key=$3',[req.identity!.id,kind,key]);
    if(prior.rowCount){
      if(prior.rows[0].request_hash!==requestHash)throw fail(409,'IDEMPOTENCY_CONFLICT');
      reply.code(202);return {jobId:prior.rows[0].id,state:prior.rows[0].state,result:prior.rows[0].result_public,snapshotId:prior.rows[0].snapshot_id,sourceHash:prior.rows[0].source_hash,replayed:true};
    }
    if(!judge0)throw fail(503,'JUDGE0_NOT_CONFIGURED');
    if(!judge0.enabled)throw fail(503,'EXECUTION_DISABLED');
    const exercise=await pool.query('SELECT published,private_data FROM clab_recreated.exercises WHERE id=$1 AND version=$2',[attempt.exercise_id,attempt.exercise_version]);
    if(!exercise.rowCount||!exercise.rows[0].published)throw fail(409,'PROBLEM_VERSION_RETIRED');
    const tests=kind==='submit'?exercise.rows[0].private_data?.tests:[{input:b.stdin||'',output:null}];
    if(!Array.isArray(tests)||!tests.length||tests.length>20)throw fail(409,'TEST_SUITE_NOT_CONFIGURED');
    for(const t of tests)if(typeof t.input!=='string'||kind==='submit'&&typeof t.output!=='string')throw fail(409,'TEST_SUITE_INVALID');
    const id=randomUUID(),snapshotId=randomUUID(),sourceHash=hash(b.source),reservation=await pool.connect();
    try{
      await reservation.query('BEGIN');
      await reservation.query('SELECT pg_advisory_xact_lock(112605)');
      const repeated=await reservation.query('SELECT j.id,j.request_hash,j.state,j.result_public,s.id AS snapshot_id,s.content_sha256 AS source_hash FROM clab_recreated.execution_jobs j LEFT JOIN clab_recreated.source_snapshots s ON s.id=j.source_snapshot_id AND s.owner_id=j.owner_id AND s.attempt_id=j.attempt_id WHERE j.owner_id=$1 AND j.kind=$2 AND j.idempotency_key=$3',[req.identity!.id,kind,key]);
      if(repeated.rowCount){
        if(repeated.rows[0].request_hash!==requestHash)throw fail(409,'IDEMPOTENCY_CONFLICT');
        await reservation.query('COMMIT');reply.code(202);return {jobId:repeated.rows[0].id,state:repeated.rows[0].state,result:repeated.rows[0].result_public,snapshotId:repeated.rows[0].snapshot_id,sourceHash:repeated.rows[0].source_hash,replayed:true};
      }
      await reservation.query("UPDATE clab_recreated.execution_jobs SET state='SYSTEM_FAILED',dispatch_state=CASE WHEN state='QUEUED' AND provider_tokens='[]'::jsonb THEN 'AMBIGUOUS' ELSE dispatch_state END,result_public=CASE WHEN state='QUEUED' AND dispatch_state='NOT_QUEUED' AND provider_tokens='[]'::jsonb AND updated_at<now()-interval '15 seconds' AND created_at>=now()-interval '10 minutes' THEN $1::jsonb ELSE $2::jsonb END,updated_at=now() WHERE state IN ('QUEUED','RUNNING') AND (((state='QUEUED' AND dispatch_state='NOT_QUEUED' AND provider_tokens='[]'::jsonb) AND updated_at<now()-interval '15 seconds') OR created_at<now()-interval '10 minutes')",[JSON.stringify({error:'RUNNER_SUBMISSION_UNCONFIRMED'}),JSON.stringify({error:'RUNNER_JOB_TIMEOUT'})]);
      await reservation.query("UPDATE clab_recreated.execution_outbox SET state='AMBIGUOUS',lease_owner=NULL,lease_expires_at=NULL,heartbeat_at=NULL,last_error_code='RUNNER_JOB_TIMEOUT',updated_at=now() WHERE state IN ('PENDING','LEASED') AND job_id IN (SELECT id FROM clab_recreated.execution_jobs WHERE state='SYSTEM_FAILED' AND dispatch_state='AMBIGUOUS')");
      const active=await reservation.query("SELECT count(*)::int n FROM clab_recreated.execution_jobs WHERE state IN ('QUEUED','RUNNING')");
      if(active.rows[0].n>=4)throw fail(429,'QUEUE_FULL');
      await reservation.query('INSERT INTO clab_recreated.source_snapshots(id,owner_id,attempt_id,source,content_sha256) VALUES($1,$2,$3,$4,$5)',[snapshotId,req.identity!.id,attempt.id,b.source,sourceHash]);
      await reservation.query("INSERT INTO clab_recreated.execution_jobs(id,owner_id,attempt_id,exercise_id,exercise_version,kind,state,idempotency_key,request_hash,provider_tokens,policy_version,source_snapshot_id,stdin,dispatch_state) VALUES($1,$2,$3,$4,$5,$6,'QUEUED',$7,$8,'[]'::jsonb,'c17-small-1',$9,$10,'READY')",[id,req.identity!.id,attempt.id,attempt.exercise_id,attempt.exercise_version,kind,key,requestHash,snapshotId,b.stdin||'']);
      await reservation.query("INSERT INTO clab_recreated.execution_outbox(id,job_id,state) VALUES($1,$2,'PENDING')",[randomUUID(),id]);
      await reservation.query('COMMIT');
    }catch(e){await reservation.query('ROLLBACK');if((e as {code?:string}).code==='23505')throw fail(429,'QUEUE_FULL');throw e;}finally{reservation.release();}
    reply.code(202);return {jobId:id,state:'QUEUED',poll:'/api/execution-jobs/'+id,snapshotId,sourceHash};
  }
  for(const [path,kind] of [['/api/runs','run'],['/api/submissions','submit']] as const){
    app.post(path,{schema:{body:{type:'object',additionalProperties:false,required:['attemptId','source'],properties:{attemptId:{type:'string',format:'uuid'},source:{type:'string',minLength:1,maxLength:32768},stdin:{type:'string',maxLength:32768}}}}},(req,reply)=>createExecution(req,reply,kind));
  }
  app.get('/api/execution-jobs/:id/source',{schema:{params}},async req=>{
    const id=(req.params as {id:string}).id;
    rate('job-source:'+req.identity!.id,10,60000);
    const snapshot=await pool.query('SELECT s.source,s.content_sha256,s.created_at FROM clab_recreated.execution_jobs j JOIN clab_recreated.source_snapshots s ON s.id=j.source_snapshot_id AND s.owner_id=j.owner_id AND s.attempt_id=j.attempt_id WHERE j.id=$1 AND j.owner_id=$2',[id,req.identity!.id]);
    if(!snapshot.rowCount)throw fail(404,'EXECUTION_JOB_NOT_FOUND');
    const row=snapshot.rows[0];
    if(typeof row.source!=='string'||hash(row.source)!==row.content_sha256)throw fail(500,'SOURCE_SNAPSHOT_HASH_MISMATCH');
    return {source:row.source,contentSha256:row.content_sha256,createdAt:row.created_at};
  });
  app.get('/api/execution-jobs/:id',{schema:{params}},async req=>{
    const id=(req.params as {id:string}).id,ownerId=req.identity!.id;
    rate('job-poll:'+ownerId+':'+id,2,1000);
    const job=await pool.query("SELECT *,created_at<now()-interval '10 minutes' AS age_expired,dispatch_state='NOT_QUEUED' AND updated_at<now()-interval '15 seconds' AS submission_expired FROM clab_recreated.execution_jobs WHERE id=$1 AND owner_id=$2",[id,ownerId]);
    if(!job.rowCount)throw fail(404,'EXECUTION_JOB_NOT_FOUND');
    const row=job.rows[0],tokens=row.provider_tokens as Array<{token:string;expected:string|null}>;
    if(!tokens.length){
      if(row.age_expired){
        await expireOldExecutionJobs();
      }else if(row.state==='QUEUED'&&row.dispatch_state==='NOT_QUEUED'&&row.submission_expired){
        const expired=await pool.query("UPDATE clab_recreated.execution_jobs SET state='SYSTEM_FAILED',dispatch_state='AMBIGUOUS',result_public=$2,next_poll_at=NULL,updated_at=now() WHERE id=$1 AND state='QUEUED' AND dispatch_state='NOT_QUEUED' AND provider_tokens='[]'::jsonb AND updated_at<now()-interval '15 seconds' RETURNING state,result_public",[id,{error:'RUNNER_SUBMISSION_UNCONFIRMED'}]);
        if(expired.rowCount)return {jobId:id,state:expired.rows[0].state,result:expired.rows[0].result_public};
      }
      const current=await pool.query('SELECT state,result_public FROM clab_recreated.execution_jobs WHERE id=$1 AND owner_id=$2',[id,ownerId]);
      return {jobId:id,state:current.rows[0]?.state||'SYSTEM_FAILED',...(current.rows[0]?.result_public&&Object.keys(current.rows[0].result_public).length?{result:current.rows[0].result_public}:{})};
    }
    if(terminalExecutionStates.has(row.state))return {jobId:id,state:row.state,...(row.result_public?{result:row.result_public}:{})};
    if(row.age_expired){
      await expireOldExecutionJobs();
      const current=await pool.query('SELECT state,result_public FROM clab_recreated.execution_jobs WHERE id=$1 AND owner_id=$2',[id,ownerId]);
      return {jobId:id,state:current.rows[0]?.state||'SYSTEM_FAILED',result:current.rows[0]?.result_public};
    }
    const claimed=await claimExecutionPoll(id,ownerId);
    if(claimed.length)return pollClaimedExecution(claimed[0],true);
    const current=await pool.query('SELECT state,result_public FROM clab_recreated.execution_jobs WHERE id=$1 AND owner_id=$2',[id,ownerId]);
    return {jobId:id,state:current.rows[0]?.state||'SYSTEM_FAILED',...(current.rows[0]?.result_public&&Object.keys(current.rows[0].result_public).length?{result:current.rows[0].result_public}:{})};
  });
  for(const url of ['/','/index.html'])app.get(url,async(_req,reply)=>reply.type('text/html').send(readFileSync(join(root,'dist/web/index.html'))));
  app.get('/assets/:file',async(req,reply)=>{
    const name=(req.params as {file:string}).file,safeName=basename(name);
    if(safeName!==name||!/^[A-Za-z0-9_.-]+\.(js|css)$/.test(safeName))throw fail(404,'NOT_FOUND');
    try{return reply.type(safeName.endsWith('.js')?'text/javascript':'text/css').send(readFileSync(join(root,'dist/web/assets',safeName)));}
    catch{throw fail(404,'NOT_FOUND');}
  });
  app.setNotFoundHandler((_req,reply)=>reply.code(404).send({error:'NOT_FOUND'}));
  if(judge0?.enabled){
    const dispatchTimer=setInterval(()=>{void drainExecutionOutbox();},500);
    const pollTimer=setInterval(()=>{void drainExecutionPolls();},500);
    dispatchTimer.unref();pollTimer.unref();
    app.addHook('onClose',async()=>{
      dispatchStopping=true;pollStopping=true;
      clearInterval(dispatchTimer);clearInterval(pollTimer);
      if(dispatchInFlight)await dispatchInFlight;
      if(pollInFlight)await pollInFlight;
    });
    void drainExecutionOutbox();void drainExecutionPolls();
  }
  return app;
}
