import {Pool} from 'pg';
import {fileURLToPath} from 'node:url';
import {createApp} from './app.js';
import {migrate} from './store.js';

if(!['local-poc','docker-poc'].includes(process.env.CLAB_MODE||'')||!process.env.DATABASE_URL)throw Error('Set CLAB_MODE and DATABASE_URL. the app applies migrations before binding the HTTP listener.');
let configuredDatabase:URL;try{configuredDatabase=new URL(process.env.DATABASE_URL);}catch{throw Error('DATABASE_URL_INVALID');}
if(!['postgres:','postgresql:'].includes(configuredDatabase.protocol)||!configuredDatabase.hostname||configuredDatabase.search||configuredDatabase.hash)throw Error('DATABASE_URL_MUST_BE_POSTGRESQL');
const adminEmail=process.env.CLAB_ADMIN_EMAIL||'';
const adminPassword=process.env.CLAB_ADMIN_PASSWORD||'';
if(!adminEmail||!adminPassword)throw Error('Set CLAB_ADMIN_EMAIL and CLAB_ADMIN_PASSWORD before starting the application.');
const root=fileURLToPath(new URL('../../../../',import.meta.url));
const mode=process.env.CLAB_MODE||'',port=Number(process.env.PORT||8788),host=process.env.HOST||'127.0.0.1',origin=process.env.APP_ORIGIN||`http://127.0.0.1:${port}`;
if(!Number.isInteger(port)||port<1||port>65535)throw Error('PORT_INVALID');
if(mode==='local-poc'){
  let databaseUrl:URL;try{databaseUrl=new URL(process.env.DATABASE_URL!);}catch{throw Error('LOCAL_DATABASE_ONLY');}
  if(!['postgres:','postgresql:'].includes(databaseUrl.protocol)||!['localhost','127.0.0.1','[::1]'].includes(databaseUrl.hostname)||databaseUrl.search||databaseUrl.hash)throw Error('LOCAL_DATABASE_ONLY');
  if(Number(databaseUrl.port||5432)===port)throw Error('LOCAL_PORT_COLLISION');
  if(!['127.0.0.1','::1','localhost'].includes(host))throw Error('LOCAL_BIND_LOOPBACK_ONLY');
  let originUrl:URL;try{originUrl=new URL(origin);}catch{throw Error('APP_ORIGIN_INVALID');}
  const expectedHost=host==='::1'?'[::1]':host,originPort=originUrl.port?Number(originUrl.port):(originUrl.protocol==='https:'?443:80);
  if(originUrl.protocol!=='http:'||originUrl.hostname!==expectedHost)throw Error('LOCAL_ORIGIN_LOOPBACK_ONLY');
  if(originPort!==port)throw Error('APP_ORIGIN_PORT_MISMATCH');
}
const pool=new Pool({connectionString:process.env.DATABASE_URL,max:5});
const judgeUrl=process.env.JUDGE0_URL?.trim();
const judge0=judgeUrl?{url:judgeUrl,token:process.env.JUDGE0_TOKEN,languageId:Number(process.env.JUDGE0_C_LANGUAGE_ID||50),enabled:process.env.JUDGE0_EXECUTION_ENABLED==='true'}:undefined;
let app:Awaited<ReturnType<typeof createApp>>|undefined;
try{
  await migrate(pool,root);
  app=await createApp({pool,root,origin,adminBootstrap:{email:adminEmail,password:adminPassword,displayName:process.env.CLAB_ADMIN_NAME||'Owner'},judge0});
  await app.listen({host,port});
}catch(error){
  try{if(app)await app.close();}finally{await pool.end();}
  throw error;
}
if(!app)throw Error('APP_START_FAILED');
const runningApp=app;
console.log(`CodeLearn POC listening at ${origin}; Judge0 ${!judge0?'not configured':judge0.enabled?'dispatch opt-in enabled':'configured; dispatch disabled'}.`);
let closing=false;
async function stop(){if(closing)return;closing=true;try{await runningApp.close();}finally{await pool.end();}}
const shutdown=()=>{void stop().catch(error=>{console.error('CodeLearn shutdown failed',error);process.exitCode=1;});};
process.once('SIGINT',shutdown);process.once('SIGTERM',shutdown);