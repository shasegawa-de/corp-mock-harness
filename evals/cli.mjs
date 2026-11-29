#!/usr/bin/env node
// No command invokes generation or network access.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {load,validate,appendRecord,measure,verdict,benchmark,fixtureText,sha256,imageDimensions,reviewTemplate,feedback,calibration,regressionReport} from './core.mjs';
const root=resolve(import.meta.dirname,'..'),db=load(root),[cmd,...args]=process.argv.slice(2);
const print=x=>console.log(JSON.stringify(x,null,2));
const trial=id=>{const t=db.trials.find(x=>x.id===id);if(!t)throw Error('Unknown trial '+id);return t;};
if(cmd==='validate'){print(validate(db));}
else if(cmd==='template'){
 const [caseId,trialId,dataset='corp-mock-core@1']=args,d=db.datasets.get(dataset),c=d?.cases.find(x=>x.id===caseId);
 if(!c||!trialId)throw Error('template CASE_ID TRIAL_ID [DATASET@VERSION]');
 const prompt=fixtureText(db,{dataset,case_id:caseId,rubric:c.rubric});
 print({schema_version:1,id:trialId,dataset,case_id:caseId,rubric:c.rubric,created_at:new Date().toISOString(),generation:{provider:null,model:null,model_version:null,route:null,settings:{},harness_commit:null,generation_id:null,cost_usd:null,latency_ms:null},input:{frozen_prompt:prompt,frozen_prompt_sha256:sha256(prompt),submitted_prompt_sha256:null,effective_prompt:null,fidelity:'PROMPT_UNVERIFIED'},outcome:{status:'generated',image:{sha256:null,width:null,height:null,asset_path:null,artifact_id:null},error:null},parent_trial_id:null,revision:null,comparison_reference_ids:[]});
}
else if(cmd==='inspect-image'){
 if(args.length!==1)throw Error('inspect-image IMAGE_FILE');const bytes=readFileSync(args[0]);print({sha256:sha256(bytes),...imageDimensions(bytes)});
}
else if(cmd==='review-template'){
 const [trialId,reviewId,type,evaluatorId,version,model]=args;
 if(!reviewId||!evaluatorId||!version||(type==='ai'&&!model))throw Error('review-template TRIAL_ID REVIEW_ID human|ai EVALUATOR_ID VERSION [AI_MODEL]');
 print(reviewTemplate(db,trial(trialId),type,evaluatorId,model,version,reviewId,new Date().toISOString()));
}
else if(cmd==='feedback'){print(feedback(db,trial(args[0])));}
else if(cmd==='calibration'){validate(db);print(calibration(db));}
else if(cmd==='regression-report'){validate(db);print(regressionReport(db));}
else if(['add-trial','add-review','add-reference','add-regression','add-retest'].includes(cmd)){
 if(args.length!==1)throw Error(cmd+' RECORD.json');const data=JSON.parse(readFileSync(args[0],'utf8'));appendRecord(db,cmd.slice(4),data);print({recorded:data.id});
}
else if(cmd==='measure'){
 const [trialId,path,reviewId]=args;if(!reviewId)throw Error('measure TRIAL_ID IMAGE_FILE REVIEW_ID');
 const data=measure(db,trial(trialId),readFileSync(path),reviewId,new Date().toISOString());appendRecord(db,'review',data);print(data);
}
else if(cmd==='status'){if(args.length!==1)throw Error('status TRIAL_ID');print(verdict(db,trial(args[0])));}
else if(cmd==='benchmark'){validate(db);print(benchmark(db));}
else throw Error('Commands: validate | template CASE_ID TRIAL_ID [DATASET@VERSION] | add-trial FILE | add-review FILE | add-reference FILE | add-regression FILE | add-retest FILE | regression-report | inspect-image IMAGE | review-template TRIAL_ID REVIEW_ID human|ai EVALUATOR_ID VERSION [AI_MODEL] | measure TRIAL_ID IMAGE REVIEW_ID | status TRIAL_ID | feedback TRIAL_ID | calibration | benchmark');
