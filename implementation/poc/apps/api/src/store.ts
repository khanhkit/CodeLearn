import {Pool} from 'pg';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {validateAssessment} from './grading.js';

export const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const stable=(value:unknown):string=>{
  if(Array.isArray(value))return '['+value.map(stable).join(',')+']';
  if(value&&typeof value==='object')return '{'+Object.keys(value as object).sort().map(k=>JSON.stringify(k)+':'+stable((value as Record<string,unknown>)[k])).join(',')+'}';
  return JSON.stringify(value)??'null';
};

export async function migrate(pool:Pool,root:string){
  const c=await pool.connect();
  try{
    await c.query('BEGIN');
    await c.query('SELECT pg_advisory_xact_lock(112604)');
    const schema=await c.query("SELECT to_regnamespace('clab_recreated') AS schema");
    const schemaAlreadyExists=Boolean(schema.rows[0].schema);
    if(!schemaAlreadyExists)await c.query('CREATE SCHEMA clab_recreated');
    await c.query('CREATE TABLE IF NOT EXISTS clab_recreated.migrations(id text PRIMARY KEY,sha256 text NOT NULL)');
    for(const id of ['001','002','003','004','005','006','007','008','009','010','011']){
      const sql=readFileSync(join(root,`db/${id}.sql`),'utf8');
      const r=await c.query('SELECT sha256 FROM clab_recreated.migrations WHERE id=$1',[id]);
      if(r.rowCount){
        if(r.rows[0].sha256!==hash(sql))throw Error('MIGRATION_HASH_CONFLICT');
      }else{
        // Migration 001's immutable SQL creates the schema. Compose bootstraps it
        // under clab_app so the app does not need database-level CREATE privilege.
        // Skip only that clause when the schema already exists; hash the original file.
        const executableSql=id==='001'&&schemaAlreadyExists
          ?sql.replace(/^CREATE SCHEMA IF NOT EXISTS clab_recreated;\s*/m,'')
          :sql;
        if(id==='001'&&schemaAlreadyExists&&executableSql===sql)throw Error('MIGRATION_001_SCHEMA_BOOTSTRAP_CLAUSE_MISSING');
        await c.query(executableSql);
        await c.query('INSERT INTO clab_recreated.migrations VALUES($1,$2)',[id,hash(sql)]);
      }
    }
    await c.query('COMMIT');
  }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
}

/** Synthetic-fixture-only legacy importer. Admin/CLI content must use importReviewedCatalog. */
export async function importCatalog(pool:Pool,records:unknown[]){
  const c=await pool.connect();
  try{
    await c.query('BEGIN');
    for(const raw of records){
      const x=raw as Record<string,unknown>;
      if(!x||typeof x.id!=='string'||!/^bt-\d{4}$/.test(x.id)||typeof x.version!=='string'||typeof x.title!=='string'||typeof x.statement!=='string')throw Error('INVALID_REVIEW_RECORD');
      const allowed=['id','version','title','statement','input','output','constraints','origin'];
      if(Object.keys(x).some(k=>!allowed.includes(k)))throw Error('PRIVATE_OR_UNKNOWN_FIELD');
      const text=stable(x),old=await c.query('SELECT record_hash FROM clab_recreated.exercises WHERE id=$1 AND version=$2',[x.id,x.version]);
      if(old.rowCount&&old.rows[0].record_hash!==hash(text))throw Error('IMMUTABLE_VERSION_CONFLICT');
      await c.query('INSERT INTO clab_recreated.exercises(id,version,record_hash,public_view,published) VALUES($1,$2,$3,$4,false) ON CONFLICT DO NOTHING',[x.id,x.version,hash(text),x]);
    }
    await c.query('COMMIT');
  }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
}

export async function importReviewedCatalog(pool:Pool,records:unknown[]){
  if(!Array.isArray(records)||records.length<1||records.length>100)throw Error('INVALID_REVIEW_RECORD');
  const c=await pool.connect();
  try{
    await c.query('BEGIN');
    await c.query('SELECT pg_advisory_xact_lock(112606)');
    for(const raw of records){
      if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('INVALID_REVIEW_RECORD');
      const item=raw as {public?:Record<string,unknown>;private?:Record<string,unknown>;evidence?:Record<string,unknown>};
      if(Object.keys(item).some(k=>!['public','private','evidence'].includes(k)))throw Error('INVALID_REVIEW_RECORD');
      const x=item.public,p=item.private??{},e=item.evidence??{};
      if(!x||typeof x!=='object'||Array.isArray(x)||typeof x.id!=='string'||!/^bt-\d{4}$/.test(x.id)||typeof x.version!=='string'||!x.version.trim()||Buffer.byteLength(x.version)>100||typeof x.title!=='string'||!x.title.trim()||Buffer.byteLength(x.title)>160||typeof x.statement!=='string'||!x.statement.trim()||Buffer.byteLength(x.statement)>16000)throw Error('INVALID_REVIEW_RECORD');
      const allowed=['id','version','title','statement','input','output','constraints','origin','tags','difficulty','examples'];
      if(Object.keys(x).some(k=>!allowed.includes(k)))throw Error('PRIVATE_OR_UNKNOWN_FIELD');
      for(const field of ['input','output'] as const)if(x[field]!==undefined&&(typeof x[field]!=='string'||Buffer.byteLength(x[field] as string)>8192))throw Error('INVALID_REVIEW_RECORD');
      for(const field of ['constraints','origin'] as const)if(x[field]!==undefined&&(typeof x[field]!=='string'||Buffer.byteLength(x[field] as string)>4000))throw Error('INVALID_REVIEW_RECORD');
      if(x.tags!==undefined&&(!Array.isArray(x.tags)||x.tags.length>20||x.tags.some(v=>typeof v!=='string'||!v.trim()||Buffer.byteLength(v)>64)))throw Error('INVALID_REVIEW_RECORD');
      if(x.difficulty!==undefined&&(typeof x.difficulty!=='string'||!x.difficulty.trim()||Buffer.byteLength(x.difficulty)>40))throw Error('INVALID_REVIEW_RECORD');
      if(x.examples!==undefined){if(!Array.isArray(x.examples)||x.examples.length>5)throw Error('INVALID_REVIEW_RECORD');for(const example of x.examples){if(!example||typeof example!=='object'||Array.isArray(example))throw Error('INVALID_REVIEW_RECORD');const item=example as Record<string,unknown>;if(Object.keys(item).some(k=>!['input','output'].includes(k))||typeof item.input!=='string'||typeof item.output!=='string'||Buffer.byteLength(item.input)>8192||Buffer.byteLength(item.output)>8192)throw Error('INVALID_REVIEW_RECORD');}}
      if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).some(k=>!['tests','referenceSolution','reviewNotes','hints','assessment'].includes(k)))throw Error('INVALID_PRIVATE_FIELDS');
      if(p.referenceSolution!==undefined&&(typeof p.referenceSolution!=='string'||Buffer.byteLength(p.referenceSolution)>32768)||p.reviewNotes!==undefined&&(typeof p.reviewNotes!=='string'||Buffer.byteLength(p.reviewNotes)>4000))throw Error('INVALID_PRIVATE_FIELDS');
      if(p.hints!==undefined&&(!Array.isArray(p.hints)||p.hints.length>5||p.hints.some(v=>typeof v!=='string'||!v.trim()||Buffer.byteLength(v)>4000)))throw Error('INVALID_PRIVATE_FIELDS');
      if(!e||typeof e!=='object'||Array.isArray(e)||Object.keys(e).some(k=>!['source','rights','statement','reference','tests','reviewer'].includes(k)))throw Error('INVALID_EVIDENCE');
      for(const group of Object.values(e))if(!group||typeof group!=='object'||Array.isArray(group)||Object.keys(group as object).some(k=>!['status','evidence'].includes(k))||((group as Record<string,unknown>).status!==undefined&&typeof (group as Record<string,unknown>).status!=='string')||((group as Record<string,unknown>).evidence!==undefined&&(!Array.isArray((group as Record<string,unknown>).evidence)||(group as {evidence:unknown[]}).evidence.some(v=>typeof v!=='string'||!v.trim()||Buffer.byteLength(v)>2000))))throw Error('INVALID_EVIDENCE');
      if(p.tests!==undefined&&(!Array.isArray(p.tests)||p.tests.length>20))throw Error('INVALID_TEST_SUITE');
      if(Array.isArray(p.tests))for(const t of p.tests){
        if(!t||typeof t!=='object'||Array.isArray(t)||Object.keys(t).some(k=>!['id','input','output','points','criterionId','visibility'].includes(k))||typeof t.input!=='string'||typeof t.output!=='string'||Buffer.byteLength(t.input)>8192||Buffer.byteLength(t.output)>8192)throw Error('INVALID_TEST_CASE');
      }
      if(p.assessment!==undefined)validateAssessment(p.assessment,p.tests);
      const text=stable(x),privateText=stable(p),evidenceText=stable(e),old=await c.query('SELECT record_hash,private_data,publication_evidence FROM clab_recreated.exercises WHERE id=$1 AND version=$2',[x.id,x.version]);
      if(old.rowCount&&(old.rows[0].record_hash!==hash(text)||stable(old.rows[0].private_data)!==privateText||stable(old.rows[0].publication_evidence)!==evidenceText))throw Error('IMMUTABLE_VERSION_CONFLICT');
      await c.query('INSERT INTO clab_recreated.exercises(id,version,record_hash,public_view,private_data,publication_evidence,published) VALUES($1,$2,$3,$4,$5,$6,false) ON CONFLICT DO NOTHING',[x.id,x.version,hash(text),x,p,e]);
    }
    await c.query('COMMIT');
  }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
}