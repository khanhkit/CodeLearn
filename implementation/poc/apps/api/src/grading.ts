export type RubricCriterion = {id:string;label:string;description?:string;points:number};
export type Assessment = {
  version:string;
  scoringMode:'weighted-testcases';
  totalPoints:number;
  passingPoints:number;
  checker:{id:'exact-output';version:string;normalization:'c17-stdout-v1'};
  criteria:RubricCriterion[];
};

type TestCase = {id:string;input:string;output:string;points:number;criterionId:string;visibility?:'public'|'hidden'};
const isRecord=(value:unknown):value is Record<string,unknown>=>Boolean(value)&&typeof value==='object'&&!Array.isArray(value);
const rubricId=(value:unknown)=>typeof value==='string'&&/^[a-z][a-z0-9-]{1,39}$/.test(value);

/** Validate the versioned, repository-authored scoring contract before storing a draft. */
export function validateAssessment(value:unknown,tests:unknown):asserts value is Assessment {
  const invalid=():never=>{throw Error('INVALID_ASSESSMENT');};
  if(!isRecord(value))invalid();
  const assessment=value as Record<string,unknown>;
  if(Object.keys(assessment).some(k=>!['version','scoringMode','totalPoints','passingPoints','checker','criteria'].includes(k)))invalid();
  if(typeof assessment.version!=='string'||!/^\d+\.\d+\.\d+$/.test(assessment.version)||assessment.scoringMode!=='weighted-testcases')invalid();
  if(!Number.isSafeInteger(assessment.totalPoints)||Number(assessment.totalPoints)<1||Number(assessment.totalPoints)>10000)invalid();
  if(!Number.isSafeInteger(assessment.passingPoints)||Number(assessment.passingPoints)!==Number(assessment.totalPoints))invalid();
  if(!isRecord(assessment.checker)||Object.keys(assessment.checker).some(k=>!['id','version','normalization'].includes(k))||assessment.checker.id!=='exact-output'||typeof assessment.checker.version!=='string'||!/^\d+\.\d+\.\d+$/.test(assessment.checker.version)||assessment.checker.normalization!=='c17-stdout-v1')invalid();
  if(!Array.isArray(assessment.criteria)||assessment.criteria.length<1||assessment.criteria.length>20)invalid();
  const criteria=assessment.criteria as unknown[];
  const criterionPoints=new Map<string,number>();
  let criterionTotal=0;
  for(const candidate of criteria){
    if(!isRecord(candidate))invalid();
    const raw=candidate as Record<string,unknown>;
    if(Object.keys(raw).some(k=>!['id','label','description','points'].includes(k)))invalid();
    if(!rubricId(raw.id)||typeof raw.label!=='string'||!raw.label.trim()||Buffer.byteLength(raw.label)>120||raw.description!==undefined&&(typeof raw.description!=='string'||Buffer.byteLength(raw.description)>1000)||!Number.isSafeInteger(raw.points)||Number(raw.points)<1||Number(raw.points)>10000||criterionPoints.has(String(raw.id)))invalid();
    criterionPoints.set(raw.id as string,Number(raw.points));criterionTotal+=Number(raw.points);
  }
  if(criterionTotal!==assessment.totalPoints||!Array.isArray(tests)||tests.length<1||tests.length>20)invalid();
  const testCases=tests as unknown[];
  const testIds=new Set<string>(),casePoints=new Map<string,number>();let total=0;
  for(const candidate of testCases){
    if(!isRecord(candidate))invalid();
    const raw=candidate as Record<string,unknown>;
    if(Object.keys(raw).some(k=>!['id','input','output','points','criterionId','visibility'].includes(k)))invalid();
    if(typeof raw.id!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(raw.id)||testIds.has(raw.id)||typeof raw.input!=='string'||typeof raw.output!=='string'||!Number.isSafeInteger(raw.points)||Number(raw.points)<1||Number(raw.points)>10000||!rubricId(raw.criterionId)||!criterionPoints.has(raw.criterionId as string)||raw.visibility!==undefined&&!['public','hidden'].includes(String(raw.visibility)))invalid();
    testIds.add(raw.id as string);total+=Number(raw.points);casePoints.set(raw.criterionId as string,(casePoints.get(raw.criterionId as string)||0)+Number(raw.points));
  }
  if(total!==assessment.totalPoints||criterionPoints.size!==casePoints.size)invalid();
  for(const [id,points] of criterionPoints)if(casePoints.get(id)!==points)invalid();
}

/** Return a learner-safe score summary; never includes testcase inputs or expected outputs. */
export function summarizeAssessment(assessment:Assessment,tests:TestCase[],passedCases:boolean[]){
  if(tests.length!==passedCases.length)throw Error('ASSESSMENT_RESULT_MISMATCH');
  const criteria=assessment.criteria.map(criterion=>{
    const cases=tests.filter(test=>test.criterionId===criterion.id);
    const earned=tests.reduce((sum,test,index)=>sum+(test.criterionId===criterion.id&&passedCases[index]?test.points:0),0);
    return {id:criterion.id,label:criterion.label,score:earned,points:criterion.points};
  });
  const score=criteria.reduce((sum,criterion)=>sum+criterion.score,0);
  return {score,scoreTotal:assessment.totalPoints,passingPoints:assessment.passingPoints,scorePercentage:Math.round(score/assessment.totalPoints*10000)/100,rubricVersion:assessment.version,criteria};
}
