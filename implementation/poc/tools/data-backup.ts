import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import type {Pool,PoolClient} from 'pg';

const schema='clab_recreated';
const tables=['users','exercises','attempts','source_snapshots','drafts','help_events','execution_jobs','execution_outbox','exercise_completions','runner_submissions'] as const;
const magic=Buffer.from('CLABDB01');
const maxBytes=128*1024*1024;

function keyBytes(value:string):Buffer{
  if(!/^[a-f0-9]{64}$/i.test(value))throw Error('BACKUP_KEY_INVALID');
  return Buffer.from(value,'hex');
}
function seal(plain:Buffer,key:Buffer):Buffer{
  if(plain.length>maxBytes)throw Error('BACKUP_TOO_LARGE');
  const nonce=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,nonce);
  cipher.setAAD(magic);
  const ciphertext=Buffer.concat([cipher.update(plain),cipher.final()]);
  return Buffer.concat([magic,nonce,cipher.getAuthTag(),ciphertext]);
}
function open(envelope:Buffer,key:Buffer):Buffer{
  if(envelope.length<36||envelope.length>maxBytes+36||!envelope.subarray(0,8).equals(magic))throw Error('BACKUP_FORMAT_INVALID');
  const nonce=envelope.subarray(8,20),tag=envelope.subarray(20,36),decipher=createDecipheriv('aes-256-gcm',key,nonce);
  decipher.setAAD(magic);decipher.setAuthTag(tag);
  try{return Buffer.concat([decipher.update(envelope.subarray(36)),decipher.final()]);}
  catch{throw Error('BACKUP_AUTHENTICATION_FAILED');}
}
async function columns(client:Pool|PoolClient,table:string):Promise<string[]>{
  const result=await client.query('SELECT column_name FROM information_schema.columns WHERE table_schema=$1 AND table_name=$2 ORDER BY ordinal_position',[schema,table]);
  if(!result.rowCount)throw Error('BACKUP_SCHEMA_MISMATCH');
  return result.rows.map(row=>row.column_name as string);
}
function ident(value:string):string{
  if(!/^[a-z_][a-z0-9_]*$/.test(value))throw Error('BACKUP_IDENTIFIER_INVALID');
  return '"'+value+'"';
}

export async function createEncryptedDatabaseBackup(pool:Pool,key:string):Promise<Buffer>{
  const secret=keyBytes(key),client=await pool.connect();
  try{
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const migrationRows=(await client.query('SELECT id,sha256 FROM clab_recreated.migrations ORDER BY id')).rows;
    if(migrationRows.length!==11)throw Error('BACKUP_MIGRATIONS_INCOMPLETE');
    const data:Record<string,{columns:string[];rows:unknown[]}>= {};
    let estimatedRowBytes=0n;
    for(const table of tables){
      const names=await columns(client,table),size=await client.query('SELECT COALESCE(sum(octet_length(row_to_json(t)::text)),0)::bigint AS bytes FROM clab_recreated.'+ident(table)+' t');
      const rowBytes=BigInt(size.rows[0].bytes);
      // PostgreSQL row-size estimates reject obviously oversized snapshots without allocating extra JSON strings; seal enforces the exact serialized payload cap.
      if(rowBytes>BigInt(maxBytes)-estimatedRowBytes)throw Error('BACKUP_TOO_LARGE');
      const rows=(await client.query('SELECT * FROM clab_recreated.'+ident(table))).rows;
      data[table]={columns:names,rows};estimatedRowBytes+=rowBytes;
    }
    const payload=Buffer.from(JSON.stringify({format:1,schema,migrations:migrationRows,tables:data}));
    await client.query('COMMIT');
    return seal(payload,secret);
  }catch(error){await client.query('ROLLBACK');throw error;}
  finally{client.release();}
}

export async function restoreEncryptedDatabaseBackup(pool:Pool,key:string,envelope:Buffer):Promise<{rows:number}>{
  const secret=keyBytes(key),payload=JSON.parse(open(envelope,secret).toString('utf8')) as Record<string,unknown>;
  if(payload.format!==1||payload.schema!==schema||!Array.isArray(payload.migrations)||!payload.tables||typeof payload.tables!=='object')throw Error('BACKUP_PAYLOAD_INVALID');
  const targetMigrations=(await pool.query('SELECT id,sha256 FROM clab_recreated.migrations ORDER BY id')).rows;
  if(JSON.stringify(payload.migrations)!==JSON.stringify(targetMigrations))throw Error('BACKUP_MIGRATION_MISMATCH');
  if((await pool.query('SELECT count(*)::int AS count FROM clab_recreated.sessions')).rows[0].count!==0)throw Error('RESTORE_TARGET_NOT_EMPTY');
  const source=payload.tables as Record<string,{columns?:unknown;rows?:unknown}>;
  if(Object.keys(source).length!==tables.length||tables.some(table=>!Object.hasOwn(source,table)))throw Error('BACKUP_TABLE_SET_INVALID');
  const client=await pool.connect();let count=0;
  try{
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(112608)');
    for(const table of tables){
      await client.query('LOCK TABLE clab_recreated.'+ident(table)+' IN ACCESS EXCLUSIVE MODE');
      const current=await client.query('SELECT count(*)::int AS count FROM clab_recreated.'+ident(table));
      if(current.rows[0].count!==0)throw Error('RESTORE_TARGET_NOT_EMPTY');
      const expected=await columns(client,table),record=source[table];
      if(!record||!Array.isArray(record.columns)||!Array.isArray(record.rows)||JSON.stringify(record.columns)!==JSON.stringify(expected))throw Error('BACKUP_SCHEMA_MISMATCH');
      const types=(await client.query('SELECT column_name,data_type FROM information_schema.columns WHERE table_schema=$1 AND table_name=$2',[schema,table])).rows;
      const jsonb=new Set(types.filter(row=>row.data_type==='jsonb').map(row=>row.column_name as string));
      const names=expected.map(ident).join(',');
      for(const raw of record.rows){
        if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('BACKUP_ROW_INVALID');
        const row=raw as Record<string,unknown>;
        if(Object.keys(row).length!==expected.length||expected.some(name=>!Object.hasOwn(row,name)))throw Error('BACKUP_ROW_INVALID');
        const values=expected.map(name=>jsonb.has(name)?JSON.stringify(row[name]):row[name]);
        const placeholders=values.map((_,i)=>'$'+(i+1)).join(',');
        await client.query('INSERT INTO clab_recreated.'+ident(table)+' ('+names+') VALUES ('+placeholders+')',values);
        count++;
      }
    }
    await client.query('COMMIT');
    return {rows:count};
  }catch(error){await client.query('ROLLBACK');throw error;}
  finally{client.release();}
}