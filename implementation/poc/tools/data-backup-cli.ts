import {createEncryptedDatabaseBackup,restoreEncryptedDatabaseBackup} from './data-backup.js';
import {migrate} from '../apps/api/src/store.js';
import {Pool} from 'pg';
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
const dataDir=resolve(process.env.CLAB_DATA_DIR||'/data');
if(keyFile===dataDir||keyFile.startsWith(dataDir+'/'))throw Error('BACKUP_KEY_MUST_BE_EXTERNAL');
const dataDirFd=openDirectory(dataDir);
try{
  const dataStat=fstatSync(dataDirFd);
  if(!dataStat.isDirectory()||dataStat.uid!==process.getuid?.()||(dataStat.mode&0o077)!==0||(dataStat.mode&0o700)!==0o700)throw Error('BACKUP_DATA_DIRECTORY_PERMISSIONS');
  const password=readRegularFileAt(dataDirFd,'pg-password',128,true).toString('utf8');
  if(!/^[a-f0-9]{64}$/.test(password))throw Error('BACKUP_PASSWORD_FILE_INVALID');
  const pgPort=Number(process.env.CLAB_PG_PORT||55439);
  const currentDb=process.env.CLAB_PG_DATABASE||'postgres';
  if(!Number.isInteger(pgPort)||pgPort<1||pgPort>65535||!/^[a-z][a-z0-9_]{0,62}$/.test(currentDb))throw Error('BACKUP_DATABASE_CONFIG_INVALID');
  const common={host:'127.0.0.1',port:pgPort,user:'clab',password,max:2};
  const admin=new Pool({...common,database:'postgres'});
  try{
    if(process.argv.includes('--output')){
      const output=resolve(argument('--output'));
      if(output===keyFile||output===dataDir||output.startsWith(dataDir+'/'))throw Error('BACKUP_OUTPUT_MUST_BE_EXTERNAL');
      const outputDirFd=openDirectory(dirname(output));
      try{
        const pool=new Pool({...common,database:currentDb});
        try{
          const envelope=await createEncryptedDatabaseBackup(pool,key);
          atomicNoReplaceAt(outputDirFd,basename(output),envelope);
          console.log('Encrypted PostgreSQL logical backup created and authenticated:',output,envelope.length,'bytes. Login sessions are intentionally excluded.');
        }finally{await pool.end();}
      }finally{closeSync(outputDirFd);}
    }else if(process.argv.includes('--input')){
      const input=resolve(argument('--input')),database=argument('--database');
      if(input===keyFile)throw Error('BACKUP_KEY_AND_INPUT_MUST_DIFFER');
      if(!/^[a-z][a-z0-9_]{0,62}$/.test(database)||database==='postgres'||database===currentDb)throw Error('RESTORE_DATABASE_NAME_INVALID');
      const inputDirFd=openDirectory(dirname(input));let envelope:Buffer;
      try{envelope=readRegularFileAt(inputDirFd,basename(input),128*1024*1024+36,true);}
      finally{closeSync(inputDirFd);}
      if(envelope.length<36)throw Error('RESTORE_INPUT_INVALID');
      const exists=await admin.query('SELECT 1 FROM pg_database WHERE datname=$1',[database]);
      if(exists.rowCount)throw Error('RESTORE_DATABASE_ALREADY_EXISTS');
      await admin.query('CREATE DATABASE "'+database+'"');
      const target=new Pool({...common,database});
      try{
        const root=resolve('.');
        await migrate(target,root);
        const result=await restoreEncryptedDatabaseBackup(target,key,envelope);
        console.log('Encrypted PostgreSQL backup restored into new isolated database:',database,result.rows,'rows. No active database was overwritten; review the restored app before switching CLAB_PG_DATABASE.');
      }catch(error){try{await target.end();}finally{await admin.query('DROP DATABASE "'+database+'"');}throw error;}
      await target.end();
    }else throw Error('USAGE: --key-file PATH and either --output PATH or --input PATH --database NAME');
  }finally{await admin.end();}
}finally{closeSync(dataDirFd);}