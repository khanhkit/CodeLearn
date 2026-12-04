import {Pool} from 'pg';
import {fileURLToPath} from 'node:url';
import {createApp} from './app.js';

if(!['local-poc','docker-poc'].includes(process.env.CLAB_MODE||'')||!process.env.DATABASE_URL)throw Error('Set CLAB_MODE and DATABASE_URL. Run npm run migrate explicitly first.');
const adminEmail=process.env.CLAB_ADMIN_EMAIL||'';
const adminPassword=process.env.CLAB_ADMIN_PASSWORD||'';
if(!adminEmail||!adminPassword)throw Error('Set CLAB_ADMIN_EMAIL and CLAB_ADMIN_PASSWORD before starting the application.');
const root=fileURLToPath(new URL('../../../../',import.meta.url));
const port=Number(process.env.PORT||8788),host=process.env.HOST||'127.0.0.1',origin=process.env.APP_ORIGIN||`http://127.0.0.1:${port}`;
const pool=new Pool({connectionString:process.env.DATABASE_URL,max:5});
const judgeUrl=process.env.JUDGE0_URL?.trim();
const judge0=judgeUrl?{url:judgeUrl,token:process.env.JUDGE0_TOKEN,languageId:Number(process.env.JUDGE0_C_LANGUAGE_ID||50)}:undefined;
const app=await createApp({pool,root,origin,adminBootstrap:{email:adminEmail,password:adminPassword,displayName:process.env.CLAB_ADMIN_NAME||'Owner'},judge0});
await app.listen({host,port});
console.log(`CodeLearn POC listening at ${origin}; Judge0 ${judge0?'configured':'not configured'}.`);
let closing=false;
async function stop(){if(closing)return;closing=true;await app.close();await pool.end();}
process.once('SIGINT',()=>void stop());process.once('SIGTERM',()=>void stop());