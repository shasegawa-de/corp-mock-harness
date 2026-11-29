import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {load,validate,sha256,fixtureText,measure,verdict,validateTrial,validateReview,reviewTemplate,feedback,calibration,benchmark,imageDimensions,regressionReport} from '../evals/core.mjs';
const root=resolve(import.meta.dirname,'..');
const db=load(root);
const base='2026-11-30T00:00:00.000Z',after='2026-11-30T00:01:00.000Z';
const dataset='corp-mock-core@1',rubric='corp-mock-quality@1';
const harness='79ace17f1a70bcc75305aee14249515a1b03b4c7';
function image(w=1536,h=864){
 // Synthetic PNG header fixture, NOT a real generated image.
 const bytes=Buffer.alloc(33);
 Buffer.from('89504e470d0a1a0a','hex').copy(bytes);
 bytes.writeUInt32BE(13,8);bytes.write('IHDR',12);bytes.writeUInt32BE(w,16);bytes.writeUInt32BE(h,20);return bytes;
}
function trial(case_id='iphone-front-reference',id='test-trial',bytes=image()){
 const text=fixtureText(db,{dataset,case_id,rubric});
 return {schema_version:1,id,dataset,case_id,rubric,created_at:base,generation:{provider:'synthetic-unit-test',model:'test-model',model_version:'test-version',route:'test',settings:{n:1,quality:'high'},harness_commit:harness,generation_id:null,cost_usd:null,latency_ms:null},input:{frozen_prompt:text,frozen_prompt_sha256:sha256(text),submitted_prompt_sha256:null,effective_prompt:null,fidelity:'PROMPT_UNVERIFIED'},outcome:{status:'generated',image:{sha256:sha256(bytes),...imageDimensions(bytes),asset_path:null,artifact_id:null},error:null},parent_trial_id:null,revision:null,comparison_reference_ids:[]};
}
function human(t,decision='APPROVE_QUALITY'){
 const r=reviewTemplate(db,t,'human','designer-test',null,'v1','human-review-'+t.id,after);
 r.checks=r.checks.map(c=>c.status==='NA'?c:{...c,status:'PASS',score:c.criterion_id==='craft'?4:null,evidence:'Synthetic test assertion only'});
 r.decision=decision;r.decision_reason='Synthetic test only';return r;
}
function ai(t){const r=human(t,'PENDING');r.id='ai-review-'+t.id;r.evaluator={type:'ai',id:'judge-test',model:'test-vlm',version:'test-v1'};return r;}
const withRecords=(trials,reviews)=>({...db,trials,reviews});
test('frozen source pointers, datasets, all historical references and regression coverage validate',()=>{
 const report=validate(db);assert.ok(report.cases>=47);assert.ok(report.references>=33);
 assert.equal(db.legacy.length,33);assert.ok(db.legacy.every(x=>x.comparable===false&&x.criterion_scores===null));
 assert.ok(db.references.filter(x=>x.availability==='not_tracked').length>=18);
 assert.equal(db.references.find(x=>x.id==='MM2').kind,'candidate');
 assert.equal(db.references.find(x=>x.id==='EX09').kind,'candidate');
 for(const id of ['EX05','EX06','EX07','EX08'])assert.equal(db.references.find(x=>x.id===id).retired,true);
 for(const id of ['MR1','MR2','TX1','TX2','MM1'])assert.equal(db.legacy.find(x=>x.reference_id===id).decision,'ACCEPT_DIRECTION');
});
test('actual output evidence required; measured aspect code cannot infer visual quality',()=>{
 const t=trial(),r=measure(db,t,image(),'code-review',after);
 assert.equal(r.checks[0].status,'PASS');assert.equal(r.evaluator.type,'code');
 assert.equal(verdict(withRecords([t],[r]),t).visual,'UNVERIFIED');
 assert.throws(()=>measure(db,t,image(1600,900),'wrong',after),/hash mismatch/);
 assert.throws(()=>imageDimensions(Buffer.from('not image')),/Unsupported/);
 const bad=image(400,300),t2=trial('iphone-front-reference','test-4x3',bad);
 const r2=measure(db,t2,bad,'bad-ratio',after);
 assert.equal(r2.checks[0].status,'REJECT');
 assert.equal(verdict(withRecords([t2],[r2]),t2).visual,'REJECT');
 const fake=structuredClone(r2);fake.checks[0].status='PASS';
 assert.throws(()=>validateReview(db,fake,t2),/disagrees/);
});
test('human, AI, code reviews are distinct; AI alone cannot approve; direction and full QA differ',()=>{
 const t=trial(),r=measure(db,t,image(),'code-review',after),a=ai(t),h=human(t);
 assert.equal(verdict(withRecords([t],[r,a]),t).approval,'NOT_APPROVED');
 const forged={...a,decision:'APPROVE_QUALITY'};assert.throws(()=>validateReview(db,forged,t),/Only human/);
 assert.equal(verdict(withRecords([t],[r,h]),t).approval,'QUALITY_APPROVED');
 const direction=human(t,'ACCEPT_DIRECTION');
 assert.equal(verdict(withRecords([t],[r,direction]),t).approval,'DIRECTION_ONLY');
 const unknown=structuredClone(h);unknown.checks.find(x=>x.criterion_id==='hardware').status='UNVERIFIED';
 assert.throws(()=>validateReview(db,unknown,t),/all applicable/);
 const reject=structuredClone(a);const item=reject.checks.find(x=>x.criterion_id==='screens');
 item.status='REJECT';item.correction='Synthetic repair';item.evidence='Synthetic failure';
 assert.equal(verdict(withRecords([t],[r,h,reject]),t).approval,'BLOCKED');
 assert.equal(feedback(withRecords([t],[r,h,reject]),t).next_step,'REVISE_FAILED_SCENE_ONLY');
 assert.equal(calibration(withRecords([t],[h,reject])).comparisons[0].criterion_comparisons.find(x=>x.criterion_id==='screens').agreement,false);
});
test('scene-specific applicability: zero devices, repeat axis, no fabricated numeric scores',()=>{
 const empty=trial('surface-microcement-wall-floor','empty');
 const e=human(empty);
 assert.equal(e.checks.find(x=>x.criterion_id==='hardware').status,'NA');
 assert.equal(e.checks.find(x=>x.criterion_id==='screens').status,'NA');
 assert.doesNotThrow(()=>validateReview(db,e,empty));
 const rpt=trial('iphone-grid-ivory-detail-vertical-half-offset','repeat');
 const r=human(rpt);assert.equal(r.checks.find(x=>x.criterion_id==='repeat_geometry').status,'PASS');
 const wrong=structuredClone(r);wrong.checks.find(x=>x.criterion_id==='repeat_geometry').status='NA';
 assert.throws(()=>validateReview(db,wrong,rpt),/applicability/);
 const wrongScore=structuredClone(r);wrongScore.checks.find(x=>x.criterion_id==='craft').score=6;
 assert.throws(()=>validateReview(db,wrongScore,rpt),/aesthetic score/);
});
test('drift, unknown prompt, retry and credential-like fields fail closed',()=>{
 const t=trial(),bad=structuredClone(t);
 bad.input.fidelity='MATCH';assert.throws(()=>validateTrial(db,bad),/MATCH requires/);
 bad.input.fidelity='PROMPT_DRIFT';bad.input.effective_prompt='different actual prompt';
 assert.doesNotThrow(()=>validateTrial(db,bad));
 assert.equal(feedback(withRecords([bad],[]),bad).next_step,'STOP_BATCH_REPAIR_TRANSPORT');
 const wrong=structuredClone(t);wrong.input.frozen_prompt+=' modified';assert.throws(()=>validateTrial(db,wrong),/hash mismatch/);
 const secret=structuredClone(t);secret.generation.settings.api_key='dummy';assert.throws(()=>validateTrial(db,secret),/Sensitive field/);
 const retry=structuredClone(t);retry.id='retry-test';retry.created_at=after;retry.parent_trial_id=t.id;retry.revision='fix lighting';
 assert.doesNotThrow(()=>validate(withRecords([t,retry],[]),{pinned:false}));
 assert.throws(()=>validate(withRecords([retry],[]),{pinned:false}),/lineage/);
});
test('new reference and regression records require evidence, and invalid approvals are rejected',()=>{
 const t=trial(),h=human(t,'ACCEPT_DIRECTION'),a=ai(t);
 a.checks.find(x=>x.criterion_id==='screens').status='REJECT';a.checks.find(x=>x.criterion_id==='screens').correction='Synthetic correction';
 const d=withRecords([t],[h,a]);
 const ref={schema_version:1,id:'new-direction-test',case_id:t.case_id,kind:'approved_direction',trial_id:t.id,review_id:h.id,created_at:after,note:'Synthetic test'};
 const reg={schema_version:1,id:'new-regression-test',reference_ids:[],case_ids:[t.case_id],checks:['screens'],prevention:'Synthetic prevention',code_coverage:[],visual_retest:'PENDING',trial_ids:[t.id],review_ids:[a.id]};
 assert.doesNotThrow(()=>validate({...d,references:[...d.references,ref],regressions:[...d.regressions,reg]},{pinned:false}));
 assert.throws(()=>validate({...d,references:[...d.references,{...ref,kind:'quality_approved'}]},{pinned:false}),/full current gate/);
 assert.throws(()=>validate({...d,regressions:[...d.regressions,{...reg,review_ids:[h.id]}]},{pinned:false}),/observed failure/);
});
test('benchmark excludes legacy and unknown version, and preserves independent grader coverage',()=>{
 const empty=benchmark(withRecords([],[]));assert.equal(empty.status,'NO_COMPARABLE_TRIALS');assert.equal(empty.legacy_excluded,33);
 const t=trial(),u=structuredClone(t);u.id='unknown-version';u.generation.model_version=null;
 const r=measure(db,t,image(),'code-review',after),h=human(t),a=ai(t);
 const report=benchmark(withRecords([t,u],[r,h,a]));
 assert.equal(report.excluded.length,1);assert.equal(report.groups[0].comparison_ready,false);
 const model=report.groups[0].models[0];assert.equal(model.attempts,1);assert.equal(model.graders.length,3);
 assert.equal(model.graders.find(x=>x.evaluator[0]==='human').mean_craft,4);
 assert.equal(model.graders.find(x=>x.evaluator[0]==='code').mean_craft,null);
});

test('regression retest is a separate new trial, derived from specific review evidence',()=>{
 const t=trial('iphone-grid-ivory-detail-vertical-half-offset','test-retest'),h=human(t);
 const retest={schema_version:1,id:'retest-demo',regression_id:'R006-repeat-axis-count',trial_id:t.id,review_ids:[h.id],created_at:after};
 const data={...withRecords([t],[h]),retests:[retest]};
 assert.doesNotThrow(()=>validate(data,{pinned:false}));
 assert.equal(regressionReport(data).find(x=>x.regression_id===retest.regression_id).retests[0].status,'PASS');
 const a=ai(t);const aiOnly={...withRecords([t],[a]),retests:[{...retest,review_ids:[a.id]}]};
 assert.equal(regressionReport(aiOnly).find(x=>x.regression_id===retest.regression_id).retests[0].status,'UNVERIFIED');
 assert.throws(()=>validate({...data,retests:[{...retest,review_ids:['no-such-review']}]},{pinned:false}),/linked reviews/);
});

test('known submitted prompt hash mismatch blocks even when the effective prompt is unknown',()=>{
 const t=trial();t.input.submitted_prompt_sha256=sha256('different submitted text');
 const h=human(t),code=measure(db,t,image(),'code-drift',after);
 const data=withRecords([t],[h,code]);
 assert.equal(verdict(data,t).submission,'SUBMISSION_DRIFT');
 assert.equal(verdict(data,t).approval,'BLOCKED');
 assert.equal(feedback(data,t).next_step,'STOP_BATCH_REPAIR_TRANSPORT');
 const b=benchmark(data).groups[0].models[0];assert.equal(b.transport_drift,1);assert.equal(b.submission_verified,0);
});
