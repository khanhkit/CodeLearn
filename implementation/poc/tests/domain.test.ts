// Legacy pure-domain prototype tests; current Fastify/PostgreSQL behavior is covered by test-postgres.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import {recordHelp,helpClass,canPublish,transition,safeSource,learnerEvaluation,DisabledEngineAdapter,type Attempt} from '../packages/domain/src/index.js';
const a:Attempt={id:'a',ownerId:'u',exerciseId:'bt-0001',mode:'independent',maxHintLevel:0,diagramViewed:false};
test('help monotonic and original unchanged',()=>{const b=recordHelp(a,'u',2);assert.equal(recordHelp(b,'u',0).maxHintLevel,2);assert.equal(a.maxHintLevel,0);assert.equal(helpClass(b),'guided');});
test('ownership and hint validation',()=>{assert.throws(()=>recordHelp(a,'other',1));for(const x of [-1,4,NaN,1.5])assert.throws(()=>recordHelp(a,'u',x));});
test('diagram/guided mode classify guided',()=>{assert.equal(helpClass({...a,diagramViewed:true}),'guided');assert.equal(helpClass({...a,mode:'guided'}),'guided');assert.equal(helpClass(a),'independent');});
test('legacy domain publication helper requires configured evidence checks',()=>{assert.equal(canPublish({}),false);const c=Object.fromEntries(['content','reference','checker','tests','rights','owner_approval'].map(k=>[k,{status:'passed',evidence:['x']}]));assert(canPublish(c));assert(!canPublish(c,true));c.tests.evidence=[];assert(!canPublish(c));});
test('state machine no skip or reopening',()=>{assert.equal(transition('QUEUED','DISPATCHING'),'DISPATCHING');assert.throws(()=>transition('QUEUED','COMPLETED'));assert.throws(()=>transition('COMPLETED','RUNNING'));assert.equal(transition('RUNNING','SYSTEM_ERROR'),'SYSTEM_ERROR');});
test('source byte cap',()=>{assert(safeSource('int main(){}'));assert(!safeSource(' '));assert(!safeSource('界'.repeat(12000)));});
test('serializer excludes secrets and ownership',()=>{const e={id:'e',ownerId:'u',state:'QUEUED' as const,verdict:null,help:'independent' as const,engineToken:'SECRET',privateCases:['HIDDEN']};assert(!JSON.stringify(learnerEvaluation(e,'u')).includes('SECRET'));assert.throws(()=>learnerEvaluation(e,'other'));});
test('legacy disabled engine adapter refuses execution',async()=>{await assert.rejects(new DisabledEngineAdapter().submit(),/NOT_PROVISIONED/);});