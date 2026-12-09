/** Local-only persistent native PostgreSQL launcher. Does not create OS users/change privileges. */
import EmbeddedPostgres from 'embedded-postgres';
import {Pool} from 'pg';
import {randomBytes} from 'node:crypto';
import {lstatSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join,parse,sep} from 'node:path';
import {migrate} from '../apps/api/src/store.js';
import {createApp} from '../apps/api/src/app.js';
const mode=process.env.CLAB_MODE||'';
if(!['local-poc','docker-poc'].includes(mode))throw Error('Set CLAB_MODE=local-poc or docker-poc.');
if(process.getuid?.()===0)throw Error('Run as non-root. No automatic privilege changes.');
const adminEmail=process.env.CLAB_ADMIN_EMAIL||'',adminPassword=process.env.CLAB_ADMIN_PASSWORD||'';
if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)||adminPassword.length<14)throw Error('ADMIN_BOOTSTRAP_INVALID');
const root=resolve('.'),dir=resolve(process.env.CLAB_DATA_DIR||'.local-data'),uid=process.getuid?.();
const pgPort=Number(process.env.CLAB_PG_PORT||55439),port=Number(process.env.PORT||8788),database=process.env.CLAB_PG_DATABASE||'postgres';
if(!/^[a-z][a-z0-9_]{0,62}$/.test(database))throw Error('CLAB_PG_DATABASE_INVALID');
if(!Number.isInteger(pgPort)||pgPort<1||pgPort>65535)throw Error('CLAB_PG_PORT_INVALID');
if(!Number.isInteger(port)||port<1||port>65535)throw Error('PORT_INVALID');
if(pgPort===port)throw Error('CLAB_PORT_COLLISION');
const host=process.env.HOST||'127.0.0.1',origin=process.env.APP_ORIGIN||`http://127.0.0.1:${port}`;
if(mode==='local-poc'&&!['127.0.0.1','::1','localhost'].includes(host))throw Error('LOCAL_HOST_NOT_LOOPBACK');
let originUrl:URL;
try{originUrl=new URL(origin);}catch{throw Error('APP_ORIGIN_INVALID');}
if(!['http:','https:'].includes(originUrl.protocol)||originUrl.username||originUrl.password||originUrl.pathname!=='/'||originUrl.search||originUrl.hash)throw Error('APP_ORIGIN_INVALID');
if(mode==='local-poc'&&originUrl.protocol!=='http:')throw Error('APP_ORIGIN_INVALID');
const expectedOriginHost=host==='::1'?'[::1]':host;
if(mode==='local-poc'&&originUrl.hostname!==expectedOriginHost)throw Error('LOCAL_ORIGIN_NOT_LOOPBACK');
const originPort=Number(originUrl.port||(originUrl.protocol==='https:'?'443':'80'));
if(mode==='local-poc'&&originPort!==port)throw Error('APP_ORIGIN_PORT_MISMATCH');
if(uid===undefined)throw Error('LOCAL_DATA_OWNER_CHECK_UNAVAILABLE');
function assertNoSymlinkPath(path:string,errorCode:string){
  const absolute=resolve(path),rootPath=parse(absolute).root;let current=rootPath;
  for(const part of absolute.slice(rootPath.length).split(sep).filter(Boolean)){
    current=join(current,part);
    try{if(lstatSync(current).isSymbolicLink())throw Error(errorCode);}
    catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')break;throw error;}
  }
}
assertNoSymlinkPath(dir,'CLAB_DATA_PATH_SYMLINK');
mkdirSync(dir,{recursive:true,mode:0o700});
function assertPrivateDirectory(path:string,errorCode:string){
  const directory=lstatSync(path);
  if(directory.isSymbolicLink()||!directory.isDirectory()||directory.uid!==uid||(directory.mode&0o077)!==0||(directory.mode&0o700)!==0o700)throw Error(errorCode);
}
function assertOwnedRegularFile(path:string,errorCode:string){
  const file=lstatSync(path);
  if(file.isSymbolicLink()||!file.isFile()||file.uid!==uid)throw Error(errorCode);
}
assertPrivateDirectory(dir,'CLAB_DATA_DIR_PERMISSIONS');
const pgDir=join(dir,'pg'),pgVersion=join(pgDir,'PG_VERSION');
try{assertPrivateDirectory(pgDir,'CLAB_POSTGRES_DIR_PERMISSIONS');}
catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
let pgVersionExists=true;
try{assertOwnedRegularFile(pgVersion,'CLAB_POSTGRES_VERSION_FILE_INVALID');}
catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')pgVersionExists=false;else throw error;}
const pw=join(dir,'pg-password');
function loadPassword():string{
  try{
    const file=lstatSync(pw);
    if(file.isSymbolicLink()||!file.isFile()||file.uid!==uid||(file.mode&0o077)!==0||(file.mode&0o100)!==0||(file.mode&0o400)===0)throw Error('CLAB_PASSWORD_FILE_PERMISSIONS');
    const value=readFileSync(pw,'utf8');
    if(!/^[a-f0-9]{64}$/.test(value))throw Error('CLAB_PASSWORD_FILE_INVALID');
    return value;
  }catch(error){
    if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;
    const value=randomBytes(32).toString('hex');
    try{writeFileSync(pw,value,{mode:0o600,flag:'wx'});return value;}
    catch(writeError){if((writeError as NodeJS.ErrnoException).code==='EEXIST')return loadPassword();throw writeError;}
  }
}
const password=loadPassword();

const db=new EmbeddedPostgres({databaseDir:pgDir,user:'clab',password,port:pgPort,persistent:true,createPostgresUser:false,autoRehydrateSymlinks:true,onLog:()=>{},onError:()=>{}});
const judgeUrl=process.env.JUDGE0_URL?.trim(),judge0=judgeUrl?{url:judgeUrl,token:process.env.JUDGE0_TOKEN,languageId:Number(process.env.JUDGE0_C_LANGUAGE_ID||50),enabled:process.env.JUDGE0_EXECUTION_ENABLED==='true'}:undefined;
let pool:Pool|undefined,app:Awaited<ReturnType<typeof createApp>>|undefined,started=false,closing=false;
async function stop(){if(closing)return;closing=true;try{if(app)await app.close();}finally{try{if(pool)await pool.end();}finally{if(started)await db.stop();}}}
// embedded-postgres installs an exit hook that stops PostgreSQL before Fastify and pg close.
// This launcher owns the ordered shutdown so its global signal hooks must not race it.
process.removeAllListeners('SIGINT');process.removeAllListeners('SIGTERM');
const shutdown=()=>{void stop().catch(error=>{console.error('CodeLearn shutdown failed',error);process.exitCode=1;});};
process.once('SIGINT',shutdown);process.once('SIGTERM',shutdown);
try{
  try{assertPrivateDirectory(pgDir,'CLAB_POSTGRES_DIR_PERMISSIONS');}
  catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
  if(!pgVersionExists)await db.initialise();
  assertPrivateDirectory(pgDir,'CLAB_POSTGRES_DIR_PERMISSIONS');
  assertOwnedRegularFile(pgVersion,'CLAB_POSTGRES_VERSION_FILE_INVALID');
  await db.start();started=true;
  pool=new Pool({host:'127.0.0.1',port:pgPort,user:'clab',password,database,max:5});
  pool.on('error',error=>{if(!closing)console.error('PostgreSQL idle client error',error);});
  await migrate(pool,root);
  app=await createApp({pool,root,origin,adminBootstrap:{email:adminEmail,password:adminPassword,displayName:process.env.CLAB_ADMIN_NAME||'Owner'},judge0});
  await app.listen({host,port});
  console.log(`CodeLearn POC at ${origin}; Judge0 ${!judge0?'not configured':judge0.enabled?'dispatch opt-in enabled':'configured; dispatch disabled'}.`);
}catch(e){await stop();throw e;}