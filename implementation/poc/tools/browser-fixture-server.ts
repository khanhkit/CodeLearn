// Test-only native PostgreSQL. Does not alter content/catalog.json or persist synthetic exercise in workspace.
import EmbeddedPostgres from 'embedded-postgres';
import {Pool} from 'pg';
import {randomBytes} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {migrate,importCatalog,importReviewedCatalog} from '../apps/api/src/store.js';
import {createApp} from '../apps/api/src/app.js';
const dir=mkdtempSync(join(tmpdir(),'clab-browser-test-')),password=randomBytes(32).toString('hex'),port=Number(process.env.PORT),pgPort=Number(process.env.CLAB_PG_PORT),root=resolve('.');
const db=new EmbeddedPostgres({databaseDir:join(dir,'pg'),user:'clab',password,port:pgPort,persistent:true,createPostgresUser:false,autoRehydrateSymlinks:true,onLog:()=>{},onError:()=>{}});
let pool:Pool|undefined,app:Awaited<ReturnType<typeof createApp>>|undefined,started=false,closing=false;
async function stop(){if(closing)return;closing=true;try{if(app)await app.close();if(pool)await pool.end();}finally{try{if(started)await db.stop();}finally{rmSync(dir,{recursive:true,force:true});}}}
// embedded-postgres installs a signal exit hook that races app/pool shutdown.
process.removeAllListeners('SIGINT');process.removeAllListeners('SIGTERM');
const shutdown=()=>{void stop().catch(error=>{console.error('Browser fixture shutdown failed',error);process.exitCode=1;});};
process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
try{
  await db.initialise();await db.start();started=true;
  pool=new Pool({host:'127.0.0.1',port:pgPort,user:'clab',password,database:'postgres'});
  pool.on('error',error=>{if(!closing)console.error('Browser fixture PostgreSQL idle client error',error);});
  await migrate(pool,root);
  if(process.env.CLAB_TEST_FIXTURE==='yes'){
    await importCatalog(pool,[{id:'bt-0001',version:'TEST-ONLY',title:'TEST FIXTURE — không phải bài phục hồi',statement:'Dữ liệu test tạm để kiểm tra luồng lưu nháp, không phải đề gốc.',origin:'synthetic_test_only'},{id:'bt-0002',version:'TEST-ONLY',title:'SECOND FIXTURE — navigation',statement:'Bài synthetic thứ hai chỉ dùng để kiểm tra chuyển bài.',origin:'synthetic_test_only'}]);
    await pool.query("UPDATE clab_recreated.exercises SET published=true WHERE id IN ('bt-0001','bt-0002') AND version='TEST-ONLY'");
    await pool.query("UPDATE clab_recreated.exercises SET public_view=public_view||$1::jsonb WHERE id='bt-0001' AND version='TEST-ONLY'",[JSON.stringify({tags:['loops','input-output','vòng-lặp'],difficulty:'beginner',examples:[{input:'1\\n',output:'1\\n'}]})]);
    const browserAssessment={version:'1.0.0',scoringMode:'weighted-testcases',totalPoints:100,passingPoints:100,checker:{id:'exact-output',version:'1.0.0',normalization:'c17-stdout-v1'},criteria:[{id:'correctness',label:'Correctness',points:100}]};await pool.query("UPDATE clab_recreated.exercises SET private_data=$1::jsonb WHERE id='bt-0001' AND version='TEST-ONLY'",[JSON.stringify({tests:[{id:'fixture-case-1',input:'1\n',output:'1\n',points:100,criterionId:'correctness',visibility:'hidden'}],assessment:browserAssessment,referenceSolution:'int main(void){return 0;}',hints:['Browser hint level 1: restate the goal.','Browser hint level 2: trace the input values.','Browser hint level 3: identify the invariant.','Browser hint level 4: write pseudocode.','Browser hint level 5: complete the partial structure.']})]);
    await importReviewedCatalog(pool,[{public:{id:'bt-0003',version:'TEST-ONLY',title:'DRAFT FIXTURE — publication readiness',statement:'Synthetic draft used only to verify the owner-admin publish checklist.',origin:'',input:'',output:''},private:{tests:[]},evidence:{source:{status:'passed',evidence:['synthetic fixture only']}}}]);
  }
  app=await createApp({pool,root,origin:`http://127.0.0.1:${port}`,adminBootstrap:{email:'owner@test.invalid',password:'temporary-browser-test-password',displayName:'Test Owner'}});
  await app.listen({host:'127.0.0.1',port});
  console.log(`BROWSER_URL http://127.0.0.1:${port}/`);
}catch(e){await stop();throw e;}