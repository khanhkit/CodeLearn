import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeAssessment,validateAssessment} from '../apps/api/src/grading.js';

const assessment={version:'1.0.0',scoringMode:'weighted-testcases' as const,totalPoints:100,passingPoints:100,checker:{id:'exact-output' as const,version:'1.0.0',normalization:'c17-stdout-v1' as const},criteria:[{id:'correctness',label:'Correctness',points:100}]};
const cases=[{id:'case-one',input:'one\n',output:'one\n',points:70,criterionId:'correctness',visibility:'hidden' as const},{id:'case-two',input:'two\n',output:'two\n',points:30,criterionId:'correctness',visibility:'hidden' as const}];

test('weighted rubric validates when criterion and testcase points reconcile',()=>{
  assert.doesNotThrow(()=>validateAssessment(assessment,cases));
});

test('weighted rubric rejects a testcase suite whose points do not total the rubric',()=>{
  assert.throws(()=>validateAssessment(assessment,[cases[0],{...cases[1],points:29}]),/INVALID_ASSESSMENT/);
});

test('weighted rubric rejects duplicate testcase IDs and unknown criterion references',()=>{
  assert.throws(()=>validateAssessment(assessment,[cases[0],{...cases[1],id:'case-one'}]),/INVALID_ASSESSMENT/);
  assert.throws(()=>validateAssessment(assessment,[cases[0],{...cases[1],criterionId:'unknown'}]),/INVALID_ASSESSMENT/);
});

test('learner score summary reports partial criterion points without exposing testcase data',()=>{
  const result=summarizeAssessment(assessment,cases,[true,false]);
  assert.deepEqual(result,{score:70,scoreTotal:100,passingPoints:100,scorePercentage:70,rubricVersion:'1.0.0',criteria:[{id:'correctness',label:'Correctness',score:70,points:100}]});
  assert.equal(JSON.stringify(result).includes('one\n'),false);
});
