/** Local-only persistent native PostgreSQL launcher. Does not create OS users/change privileges. */
import EmbeddedPostgres from 'embedded-postgres';
import {Pool} from 'pg';
import {randomBytes} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {migrate} from '../apps/api/src/store.js';
import {createApp} from '../apps/api/src/app.js';
if(!['local-poc','docker-poc'].includes(process.env.CLAB_MODE||''))throw Error('Set CLAB_MODE=local-poc or docker-poc.');
if(process.getuid?.()===0)throw Error('Run as non-root. No automatic privilege changes.');
const adminEmail=process.env.CLAB_ADMIN_EMAIL||'',adminPassword=process.env.CLAB_ADMIN_PASSWORD||'';
if(!adminEmail||!adminPassword)throw Error('Set CLAB_ADMIN_EMAIL and CLAB_ADMIN_PASSWORD before starting.');
const root=resolve('.'),dir=resolve(process.env.CLAB_DATA_DIR||'.local-data');
mkdirSync(dir,{recursive:true,mode:0o700});
const pw=join(dir,'pg-password'),password=existsSync(pw)?readFileSync(pw,'utf8'):randomBytes(32).toString('hex');
if(!existsSync(pw))writeFileSync(pw,password,{mode:0o600});
const pgPort=Number(process.env.CLAB_PG_PORT||55439),port=Number(process.env.PORT||8788),host=process.env.HOST||'127.0.0.1',origin=process.env.APP_ORIGIN||`http://127.0.0.1:${port}`;
const db=new EmbeddedPostgres({databaseDir:join(dir,'pg'),user:'clab',password,port:pgPort,persistent:true,createPostgresUser:false,autoRehydrateSymlinks:true,onLog:()=>{},onError:()=>{}});
const judgeUrl=process.env.JUDGE0_URL?.trim(),judge0=judgeUrl?{url:judgeUrl,token:process.env.JUDGE0_TOKEN,languageId:Number(process.env.JUDGE0_C_LANGUAGE_ID||50)}:undefined;
let pool:Pool|undefined,app:Awaited<ReturnType<typeof createApp>>|undefined,started=false,closing=false;
async function stop(){if(closing)return;closing=true;try{if(app)await app.close();if(pool)await pool.end();}finally{if(started)await db.stop();}}
try{
  if(!existsSync(join(dir,'pg/PG_VERSION')))await db.initialise();
  await db.start();started=true;
  pool=new Pool({host:'127.0.0.1',port:pgPort,user:'clab',password,database:'postgres',max:5});
  await migrate(pool,root);
  app=await createApp({pool,root,origin,adminBootstrap:{email:adminEmail,password:adminPassword,displayName:process.env.CLAB_ADMIN_NAME||'Owner'},judge0});
  await app.listen({host,port});
  console.log(`CodeLearn POC at ${origin}; Judge0 ${judge0?'configured':'not configured'}.`);
  process.once('SIGINT',()=>void stop());process.once('SIGTERM',()=>void stop());
}catch(e){await stop();throw e;}