import {Pool} from 'pg';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';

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
    await c.query('CREATE SCHEMA IF NOT EXISTS clab_recreated');
    await c.query('CREATE TABLE IF NOT EXISTS clab_recreated.migrations(id text PRIMARY KEY,sha256 text NOT NULL)');
    for(const id of ['001','002','003','004']){
      const sql=readFileSync(join(root,`db/${id}.sql`),'utf8');
      const r=await c.query('SELECT sha256 FROM clab_recreated.migrations WHERE id=$1',[id]);
      if(r.rowCount){
        if(r.rows[0].sha256!==hash(sql))throw Error('MIGRATION_HASH_CONFLICT');
      }else{
        await c.query(sql);
        await c.query('INSERT INTO clab_recreated.migrations VALUES($1,$2)',[id,hash(sql)]);
      }
    }
    await c.query('COMMIT');
  }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
}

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
  const c=await pool.connect();
  try{
    await c.query('BEGIN');
    for(const raw of records){
      const item=raw as {public?:Record<string,unknown>;private?:Record<string,unknown>;evidence?:Record<string,unknown>};
      const x=item?.public,p=item?.private??{},e=item?.evidence??{};
      if(!x||typeof x.id!=='string'||!/^bt-\d{4}$/.test(x.id)||typeof x.version!=='string'||typeof x.title!=='string'||typeof x.statement!=='string')throw Error('INVALID_REVIEW_RECORD');
      const allowed=['id','version','title','statement','input','output','constraints','origin','tags','difficulty'];
      if(Object.keys(x).some(k=>!allowed.includes(k)))throw Error('PRIVATE_OR_UNKNOWN_FIELD');
      if(Object.keys(p).some(k=>!['tests','referenceSolution','reviewNotes'].includes(k)))throw Error('INVALID_PRIVATE_FIELDS');
      if(p.tests!==undefined&&(!Array.isArray(p.tests)||p.tests.length>20))throw Error('INVALID_TEST_SUITE');
      if(Array.isArray(p.tests))for(const t of p.tests){
        if(!t||typeof t!=='object'||Array.isArray(t)||Object.keys(t).some(k=>!['input','output'].includes(k))||typeof t.input!=='string'||typeof t.output!=='string'||Buffer.byteLength(t.input)>8192||Buffer.byteLength(t.output)>8192)throw Error('INVALID_TEST_CASE');
      }
      const text=stable(x),privateText=stable(p),evidenceText=stable(e),old=await c.query('SELECT record_hash,private_data,publication_evidence FROM clab_recreated.exercises WHERE id=$1 AND version=$2',[x.id,x.version]);
      if(old.rowCount&&(old.rows[0].record_hash!==hash(text)||stable(old.rows[0].private_data)!==privateText||stable(old.rows[0].publication_evidence)!==evidenceText))throw Error('IMMUTABLE_VERSION_CONFLICT');
      await c.query('INSERT INTO clab_recreated.exercises(id,version,record_hash,public_view,private_data,publication_evidence,published) VALUES($1,$2,$3,$4,$5,$6,false) ON CONFLICT DO NOTHING',[x.id,x.version,hash(text),x,p,e]);
    }
    await c.query('COMMIT');
  }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
}
