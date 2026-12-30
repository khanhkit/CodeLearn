import {createEncryptedDatabaseBackup,restoreEncryptedDatabaseBackup} from './data-backup.js';
import {migrate} from '../apps/api/src/store.js';
import {Pool} from 'pg';
import {fileURLToPath} from 'node:url';
import {constants,closeSync,fstatSync,fsyncSync,linkSync,openSync,readSync,unlinkSync,writeSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {basename,dirname,resolve} from 'node:path';

function argument(name:string):string{
  const index=process.argv.indexOf(name);
  if(index<0||!process.argv[index+1])throw Error('USAGE: --key-file PATH and either --output PATH or --input PATH --database NAME');
  return process.argv[index+1];
}
function openDirectory(path:string):number{
  // Linux descriptor walk: each component is opened relative to the already-pinned parent.
  if(process.platform!=='linux'||typeof constants.O_DIRECTORY!=='number'||typeof constants.O_NOFOLLOW!=='number')throw Error('BACKUP_SECURE_OPEN_UNAVAILABLE');
  let current=openSync('/',constants.O_RDONLY|constants.O_DIRECTORY);
  try{
    for(const part of resolve(path).split('/').filter(Boolean)){
      const next=openSync('/proc/self/fd/'+current+'/'+part,constants.O_RDONLY|constants.O_DIRECTORY|constants.O_NOFOLLOW);
      if(!fstatSync(next).isDirectory()){closeSync(next);throw Error('BACKUP_DIRECTORY_INVALID');}
      closeSync(current);current=next;
    }
    return current;
  }catch(error){closeSync(current);throw error;}
}
function readRegularFileAt(directoryFd:number,name:string,maxBytes:number,privateOwner=false):Buffer{
  if(!name||name==='.'||name==='..'||name.includes('/'))throw Error('BACKUP_INPUT_INVALID');
  const fd=openSync('/proc/self/fd/'+directoryFd+'/'+name,constants.O_RDONLY|constants.O_NOFOLLOW);
  try{
    const file=fstatSync(fd);
    if(!file.isFile())throw Error('BACKUP_INPUT_INVALID');
    if(file.size>maxBytes)throw Error('BACKUP_INPUT_TOO_LARGE');
    if(privateOwner&&(file.uid!==process.getuid?.()||(file.mode&0o077)!==0||(file.mode&0o100)!==0||(file.mode&0o400)===0))throw Error('BACKUP_PRIVATE_FILE_PERMISSIONS');
    const chunks:Buffer[]=[];let total=0;const chunk=Buffer.alloc(64*1024);
    while(true){const length=Math.min(chunk.length,maxBytes-total+1),read=readSync(fd,chunk,0,length,null);if(read===0)break;total+=read;if(total>maxBytes)throw Error('BACKUP_INPUT_TOO_LARGE');chunks.push(Buffer.from(chunk.subarray(0,read)));}
    return Buffer.concat(chunks,total);
  }finally{closeSync(fd);}
}
function privateKey(path:string):string{
  const absolute=resolve(path),directoryFd=openDirectory(dirname(absolute));
  try{return readRegularFileAt(directoryFd,basename(absolute),4096,true).toString('utf8').trim();}
  finally{closeSync(directoryFd);}
}
function atomicNoReplaceAt(directoryFd:number,name:string,data:Buffer){
  if(!name||name==='.'||name==='..'||name.includes('/'))throw Error('BACKUP_OUTPUT_INVALID');
  const directory=fstatSync(directoryFd);
  if(!directory.isDirectory()||directory.uid!==process.getuid?.()||(directory.mode&0o022)!==0||(directory.mode&0o300)!==0o300)throw Error('BACKUP_OUTPUT_DIRECTORY_PERMISSIONS');
  const temporary='.'+name+'.'+randomBytes(8).toString('hex')+'.tmp';
  const tempPath='/proc/self/fd/'+directoryFd+'/'+temporary,outputPath='/proc/self/fd/'+directoryFd+'/'+name;
  let fd:number|undefined;
  try{fd=openSync(tempPath,'wx',0o600);let offset=0;while(offset<data.length)offset+=writeSync(fd,data,offset,data.length-offset);fsyncSync(fd);closeSync(fd);fd=undefined;linkSync(tempPath,outputPath);unlinkSync(tempPath);fsyncSync(directoryFd);}
  catch(error){if(fd!==undefined)closeSync(fd);try{unlinkSync(tempPath);}catch{}throw error;}
}

const keyFile=resolve(argument('--key-file')),key=privateKey(keyFile);
const appDatabaseUrl=process.env.DATABASE_URL||'';
if(!appDatabaseUrl.startsWith('postgres://')&&!appDatabaseUrl.startsWith('postgresql://'))throw Error('DATABASE_URL_MUST_BE_POSTGRESQL');
const appUrl=new URL(appDatabaseUrl);
const workspaceRoot=resolve(fileURLToPath(new URL('../../',import.meta.url)));
if(keyFile===workspaceRoot||keyFile.startsWith(workspaceRoot+'/'))throw Error('BACKUP_KEY_MUST_BE_EXTERNAL');
const appPool=new Pool({connectionString:appDatabaseUrl,max:2});
try{
  if(process.argv.includes('--output')){
    const output=resolve(argument('--output'));
    if(output===keyFile||output===workspaceRoot||output.startsWith(workspaceRoot+'/'))throw Error('BACKUP_OUTPUT_MUST_BE_EXTERNAL');
    const outputDirFd=openDirectory(dirname(output));
    try{
      const envelope=await createEncryptedDatabaseBackup(appPool,key);
      atomicNoReplaceAt(outputDirFd,basename(output),envelope);
      console.log('Encrypted PostgreSQL logical backup created and authenticated:',output,envelope.length,'bytes. Login sessions are intentionally excluded.');
    }finally{closeSync(outputDirFd);}
  }else if(process.argv.includes('--input')){
    const input=resolve(argument('--input')),database=argument('--database');
    if(input===keyFile||input===workspaceRoot||input.startsWith(workspaceRoot+'/'))throw Error('BACKUP_INPUT_MUST_BE_EXTERNAL');
    if(!/^[a-z][a-z0-9_]{0,62}$/.test(database)||database==='postgres'||database===appUrl.pathname.slice(1))throw Error('RESTORE_DATABASE_NAME_INVALID');
    const adminDatabaseUrl=process.env.DATABASE_ADMIN_URL||'';
    if(!adminDatabaseUrl.startsWith('postgres://')&&!adminDatabaseUrl.startsWith('postgresql://'))throw Error('DATABASE_ADMIN_URL_REQUIRED_FOR_RESTORE');
    const adminUrl=new URL(adminDatabaseUrl);
    if(adminUrl.hostname!==appUrl.hostname||adminUrl.port!==appUrl.port||adminUrl.protocol!==appUrl.protocol||adminUrl.username===appUrl.username)throw Error('DATABASE_ADMIN_URL_CLUSTER_OR_ROLE_INVALID');
    const inputDirFd=openDirectory(dirname(input));let envelope:Buffer;
    try{envelope=readRegularFileAt(inputDirFd,basename(input),128*1024*1024+36,true);}
    finally{closeSync(inputDirFd);}
    if(envelope.length<36)throw Error('RESTORE_INPUT_INVALID');
    const admin=new Pool({connectionString:adminDatabaseUrl,max:1});
    let created=false;
    try{
      const exists=await admin.query('SELECT 1 FROM pg_database WHERE datname=$1',[database]);
      if(exists.rowCount)throw Error('RESTORE_DATABASE_ALREADY_EXISTS');
      await admin.query('CREATE DATABASE "'+database+'" OWNER clab_app');created=true;
      await admin.query('GRANT CONNECT ON DATABASE "'+database+'" TO clab_app, codelearn_runner');
      const targetUrl=new URL(appDatabaseUrl);targetUrl.pathname='/'+database;
      const target=new Pool({connectionString:targetUrl.toString(),max:2});
      try{
        const root=workspaceRoot;
        await migrate(target,root);
        const result=await restoreEncryptedDatabaseBackup(target,key,envelope);
        console.log('Encrypted PostgreSQL backup restored into new isolated database:',database,result.rows,'rows. The active database was not overwritten; validate before switching the application DATABASE_URL.');
      }catch(error){
        await target.end();
        throw error;
      }
      await target.end();
    }catch(error){
      if(created)await admin.query('DROP DATABASE IF EXISTS "'+database+'"');
      throw error;
    }finally{await admin.end();}
  }else throw Error('USAGE: --key-file PATH and either --output PATH or --input PATH --database NAME');
}finally{await appPool.end();}
