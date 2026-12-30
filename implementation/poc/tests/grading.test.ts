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


test('weighted rubric requires full suite completion as the passing threshold',()=>{
  assert.throws(()=>validateAssessment({...assessment,passingPoints:99},cases),/INVALID_ASSESSMENT/);
});

test('multi-criterion score aggregation keeps each criterion weight and earned points separate',()=>{
  const multi={...assessment,criteria:[{id:'basic-cases',label:'Basic cases',points:60},{id:'boundary-cases',label:'Boundary cases',points:40}]};
  const multiTests=[
    {id:'basic-one',input:'a',output:'a',points:20,criterionId:'basic-cases'},
    {id:'basic-two',input:'b',output:'b',points:40,criterionId:'basic-cases'},
    {id:'boundary-one',input:'c',output:'c',points:40,criterionId:'boundary-cases'}
  ];
  assert.doesNotThrow(()=>validateAssessment(multi,multiTests));
  assert.deepEqual(summarizeAssessment(multi,multiTests,[true,false,true]).criteria,[
    {id:'basic-cases',label:'Basic cases',score:20,points:60},
    {id:'boundary-cases',label:'Boundary cases',score:40,points:40}
  ]);
});
