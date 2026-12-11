import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {validateAssessment} from '../apps/api/src/grading.js';

const root=process.cwd();
const manifest=JSON.parse(readFileSync(join(root,'content/manifest.json'),'utf8')) as {schemaVersion:string;contentVersion:string;recordFile:string;recordCount:number;records:Array<{id:string;version:string;status:string}>;sourceCorpus?:{path:string;sha256:string;pages:number;numberedItems:number};archive?:{path:string;safePreviewRecords:number;privateReferenceAndHiddenTestAssetsPresent:boolean;status:string}};
const records=JSON.parse(readFileSync(join(root,'content',manifest.recordFile),'utf8')) as Array<{public:any;private:any;evidence:any}>;
assert.equal(manifest.schemaVersion,'1.0.0','unsupported content schema version');
assert.equal(records.length,manifest.recordCount,'manifest record count mismatch');
assert.deepEqual(records.map(record=>({id:record.public.id,version:record.public.version,status:'CANDIDATE_ONLY'})),manifest.records,'manifest does not describe the content records');
for(const record of records){
  assert.ok(record.public.origin?.trim(),`${record.public.id}: missing source provenance`);
  assert.ok(record.public.input?.trim()&&record.public.output?.trim(),`${record.public.id}: missing I/O contract`);
  assert.ok(record.private.referenceSolution?.trim(),`${record.public.id}: missing reference solution`);
  assert.ok(Array.isArray(record.private.hints)&&record.private.hints.length>0,`${record.public.id}: missing progressive hints`);
  assert.equal(record.private.tests.every((test:any)=>test.visibility==='hidden'),true,`${record.public.id}: current release candidate suite must remain admin-only`);
  for(const example of record.public.examples||[])assert.ok(record.private.tests.some((test:any)=>test.input===example.input&&test.output===example.output),`${record.public.id}: each public example must be an exact case in the testcase suite`);
  validateAssessment(record.private.assessment,record.private.tests);
  for(const group of ['source','rights','statement','reference','tests','reviewer']){
    assert.equal(record.evidence[group]?.status,'pending',`${record.public.id}: this content batch must remain unpublished until reviewed`);
    assert.ok(record.evidence[group]?.evidence?.length,`${record.public.id}: missing explanation for ${group} review state`);
  }
  const serialized=JSON.stringify(record);
  assert.doesNotMatch(serialized,/-----BEGIN [A-Z ]*PRIVATE KEY-----|\bsk-[A-Za-z0-9]{20,}\b|\bgh[pousr]_[A-Za-z0-9]{30,}\b/,'content record appears to contain a credential');
}

if(manifest.sourceCorpus){
  const sourcePath=join(root,'content',manifest.sourceCorpus.path),sourceBytes=readFileSync(sourcePath);
  assert.equal(createHash('sha256').update(sourceBytes).digest('hex'),manifest.sourceCorpus.sha256,'source PDF SHA-256 mismatch');
  assert.equal(manifest.sourceCorpus.pages,70,'unexpected source PDF page count');
  const sourceIndex=readFileSync(join(root,'content/source/version-b-user-provided/extraction/exercise-number-index.csv'),'utf8').trim().split(/\r?\n/);
  assert.equal(sourceIndex.length-1,manifest.sourceCorpus.numberedItems,'source numbered-item index count mismatch');
  assert.equal(manifest.sourceCorpus.numberedItems,929,'source corpus count changed; update its reviewed manifest explicitly');
}
if(manifest.archive){
  const archiveRoot=join(root,'content',manifest.archive.path),checkpoint=JSON.parse(readFileSync(join(archiveRoot,'checkpoint.json'),'utf8'));
  const preview=JSON.parse(readFileSync(join(archiveRoot,'public_preview.json'),'utf8'));
  assert.equal(preview.exercises.length,manifest.archive.safePreviewRecords,'archived preview count mismatch');
  assert.equal(preview.exercises.length,101,'historical catalog preview count changed; update its reviewed manifest explicitly');
  assert.equal(manifest.archive.privateReferenceAndHiddenTestAssetsPresent,false,'archive private assets must not be inferred as present');
  assert.equal(manifest.archive.status,'RESEARCH_ARCHIVE_NOT_IMPORTABLE');
  let verified=0;
  for(const [name,expected] of Object.entries(checkpoint.artifact_sha256) as Array<[string,string]>){
    const path=join(archiveRoot,name);
    try{const bytes=readFileSync(path);assert.equal(createHash('sha256').update(bytes).digest('hex'),expected,`archive artifact hash mismatch: ${name}`);verified++;}
    catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
  }
  assert.ok(verified>=5,'too few archived checkpoint artifacts could be verified');
}
console.log(`CONTENT PASS ${records.length} importable draft records; ${records.reduce((sum,record)=>sum+record.private.tests.length,0)} testcases; source corpus and archive hashes validated; all weighted rubrics validate; all drafts remain unpublished.`);
