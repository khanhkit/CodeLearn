from pathlib import Path
import json,copy,hashlib
from jsonschema import Draft202012Validator,FormatChecker
ROOT=Path(__file__).resolve().parents[1]
D=json.loads((ROOT/'research_info.json').read_text());S=json.loads((ROOT/'exercise_catalog.schema.json').read_text());R=D['exercise_catalog']['exercises'];rows=[]
def ok(id,detail):rows.append({'id':id,'status':'passed','detail':detail})
def sha(b):return hashlib.sha256(b).hexdigest()
def canon(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False).encode()
Draft202012Validator.check_schema(S);Draft202012Validator(S,format_checker=FormatChecker()).validate(D);ok('V01','Full v3 schema validates all 1000 real records.')
assert len(R)==1000 and [x['id'] for x in R]==[f'bt-{i:04d}' for i in range(1,1001)];ok('V02','1000 contiguous unique catalog IDs, no placeholders.')
source=[x for x in R if x['provenance']['origin_kind']=='source_pdf'];authored=[x for x in R if x['provenance']['origin_kind']=='original_authored'];verified=[x for x in R if x['readiness_profile']['level']=='local_functional_verified']
assert len(source)==929 and len(authored)==71 and len(verified)==101
assert all(not x['provenance']['pages'] and not x['provenance']['original_exercise_labels'] and x['provenance']['source_id']=='S35' for x in authored);ok('V03','929 source + 71 authored; no invented PDF provenance.')
text=(ROOT/'source_evidence/source_text.txt').read_text()
for x in source:
 a=x['extraction_audit'];raw=x['provenance']['source_text_private'];assert raw==text[a['global_start']:a['global_end']] and sha(raw.encode())==a['raw_text_sha256']
ok('V04','All 929 original raw texts still match extraction offsets/hashes.')
reports={m:json.loads((ROOT/f'evidence/verification-{m}.json').read_text()) for m in ['normal','ubsan','asan']}
verifier_hash=sha((ROOT/'tools/verify_references.py').read_bytes())
for mode,report in reports.items():
 assert report['status']=='passed' and report['verifier_sha256']==verifier_hash
 byid={r['id']:r for r in report['tasks']}
 for x in verified:
  folder=ROOT/'private'/x['id'];spec=json.loads((folder/'spec.json').read_text());r=byid[x['id']]
  assert r['source_sha256']==sha((folder/'reference.c').read_bytes()) and r['spec_sha256']==sha((folder/'spec.json').read_bytes())
  suite=[{'id':t['id'],'input_sha256':sha((folder/t['input']).read_bytes()),'expected_sha256':sha((folder/t['expected']).read_bytes())} for t in spec['tests']]
  assert r['suite_sha256']==sha(json.dumps(suite,sort_keys=True,separators=(',',':')).encode())
  assert r['compile']=='passed' and r['cases_passed']==r['cases_total']==len(spec['tests'])
ok('V05','Normal/UBSan/ASan evidence bound to current verifier, C, spec and all test assets for 101 tasks.')
assets=0
for x in verified:
 bundle=x['private_test_bundle'];b=copy.deepcopy(bundle);h=b.pop('manifest_sha256');assert sha(canon(b))==h
 for a in [x['reference_solution']['source']]+[a for c in bundle['cases'] for a in [c['input'],c['expected_output']]]:
  p=(ROOT/a['storage_key']).resolve();assert p.is_relative_to(ROOT.resolve());data=p.read_bytes();assert len(data)==a['bytes'] and sha(data)==a['sha256'];assets+=1
 y=copy.deepcopy(x);h=y['revision'].pop('content_sha256');assert sha(canon(y))==h
ok('V06',f'{assets} private assets, 101 bundle manifests and 101 content hashes verified.')
byid={x['id']:x for x in R};active=set();seen=set()
def visit(id):
 assert id not in active
 if id in seen:return
 active.add(id)
 for p in byid[id]['learning']['prerequisite_exercise_ids']:assert p in byid;visit(p)
 active.remove(id);seen.add(id)
for id in byid:visit(id)
ok('V07','Prerequisite graph has no missing references or cycles.')
for x in verified:
 hints={h['id'] for h in x['learning']['hints']};flows={f['id'] for f in x['learning']['flowcharts']}
 for h in x['learning']['hints']:
  if h['flowchart_id']:assert h['flowchart_id'] in flows
 for f in x['learning']['flowcharts']:
  assert all(n['hint_id'] is None or n['hint_id'] in hints for n in f['node_mapping'])
  graph=json.loads((ROOT/'private'/x['id']/'flowchart_nodes.json').read_text());assert graph['reference_sha256']==x['reference_solution']['source']['sha256']
ok('V08','Hint/flowchart/node links and reference-graph hashes checked for 101 tasks; no render claim.')
ev=Draft202012Validator({'$ref':'#/$defs/exercise','$defs':S['$defs']},format_checker=FormatChecker())
for x in R:
 y=copy.deepcopy(x);y['status']='published';assert not ev.is_valid(y)
ok('V09','All 1000 records rejected if status alone is changed to published.')
# Positive shape fixture for original-authored provenance, never persisted as actual content.
y=copy.deepcopy(authored[0]);y['status']='published';y['readiness_profile']['level']='fully_verified'
passed={'status':'passed','evidence_refs':['shape-fixture-only-not-real-approval'],'reason':''}
for k in y['validation']:y['validation'][k]=copy.deepcopy(passed)
for k in ['local_reference','local_ubsan','local_asan','guided_render','online_sandbox']:y['readiness_profile'][k]=copy.deepcopy(passed)
for f in y['learning']['flowcharts']:f['render_check']=copy.deepcopy(passed);f['algorithm_review']=copy.deepcopy(passed)
assert ev.is_valid(y)
y['provenance']['pages']=[1];assert not ev.is_valid(y)
ok('V10','Authored publication shape can omit PDF pages; fabricated PDF pages rejected. Fixture is not approval evidence.')
preview=json.loads((ROOT/'public_preview.json').read_text());assert preview['preview_only'] and len(preview['exercises'])==101
allowed={'id','version','status','readiness','public','skills'}
for x in preview['exercises']:assert set(x)==allowed and x['public']==byid[x['id']]['public']
ok('V11','101 preview DTOs use explicit allowlist, no private bundle/reference/token fields; not live publication.')
m=D['exercise_catalog']['manifest'];assert m['catalog_record_count']==1000 and m['source_record_count']==929 and m['authored_record_count']==71 and m['local_verified_count']==101 and m['remaining_semantic_normalization_count']==899 and m['published_count']==0
assert not m['semantic_normalization_complete'] and D['verification']['all_1000_green']['status']=='failed';ok('V12','Manifest and full-goal status honestly distinguish inventory completion from 899 pending normalizations.')
for fn in ['checker-unit-tests.json','mutation-tests.json','small-domain-tests.json']:
 q=json.loads((ROOT/'evidence'/fn).read_text());assert q['status']=='passed' and q['verifier_sha256']==verifier_hash
ok('V13','Checker, mutation and small-domain evidence bound to current verifier.')
source_ids={s['id'] for s in D['sources']};assert len(source_ids)==len(D['sources']) and all(x['provenance']['source_id'] in source_ids for x in R);ok('V14','All source IDs resolve; authored source is distinct from PDF.')
report={'artifact_version':'3.0.0','status':'passed','scope':'Schema/integrity/provenance/evidence binding; not full 1000-task readiness','checks':rows,'full_goal':'not_green','same_agent':True}
(ROOT/'evidence/catalog-validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print('Catalog validation passed:',len(rows),'checks on 1000 records; full-goal remains not_green.')
