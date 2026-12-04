// Test-only native PostgreSQL. Does not alter content/catalog.json or persist synthetic exercise in workspace.
import EmbeddedPostgres from 'embedded-postgres';
import {Pool} from 'pg';
import {randomBytes} from 'node:crypto';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {migrate,importCatalog} from '../apps/api/src/store.js';
import {createApp} from '../apps/api/src/app.js';
const dir=mkdtempSync(join(tmpdir(),'clab-browser-test-')),password=randomBytes(32).toString('hex'),port=Number(process.env.PORT),pgPort=Number(process.env.CLAB_PG_PORT),root=resolve('.');
const db=new EmbeddedPostgres({databaseDir:join(dir,'pg'),user:'clab',password,port:pgPort,persistent:true,createPostgresUser:false,autoRehydrateSymlinks:true,onLog:()=>{},onError:()=>{}});
let pool:Pool|undefined,app:Awaited<ReturnType<typeof createApp>>|undefined,started=false,closing=false;
async function stop(){if(closing)return;closing=true;try{if(app)await app.close();if(pool)await pool.end();}finally{if(started)await db.stop();}}
try{
  await db.initialise();await db.start();started=true;
  pool=new Pool({host:'127.0.0.1',port:pgPort,user:'clab',password,database:'postgres'});
  await migrate(pool,root);
  if(process.env.CLAB_TEST_FIXTURE==='yes'){
    await importCatalog(pool,[{id:'bt-0001',version:'TEST-ONLY',title:'TEST FIXTURE — không phải bài phục hồi',statement:'Dữ liệu test tạm để kiểm tra luồng lưu nháp, không phải đề gốc.',origin:'synthetic_test_only'}]);
    await pool.query("UPDATE clab_recreated.exercises SET published=true WHERE id='bt-0001' AND version='TEST-ONLY'");
  }
  app=await createApp({pool,root,origin:`http://127.0.0.1:${port}`,adminBootstrap:{email:'owner@test.invalid',password:'temporary-browser-test-password',displayName:'Test Owner'}});
  await app.listen({host:'127.0.0.1',port});
  console.log(`BROWSER_URL http://127.0.0.1:${port}/`);
  process.once('SIGTERM',()=>void stop());process.once('SIGINT',()=>void stop());
}catch(e){await stop();throw e;}