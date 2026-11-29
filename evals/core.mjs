// Design evals: offline only. No provider SDK, network, generation or publishing.
import {readFileSync,readdirSync,existsSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve,relative,isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
export const sha256=x=>createHash('sha256').update(x).digest('hex');
const ok=(value,msg)=>{if(!value)throw Error(msg);};
const str=x=>typeof x==='string'&&x.trim().length>0;
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,119}$/.test(x);
const hash=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const commit=x=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x);
const iso=x=>str(x)&&/^\d{4}-\d{2}-\d{2}T/.test(x)&&Number.isFinite(Date.parse(x));
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const one=(x,a)=>a.includes(x);
const j=(root,path)=>JSON.parse(readFileSync(join(root,path),'utf8'));
const states=['PASS','REJECT','UNVERIFIED','NA'];
const decisions=['PENDING','ACCEPT_DIRECTION','APPROVE_QUALITY','REJECT'];
const promptStates=['MATCH','PROMPT_DRIFT','PROMPT_UNVERIFIED'];
const roles=['code','human','ai'];
export function stable(value){
 if(Array.isArray(value))return '['+value.map(stable).join(',')+']';
 if(obj(value))return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+stable(value[k])).join(',')+'}';
 return JSON.stringify(value);
}
function localPath(root,p){
 ok(str(p)&&!isAbsolute(p)&&!p.includes('\\')&&!p.split('/').some(x=>x==='..'||x===''||x==='.'),'Unsafe relative path '+p);
 const dest=resolve(root,p);ok(!relative(root,dest).startsWith('..'),'Path outside repository');return dest;
}
function unique(list,label){const seen=new Set();for(const x of list){ok(id(x.id)&&!seen.has(x.id),'Invalid or duplicate '+label+' ID: '+x.id);seen.add(x.id);}return new Map(list.map(x=>[x.id,x]));}
function rows(root,folder){
 const path=join(root,folder);if(!existsSync(path))return [];
 return readdirSync(path).filter(x=>x.endsWith('.json')).sort().map(name=>{const row=j(root,folder+'/'+name);ok(name===row.id+'.json','Filename/ID mismatch '+name);return row;});
}
export function load(root){
 const rubricFiles=readdirSync(join(root,'evals/rubrics')).filter(x=>x.endsWith('.json'));
 const datasetFiles=readdirSync(join(root,'evals/datasets')).filter(x=>x.endsWith('.json'));
 const rubrics=new Map(),datasets=new Map();
 for(const f of rubricFiles){const r=j(root,'evals/rubrics/'+f),key=r.id+'@'+r.version;ok(!rubrics.has(key),'Duplicate rubric version');rubrics.set(key,r);}
 for(const f of datasetFiles){const d=j(root,'evals/datasets/'+f),key=d.id+'@'+d.version;ok(!datasets.has(key),'Duplicate dataset version');datasets.set(key,d);}
 const references=[...j(root,'evals/references/legacy.v1.json').references,...rows(root,'evals/references/records')];
 const legacy=j(root,'evals/results/legacy.v1.json').observations;
 const regressions=[...j(root,'evals/regressions/legacy.v1.json').regressions,...rows(root,'evals/regressions/records')];
 return {root,rubrics,datasets,references,legacy,regressions,retests:rows(root,'evals/regressions/retests'),trials:rows(root,'evals/results/trials'),reviews:rows(root,'evals/results/reviews')};
}
function getCase(db,t){const dataset=db.datasets.get(t.dataset);ok(dataset,'Unknown dataset '+t.dataset);const c=dataset.cases.find(x=>x.id===t.case_id);ok(c,'Unknown case '+t.case_id);ok(c.rubric===t.rubric,'Trial rubric must match case');const rubric=db.rubrics.get(t.rubric);ok(rubric,'Unknown rubric');return {c,rubric};}
export function applicable(c,criterion,trial){
 if(criterion.applies==='always')return true;
 if(criterion.applies==='devices')return c.expected.devices.length>0;
 if(criterion.applies==='repeat')return c.expected.layout_id.startsWith('repeated-grid');
 if(criterion.applies==='comparison')return (trial.comparison_reference_ids??[]).length>0;
 throw Error('Unknown applicability '+criterion.applies);
}
function checkPinned(root,ref){
 ok(obj(ref)&&commit(ref.commit)&&str(ref.path)&&commit(ref.git_blob),'Missing immutable source pointer');
 localPath(root,ref.path);
 const got=execFileSync('git',['rev-parse',ref.commit+':'+ref.path],{cwd:root,encoding:'utf8'}).trim();
 ok(got===ref.git_blob,'Pinned source mismatch '+ref.path);
}
export function fixtureText(db,t){
 const {c}=getCase(db,t);checkPinned(db.root,c.prompt);
 return execFileSync('git',['show',c.prompt.commit+':'+c.prompt.path],{cwd:db.root,encoding:'utf8'});
}
function checkFields(record,allowed,label){
 ok(obj(record),label+' must be object');for(const k of Object.keys(record))ok(allowed.includes(k),'Unknown '+label+' field '+k);
}
function checkNoCredentialFields(value){
 if(Array.isArray(value)){value.forEach(checkNoCredentialFields);return;}
 if(obj(value)){for(const [k,v] of Object.entries(value)){ok(!/(api.?key|authorization|credential|access.?token|password|secret)/i.test(k),'Sensitive field not allowed: '+k);checkNoCredentialFields(v);}}
}
export function validateTrial(db,t){
 checkFields(t,['schema_version','id','dataset','case_id','rubric','created_at','generation','input','outcome','parent_trial_id','revision','comparison_reference_ids','notes'],'trial');
 checkNoCredentialFields(t);
 ok(t.schema_version===1&&id(t.id)&&iso(t.created_at),'Invalid trial id/schema/date');
 const {c}=getCase(db,t);
 const g=t.generation,i=t.input,o=t.outcome;
 checkFields(g,['provider','model','model_version','route','settings','harness_commit','generation_id','cost_usd','latency_ms'],'generation');
 ok(str(g.provider)&&str(g.route)&&obj(g.settings)&&commit(g.harness_commit),'Generation provider/route/settings/commit required');
 for(const key of ['model','model_version','generation_id'])ok(g[key]===null||str(g[key]),'Use null for unknown '+key);
 for(const key of ['cost_usd','latency_ms'])ok(g[key]===null||(Number.isFinite(g[key])&&g[key]>=0),'Invalid metric '+key);
 checkFields(i,['frozen_prompt','frozen_prompt_sha256','submitted_prompt_sha256','effective_prompt','fidelity'],'input');
 ok(str(i.frozen_prompt)&&hash(i.frozen_prompt_sha256)&&sha256(i.frozen_prompt)===i.frozen_prompt_sha256,'Frozen prompt hash mismatch');
 ok(i.submitted_prompt_sha256===null||hash(i.submitted_prompt_sha256),'Invalid submitted prompt hash');
 ok(one(i.fidelity,promptStates),'Invalid prompt fidelity');
 ok(i.effective_prompt===null||str(i.effective_prompt),'Effective prompt must be text or null');
 if(i.fidelity==='MATCH')ok(i.effective_prompt===i.frozen_prompt,'MATCH requires observed identical effective prompt');
 if(i.fidelity==='PROMPT_DRIFT')ok(str(i.effective_prompt)&&i.effective_prompt!==i.frozen_prompt,'DRIFT requires observed different effective prompt');
 if(i.effective_prompt!==null&&i.effective_prompt!==i.frozen_prompt)ok(i.fidelity==='PROMPT_DRIFT','Different observed effective prompt must be DRIFT');
 if(i.effective_prompt===null)ok(i.fidelity==='PROMPT_UNVERIFIED','Unknown effective prompt cannot be MATCH or DRIFT');
 checkFields(o,['status','image','error'],'outcome');
 ok(one(o.status,['generated','generation_failed']),'Invalid outcome status');
 if(o.status==='generated'){
  checkFields(o.image,['sha256','width','height','asset_path','artifact_id'],'image');
  ok(hash(o.image.sha256)&&Number.isInteger(o.image.width)&&o.image.width>0&&Number.isInteger(o.image.height)&&o.image.height>0,'Image bytes hash and measured dimensions required');
  ok(o.image.asset_path===null||str(o.image.asset_path),'Use null for non-repo image');
  if(o.image.asset_path!==null)localPath(db.root,o.image.asset_path);
  ok(o.image.artifact_id===null||str(o.image.artifact_id),'Invalid artifact ID');
  ok(o.error===null,'Generated outcome cannot have error');
 }else ok(o.image===null&&str(o.error),'Failed generation requires error, no image');
 ok(t.parent_trial_id===null||id(t.parent_trial_id),'Invalid parent trial ID');
 ok(t.parent_trial_id===null?t.revision===null:str(t.revision),'Retry requires revision rationale');
 if(t.comparison_reference_ids!==undefined){ok(Array.isArray(t.comparison_reference_ids),'Expected comparison IDs');for(const rid of t.comparison_reference_ids)ok(db.references.some(x=>x.id===rid),'Unknown comparison reference '+rid);}
 return c;
}
export function validateReview(db,r,trial){
 checkFields(r,['schema_version','id','trial_id','created_at','evaluator','checks','decision','decision_reason','supersedes_review_id'],'review');
 checkNoCredentialFields(r);
 ok(r.schema_version===1&&id(r.id)&&r.trial_id===trial.id&&iso(r.created_at),'Invalid review identity/date');
 ok(trial.outcome.status==='generated','Cannot visually grade a failed generation');
 const {c,rubric}=getCase(db,trial),e=r.evaluator;
 checkFields(e,['type','id','model','version'],'evaluator');
 ok(one(e.type,roles)&&str(e.id)&&str(e.version),'Evaluator type/id/version required');
 ok(e.type==='ai'?str(e.model):e.model===null,'AI must identify judge model; other evaluators use null');
 ok(one(r.decision,decisions)&&str(r.decision_reason),'Decision and rationale required');
 if(e.type!=='human')ok(r.decision==='PENDING','Only human may issue approval/rejection decision');
 ok(r.supersedes_review_id===null||id(r.supersedes_review_id),'Invalid superseded review ID');
 ok(Array.isArray(r.checks)&&r.checks.length>0,'Checks required');
 const seen=new Set();
 for(const check of r.checks){
  checkFields(check,['criterion_id','status','score','evidence','correction'],'check');
  const cr=rubric.criteria.find(x=>x.id===check.criterion_id);
  ok(cr&&!seen.has(check.criterion_id),'Unknown or duplicate criterion '+check.criterion_id);seen.add(check.criterion_id);
  const applies=applicable(c,cr,trial);
  ok(str(check.evidence)&&one(check.status,states),'Evidence/status required '+cr.id);
  ok(applies?check.status!=='NA':check.status==='NA','Incorrect applicability '+cr.id);
  ok(cr.method==='code'?e.type==='code':e.type!=='code','Wrong evaluator for '+cr.id);
  if(cr.id==='aspect_ratio'&&check.status!=='UNVERIFIED'){
   const im=trial.outcome.image,ratio=im.width/im.height;
   const expected=Math.abs(ratio-rubric.aspect_ratio.target)<=rubric.aspect_ratio.absolute_tolerance?'PASS':'REJECT';
   ok(e.id==='image-metadata'&&check.status===expected,'Metadata grade disagrees with recorded dimensions');
  }
  if(cr.kind==='hard')ok(check.score===null,'Hard criterion cannot use aesthetic score');
  else if(check.status==='PASS')ok(Number.isInteger(check.score)&&check.score>=1&&check.score<=5,'Invalid aesthetic score');
  else ok(check.score===null,'Unverified/NA/rejected scores cannot be numeric');
  if(check.status==='REJECT')ok(str(check.correction),'Rejected criterion requires actionable correction');
  else ok(check.correction===null||str(check.correction),'Invalid correction');
 }
 if(r.decision==='APPROVE_QUALITY'){
  ok(rubric.criteria.filter(x=>x.kind==='hard'&&x.method==='visual'&&applicable(c,x,trial)).every(x=>r.checks.some(y=>y.criterion_id===x.id&&y.status==='PASS')),'Quality approval requires all applicable visual hard checks in one human review');
 }
}
export function validate(db,{pinned=true}={}){
 const cases=new Set();
 for(const [key,r] of db.rubrics){
  ok(id(r.id)&&Number.isInteger(r.version)&&r.version>0,'Invalid rubric '+key);
  unique(r.criteria,'criterion');
  for(const cr of r.criteria)ok(one(cr.kind,['hard','score'])&&one(cr.applies,['always','devices','repeat','comparison'])&&one(cr.method,['visual','code']),'Invalid criterion '+cr.id);
 }
 for(const [key,d] of db.datasets){
  ok(id(d.id)&&Number.isInteger(d.version)&&d.version>0,'Invalid dataset '+key);
  unique(d.cases,'case');
  for(const c of d.cases){
   ok(db.rubrics.has(c.rubric)&&Array.isArray(c.expected.devices)&&str(c.expected.layout_id),'Invalid case '+c.id);
   cases.add(c.id);
   if(pinned)checkPinned(db.root,c.prompt);
  }
  if(pinned)for(const src of [d.source,d.style,d.device_specs])checkPinned(db.root,src);
 }
 const refs=unique(db.references,'reference');
 const old=unique(db.legacy,'historical observation');
 for(const ref of db.references){
  ok(cases.has(ref.case_id),'Reference case missing '+ref.id);
  if(ref.trial_id===undefined&&pinned){checkPinned(db.root,ref.source);if(ref.availability==='tracked')checkPinned(db.root,ref.asset);}
 }
 for(const x of old.values()){
  ok(refs.has(x.reference_id)&&cases.has(x.case_id)&&x.comparable===false&&x.criterion_scores===null,'Historical records cannot masquerade as scored trials');
  ok(one(x.reviewer_type,['human','ai','code','legacy_unknown']),'Invalid historical evaluator type');
 }
 for(const r of unique(db.regressions,'regression').values()){
  ok(r.reference_ids.every(x=>refs.has(x))&&r.case_ids.every(x=>cases.has(x))&&r.checks.every(x=>[...db.rubrics.values()].some(y=>y.criteria.some(z=>z.id===x))),'Dangling regression '+r.id);
  for(const file of r.code_coverage)ok(existsSync(localPath(db.root,file)),'Missing code test '+file);
 }
 const trials=unique(db.trials,'trial'),reviews=unique(db.reviews,'review');
 for(const t of trials.values()){
  validateTrial(db,t);
  if(t.parent_trial_id!==null){const parent=trials.get(t.parent_trial_id);ok(parent&&parent.id!==t.id&&parent.case_id===t.case_id&&parent.dataset===t.dataset&&Date.parse(parent.created_at)<Date.parse(t.created_at),'Invalid retry lineage '+t.id);}
 }
 for(const r of reviews.values()){
  const t=trials.get(r.trial_id);ok(t,'Review has no trial '+r.id);validateReview(db,r,t);
  ok(Date.parse(r.created_at)>=Date.parse(t.created_at),'Review predates trial '+r.id);
  if(r.supersedes_review_id!==null){const prior=reviews.get(r.supersedes_review_id);ok(prior&&prior.trial_id===r.trial_id&&prior.evaluator.type===r.evaluator.type&&prior.evaluator.id===r.evaluator.id&&Date.parse(prior.created_at)<Date.parse(r.created_at),'Invalid review supersession '+r.id);}
 }
 for(const ref of db.references.filter(x=>x.trial_id!==undefined)){
  checkFields(ref,['schema_version','id','case_id','kind','trial_id','review_id','note','created_at'],'new reference');
  ok(ref.schema_version===1&&one(ref.kind,['approved_direction','quality_approved','rejected','candidate'])&&str(ref.note)&&iso(ref.created_at),'Invalid reference '+ref.id);
  const t=trials.get(ref.trial_id),r=reviews.get(ref.review_id);
  ok(t&&t.case_id===ref.case_id&&r&&r.trial_id===t.id&&Date.parse(r.created_at)<=Date.parse(ref.created_at),'Reference has no matching trial/review '+ref.id);
  if(ref.kind==='approved_direction')ok(r.evaluator.type==='human'&&r.decision==='ACCEPT_DIRECTION','Direction reference requires explicit human acceptance');
  if(ref.kind==='quality_approved')ok(r.evaluator.type==='human'&&r.decision==='APPROVE_QUALITY'&&verdict({...db,reviews:db.reviews.filter(x=>Date.parse(x.created_at)<=Date.parse(ref.created_at))},t).approval==='QUALITY_APPROVED','Quality reference requires full current gate');
  if(ref.kind==='rejected')ok(r.decision==='REJECT'||r.checks.some(x=>x.status==='REJECT'),'Rejected reference requires recorded rejection');
 }
 for(const r of db.regressions.filter(x=>x.trial_ids!==undefined)){
  checkFields(r,['schema_version','id','reference_ids','case_ids','checks','prevention','code_coverage','visual_retest','trial_ids','review_ids'],'new regression');
  ok(r.schema_version===1&&str(r.prevention)&&Array.isArray(r.trial_ids)&&r.trial_ids.length>0&&Array.isArray(r.review_ids)&&r.visual_retest==='PENDING','Invalid regression '+r.id);
  ok(r.trial_ids.every(x=>trials.has(x))&&r.review_ids.every(x=>reviews.has(x)&&r.trial_ids.includes(reviews.get(x).trial_id)),'Unknown regression trial/review');
  ok(r.trial_ids.some(x=>drift(trials.get(x))||trials.get(x).outcome.status==='generation_failed')||r.review_ids.some(x=>reviews.get(x).checks.some(y=>y.status==='REJECT')),'Regression requires observed failure');
 }
 for(const retest of unique(db.retests??[],'regression retest').values()){
  checkFields(retest,['schema_version','id','regression_id','trial_id','review_ids','created_at'],'regression retest');
  const reg=db.regressions.find(x=>x.id===retest.regression_id),t=trials.get(retest.trial_id);
  ok(retest.schema_version===1&&reg&&t&&reg.case_ids.includes(t.case_id)&&iso(retest.created_at)&&Date.parse(retest.created_at)>=Date.parse(t.created_at),'Invalid regression retest '+retest.id);
  ok(Array.isArray(retest.review_ids)&&retest.review_ids.length>0&&new Set(retest.review_ids).size===retest.review_ids.length&&retest.review_ids.every(x=>reviews.has(x)&&reviews.get(x).trial_id===t.id&&Date.parse(reviews.get(x).created_at)<=Date.parse(retest.created_at)),'Retest requires linked reviews '+retest.id);
  if(reg.trial_ids)ok(!reg.trial_ids.includes(t.id),'Retest must use a new trial');
 }
 return {datasets:db.datasets.size,cases:[...db.datasets.values()].reduce((n,d)=>n+d.cases.length,0),rubrics:db.rubrics.size,references:refs.size,historical_observations:old.size,regressions:db.regressions.length,retests:(db.retests??[]).length,trials:trials.size,reviews:reviews.size};
}
export function activeReviews(db,trialId){
 const list=db.reviews.filter(x=>x.trial_id===trialId),retired=new Set(list.map(x=>x.supersedes_review_id).filter(Boolean));
 return list.filter(x=>!retired.has(x.id));
}
export function submission(t){
 const sent=t.input.submitted_prompt_sha256;
 return sent===null?'SUBMISSION_UNKNOWN':sent===t.input.frozen_prompt_sha256?'SUBMISSION_MATCH':'SUBMISSION_DRIFT';
}
const drift=t=>t.input.fidelity==='PROMPT_DRIFT'||submission(t)==='SUBMISSION_DRIFT';
export function verdict(db,t){
 if(t.outcome.status!=='generated')return {visual:"UNVERIFIED",approval:drift(t)?"BLOCKED":"NOT_APPROVED",transport:t.input.fidelity,submission:submission(t),reason:"Generation failed"};
 const {c,rubric}=getCase(db,t),reviews=activeReviews(db,t.id),missing=[],failed=[];
 for(const cr of rubric.criteria.filter(x=>x.kind==='hard'&&applicable(c,x,t))){
  const checks=reviews.flatMap(r=>r.checks.filter(x=>x.criterion_id===cr.id).map(x=>({type:r.evaluator.type,status:x.status})));
  if(checks.some(x=>x.status==='REJECT'))failed.push(cr.id);
  else if(!checks.some(x=>x.type===(cr.method==='code'?'code':'human')&&x.status==='PASS')||checks.some(x=>x.status==='UNVERIFIED'))missing.push(cr.id);
 }
 const human=reviews.filter(x=>x.evaluator.type==='human');
 const visual=failed.length?'REJECT':missing.length?'UNVERIFIED':'PASS';
 const approval=drift(t)||visual==='REJECT'||human.some(x=>x.decision==='REJECT')?'BLOCKED':visual==='PASS'&&human.some(x=>x.decision==='APPROVE_QUALITY')?'QUALITY_APPROVED':human.some(x=>x.decision==='ACCEPT_DIRECTION')?'DIRECTION_ONLY':'NOT_APPROVED';
 return {visual,approval,transport:t.input.fidelity,submission:submission(t),failed,missing};
}
export function imageDimensions(b){
 if(b.length>=24&&b.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&b.toString('ascii',12,16)==='IHDR')return {width:b.readUInt32BE(16),height:b.readUInt32BE(20)};
 if(b.length>=4&&b[0]===255&&b[1]===216){
  for(let i=2;i+9<b.length;){
   if(b[i]!==255)break;const m=b[i+1];if(m===255){i++;continue;}
   if(m===218||m===217)break;
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(m))return {height:b.readUInt16BE(i+5),width:b.readUInt16BE(i+7)};
   const n=b.readUInt16BE(i+2);if(n<2)break;i+=n+2;
  }
 }
 throw Error('Unsupported or invalid PNG/JPEG header');
}
export function measure(db,t,bytes,reviewId,createdAt){
 ok(t.outcome.status==='generated','No generated outcome');
 ok(sha256(bytes)===t.outcome.image.sha256,'Image hash mismatch; wrong artifact');
 const size=imageDimensions(bytes);ok(size.width===t.outcome.image.width&&size.height===t.outcome.image.height,'Recorded image dimensions differ');
 const {rubric}=getCase(db,t),ratio=size.width/size.height,pass=Math.abs(ratio-rubric.aspect_ratio.target)<=rubric.aspect_ratio.absolute_tolerance;
 return {schema_version:1,id:reviewId,trial_id:t.id,created_at:createdAt,evaluator:{type:'code',id:'image-metadata',model:null,version:'1'},checks:[{criterion_id:'aspect_ratio',status:pass?'PASS':'REJECT',score:null,evidence:'SHA-256 matched; PNG/JPEG header '+size.width+'x'+size.height+'; ratio='+ratio,correction:pass?null:'Regenerate or export the intended 16:9 standalone frame without distortion.'}],decision:'PENDING',decision_reason:'Metadata only; no visual quality inferred.',supersedes_review_id:null};
}
export function benchmark(db){
 // Same case, frozen prompt, settings, route, rubric and grader version; compare model/version within each bucket.
 const groups=new Map(),excluded=[];
 for(const t of db.trials){
  if(!str(t.generation.model)||!str(t.generation.model_version)){excluded.push({trial_id:t.id,reason:'unknown generator model/version'});continue;}
  const fixed=fixtureText(db,t);
  if(sha256(fixed)!==t.input.frozen_prompt_sha256){excluded.push({trial_id:t.id,reason:'not the frozen dataset fixture (revision/exploration)'});continue;}
  // Report failed/unreviewed trials as such; separate graders, never pool.
  const list=activeReviews(db,t.id),by=new Map();
  for(const r of list){const e=r.evaluator,k=stable([e.type,e.id,e.model,e.version]);if(!by.has(k))by.set(k,[]);by.get(k).push(r);}
  // A fixed overall attempt population is separate from visual graders.
  const g=t.generation,key=stable([t.dataset,t.case_id,t.rubric,t.input.frozen_prompt_sha256,g.route,g.harness_commit,g.settings]);
  if(!groups.has(key))groups.set(key,{condition:JSON.parse(key),models:new Map()});
  const models=groups.get(key).models,modelKey=stable([g.provider,g.model,g.model_version]);
  if(!models.has(modelKey))models.set(modelKey,{generator:JSON.parse(modelKey),attempts:0,generation_failed:0,visual_pass:0,visual_reject:0,visual_unverified:0,direction_only:0,quality_approved:0,transport_drift:0,submission_verified:0,effective_prompt_unverified:0,cost_usd_known_total:0,cost_known_n:0,latency_ms_known_total:0,latency_known_n:0,graders:new Map()});
  const m=models.get(modelKey),v=verdict(db,t);m.attempts++;
  m.generation_failed+=Number(t.outcome.status==='generation_failed');
  m.visual_pass+=Number(v.visual==='PASS');m.visual_reject+=Number(v.visual==='REJECT');m.visual_unverified+=Number(v.visual==='UNVERIFIED');m.direction_only+=Number(v.approval==='DIRECTION_ONLY');m.quality_approved+=Number(v.approval==='QUALITY_APPROVED');m.transport_drift+=Number(drift(t));m.submission_verified+=Number(!drift(t)&&(v.submission==='SUBMISSION_MATCH'||v.transport==='MATCH'));m.effective_prompt_unverified+=Number(v.transport==='PROMPT_UNVERIFIED');
  if(g.cost_usd!==null){m.cost_usd_known_total+=g.cost_usd;m.cost_known_n++;}
  if(g.latency_ms!==null){m.latency_ms_known_total+=g.latency_ms;m.latency_known_n++;}
  for(const [k,reviews] of by){
   if(!m.graders.has(k))m.graders.set(k,{evaluator:JSON.parse(k),reviewed_trials:0,craft_scored_trials:0,craft_sum:0,hard_pass:0,hard_reject:0,hard_unverified:0,ambiguous_multiple_reviews:0});
   const a=m.graders.get(k);a.reviewed_trials++;
   if(reviews.length!==1){a.ambiguous_multiple_reviews++;a.hard_unverified++;continue;}
   const {c,rubric}=getCase(db,t);
   const applicableHard=rubric.criteria.filter(x=>x.kind==='hard'&&applicable(c,x,t)&&x.method===(reviews[0].evaluator.type==='code'?'code':'visual'));
   const statuses=applicableHard.map(cr=>reviews[0].checks.find(x=>x.criterion_id===cr.id)?.status);
   if(statuses.includes('REJECT'))a.hard_reject++;
   else if(statuses.length&&statuses.every(x=>x==='PASS'))a.hard_pass++;
   else a.hard_unverified++;
   const score=reviews[0].checks.find(x=>x.criterion_id==='craft'&&x.status==='PASS')?.score;
   if(Number.isInteger(score)){a.craft_sum+=score;a.craft_scored_trials++;}
  }
 }
 const output=[...groups.values()].map(g=>{
  const models=[...g.models.values()].map(m=>({...m,graders:[...m.graders.values()].map(a=>({...a,mean_craft:a.craft_scored_trials?a.craft_sum/a.craft_scored_trials:null}))}));
  const sharedHuman=models[0]?.graders.filter(a=>a.evaluator[0]==='human'&&a.hard_unverified===0&&a.reviewed_trials===models[0].attempts).filter(a=>models.every(m=>m.graders.some(b=>stable(b.evaluator)===stable(a.evaluator)&&b.hard_unverified===0&&b.reviewed_trials===m.attempts)))??[];
  const eligible=models.length>=2&&sharedHuman.length>0&&models.every(m=>m.attempts>=3&&m.attempts===models[0].attempts&&m.visual_unverified===0&&m.transport_drift===0&&m.submission_verified===m.attempts);
  return {condition:g.condition,models,matched_human_evaluators:sharedHuman.map(x=>x.evaluator),comparison_ready:eligible,warning:eligible?'Descriptive comparison only; not statistical significance. Inspect matched grader coverage.':'Insufficient comparable evaluated attempts or unresolved drift; no ranking.'};
 });
 return {schema_version:1,protocol:'paired-model-comparison-v1',legacy_excluded:db.legacy.length,excluded,groups:output,status:output.length?'DESCRIPTIVE_ONLY':'NO_COMPARABLE_TRIALS'};
}
export function appendRecord(db,kind,record){
 ok(['trial','review','reference','regression','retest'].includes(kind),'Invalid record kind');
 const types={trial:['trials','evals/results/trials'],review:['reviews','evals/results/reviews'],reference:['references','evals/references/records'],regression:['regressions','evals/regressions/records'],retest:['retests','evals/regressions/retests']};
 const [key,path]=types[kind];
 const next={...db,[key]:[...db[key],record]};
 validate(next);
 const folder=join(db.root,path);mkdirSync(folder,{recursive:true});
 writeFileSync(join(folder,record.id+'.json'),JSON.stringify(record,null,2)+'\n',{flag:'wx'});
}

export function reviewTemplate(db,t,type,evaluatorId,model,version,reviewId,createdAt){
 ok(type==='human'||type==='ai','Use measure for code reviews');const {c,rubric}=getCase(db,t);
 return {schema_version:1,id:reviewId,trial_id:t.id,created_at:createdAt,evaluator:{type,id:evaluatorId,model:type==='ai'?model:null,version},checks:rubric.criteria.filter(x=>x.method==='visual').map(cr=>({criterion_id:cr.id,status:applicable(c,cr,t)?'UNVERIFIED':'NA',score:null,evidence:applicable(c,cr,t)?'Not yet assessed: replace with concrete observed evidence.':'Not applicable to this scene/reference set.',correction:null})),decision:'PENDING',decision_reason:'Draft; replace with actual decision rationale.',supersedes_review_id:null};
}
export function feedback(db,t){
 const v=verdict(db,t),issues=activeReviews(db,t.id).flatMap(r=>r.checks.filter(x=>x.status==='REJECT'||x.status==='UNVERIFIED').map(x=>({review_id:r.id,evaluator_type:r.evaluator.type,criterion_id:x.criterion_id,status:x.status,evidence:x.evidence,correction:x.correction})));
 return {trial_id:t.id,case_id:t.case_id,verdict:v,issues,next_step:drift(t)?'STOP_BATCH_REPAIR_TRANSPORT':t.outcome.status==='generation_failed'?'INVESTIGATE_GENERATION_FAILURE':v.visual==='REJECT'?'REVISE_FAILED_SCENE_ONLY':v.visual==='UNVERIFIED'?'COLLECT_MISSING_EVIDENCE_OR_REVIEW':v.approval==='QUALITY_APPROVED'?'READY_FOR_SEPARATE_USER_PUBLICATION_DECISION':'REQUEST_HUMAN_DECISION',retry:{parent_trial_id:t.id,dataset:t.dataset,case_id:t.case_id,revision_required:true},paid_generation_allowed:false};
}
export function calibration(db){
 const comparisons=[];
 for(const t of db.trials){
  const rs=activeReviews(db,t.id);
  for(const ai of rs.filter(r=>r.evaluator.type==='ai'))for(const human of rs.filter(r=>r.evaluator.type==='human')){
   const pairs=[];
   for(const a of ai.checks){const h=human.checks.find(x=>x.criterion_id===a.criterion_id);if(h&&['PASS','REJECT'].includes(a.status)&&['PASS','REJECT'].includes(h.status))pairs.push({criterion_id:a.criterion_id,ai_status:a.status,human_status:h.status,agreement:a.status===h.status,ai_score:a.score,human_score:h.score});}
   comparisons.push({trial_id:t.id,ai_review:ai.id,human_review:human.id,judge:ai.evaluator,matched_criteria:pairs.length,agreement_count:pairs.filter(x=>x.agreement).length,criterion_comparisons:pairs});
  }
 }
 return {comparisons,notice:'Same-image human/AI agreement only; not validation of judge reliability without sufficient reviewed cases.'};
}

export function regressionReport(db){
 return db.regressions.map(reg=>({regression_id:reg.id,prevention:reg.prevention,code_coverage:reg.code_coverage,retests:(db.retests??[]).filter(x=>x.regression_id===reg.id).map(r=>{
  const t=db.trials.find(x=>x.id===r.trial_id),{c,rubric}=getCase(db,t);
  const selected=db.reviews.filter(x=>r.review_ids.includes(x.id));
  const checks=reg.checks.map(id=>{
   const cr=rubric.criteria.find(x=>x.id===id);
   if(!cr||!applicable(c,cr,t))return {criterion_id:id,status:'NA'};
   const grades=selected.flatMap(s=>s.checks.filter(z=>z.criterion_id===id).map(z=>({type:s.evaluator.type,status:z.status})));
   const status=grades.some(x=>x.status==='REJECT')?'REJECT':grades.some(x=>x.status==='UNVERIFIED')||!grades.some(x=>x.status==='PASS'&&x.type===(cr.method==='code'?'code':'human'))?'UNVERIFIED':'PASS';
   return {criterion_id:id,status};
  });
  const needsTransport=['R001-prompt-collage','R002-empty-stage-device'].includes(reg.id);
  const status=drift(t)||checks.some(x=>x.status==='REJECT')?'REJECT':t.outcome.status!=='generated'||(needsTransport&&t.input.fidelity!=='MATCH')||checks.some(x=>x.status==='UNVERIFIED')||!checks.some(x=>x.status==='PASS')?'UNVERIFIED':'PASS';
  return {id:r.id,trial_id:t.id,created_at:r.created_at,checks,transport:t.input.fidelity,submission:submission(t),status};
 })}));
}
