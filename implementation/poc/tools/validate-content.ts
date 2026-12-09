import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {validateAssessment} from '../apps/api/src/grading.js';

const root=process.cwd();
const manifest=JSON.parse(readFileSync(join(root,'content/manifest.json'),'utf8')) as {schemaVersion:string;contentVersion:string;recordFile:string;recordCount:number;records:Array<{id:string;version:string;status:string}>};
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
console.log(`CONTENT PASS ${records.length} draft records; ${records.reduce((sum,record)=>sum+record.private.tests.length,0)} testcases; all weighted rubrics validate; all drafts remain unpublished.`);
