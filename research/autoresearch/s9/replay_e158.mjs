import {openConflict,summarize} from './conflict_e158.mjs';
import {reasons,key} from './conflict_reference_e158.mjs';
import {openCross} from './cross_period_e153.mjs';
import {independent} from './stop_e155.mjs';
import {openLimitYear} from './limit_year_e156.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>key(a)===key(b),sort=x=>x.slice().sort();
const fits=(r,a)=>r.chart===a.chart&&r.layer===a.layer&&r.period===a.period&&r.name===a.name;
const names=["SUN_GENERAL","SUN_NECESSARY","FORM_WITNESS","INTRO_PERIOD_CHANG","UPPER_PERIOD_PATTERN","UPPER_INHERITANCE","BORROW_PERIOD_SCOPE","INTRO_QU_ONLY_SCOPE"];
const limitState=a=>({...Object.fromEntries(names.map(k=>[k,a.paths.find(p=>p.id===k)?.state??"X"])),SOURCE_PATTERN:a.paths.find(p=>p.id==="UPPER_INHERITANCE")?.sourcePattern??"U",TEXT_TRANSFER:a.paths.find(p=>p.id==="UPPER_INHERITANCE")?.transferPermission??"U",CONTEXT:a.gate==="OK"?"T":a.gate==="C"?"C":"U"});
const actualFinance=i=>({...i,rows:i.rows.filter(r=>r.chart===i.chart&&i.anchors[r.layer]?.period===r.period),physical:i.physical.filter(r=>r.chart===i.chart&&r.layer==="P"&&r.period==="fixed")});
export function decode(archive,r){const p=archive.pools,t=r.traces.find(z=>z.policy==="full"&&z.budget===3),input=cp(p.input[r.input]);for(const j of t.steps){const step=p.step[j];input.rows=input.rows.filter(x=>!fits(x,step.action)).concat(cp(step.returned));}return {input,truth:p.state[r.truth],truthProof:p.proof[r.truthProof],actions:p.actions[r.actions],steps:t.steps.map(s=>p.step[s])};}
function evaluate(i,topic,permission,d){
 const {p,t,e,b,c}=d;
 if(topic==="natal"){
  const s=openConflict(i,permission,p,t,b,c),a=s.answer,v=s.consume(a),z=summarize(a);
  const state={...z.local,CARRIER:a.carrier.state,HOUR_COMPAT:a.hourEvaluation.state,CONTEXT:a.old.states.CONTEXT};
  return {audit:v.audit.pass,old:a.old.states,state,proof:a,usable:sort(z.usable),blocked:a.carrier.state==="B",prohibited:a.global.layoutState==="C",scope:a.globalConclusion==="U"&&(!a.global.layoutState==="C"||a.usableClaims.length===0)};
 }
 if(topic==="finance"){
  const s=openCross(i,{...t,version:"E051/初39"},e.flowRows),v=s.consume(s.answer),a=s.answer,state=Object.fromEntries(Object.entries(a.facts).map(([k,v])=>[k,v.state])),ref=independent(actualFinance(i),e.flowRows);
  const scope=Object.values(a.facts).every(f=>f.deps.every(x=>(!x.layer||x.period===i.anchors[x.layer]?.period)&&[...(x.rows??[]),...(x.physical?.rows??[]),...(x.tianji?.rows??[])].every(r=>r.chart===i.chart&&[...i.rows,...i.physical].some(y=>equal(r,y))&&(r.layer==="P"?r.period==="fixed":i.anchors[r.layer]?.period===r.period))))&&a.limits.event==="U";
  return {audit:v.audit.pass&&same(state,ref)&&scope,old:state,state,proof:a,usable:Object.keys(state).filter(k=>state[k]==="T"),blocked:false,prohibited:false,scope};
 }
 const s=openLimitYear(i,permission,t,p),v=s.consume(s.answer),a=s.answer,state=limitState(a),scope=a.globalConclusion==="U"&&a.paths.every(x=>x.appliesPeriod===i.question.period)&&a.claims.every(x=>x.chart===i.chart&&x.appliesLayer===i.question.layer&&x.appliesPeriod===i.question.period&&x.evidence.rows.every(r=>i.rows.some(y=>equal(r,y))))&&state.TEXT_TRANSFER!=="T"&&state.UPPER_INHERITANCE!=="T";
 return {audit:v.audit.pass&&scope,old:state,state,proof:a,usable:sort(a.claims.map(c=>c.id)),blocked:false,prohibited:false,scope};
}
const natalBaseline={TL_GENERAL:"T",FORM_WITNESS:"T",TL_FORM:"T",TL_WEAK:"F",CARRIER:"T",HOUR_COMPAT:"T",CONTEXT:"T"};
function expected(topic,variant,action,baseline){
 if(topic==="natal"){
  let z={...natalBaseline};
  if(variant==="conflict"){
   if(action.name==="天梁化科")Object.assign(z,{TL_GENERAL:"C",TL_FORM:"C",TL_WEAK:"C",CARRIER:"C"});
   if(["文昌","文曲"].includes(action.name))Object.assign(z,{FORM_WITNESS:"C",TL_FORM:"C",TL_WEAK:"C",HOUR_COMPAT:"C"});
   if(action.name==="太阳")Object.assign(z,{FORM_WITNESS:"C",TL_FORM:"C",TL_WEAK:"C",CARRIER:"B",HOUR_COMPAT:"B",CONTEXT:"C"});
  }
  return z;
 }
 const z={...baseline};
 if(variant!=="conflict")return z;
 const changes=topic==="finance"?({"文昌化忌":["D_CHANG_JI","SAME_CHANG_CROSS_PERIOD","D_OPPOSITE","N_CLIP_D_JI"],"流昌":["Y_FLOW_COLOCATION"],"擎羊":["N_CLIP_D_JI"]}[action.name]):({"太阳化科":["UPPER_INHERITANCE","SOURCE_PATTERN"],"文昌":["INTRO_PERIOD_CHANG"]}[action.name]);
 for(const k of changes??[])z[k]="C";
 return z;
}
export function replayArchive(archive,d,legacy){
 const r0=archive.records.find(r=>r.variant.kind==="positive"),base=decode(archive,r0),topic=r0.topic,m=r0.permission,group=r0.group,first=evaluate(base.input,topic,m,d),pairs=[],blocked=[];
 const basePass=first.audit&&same(first.old,base.truth)&&(topic!=="natal"||same(first.state,natalBaseline));
 for(const r of archive.records.filter(r=>["conflict","other"].includes(r.variant.kind))){
  const dec=decode(archive,r),a=dec.actions[r.variant.index],out=evaluate(dec.input,topic,m,d),restored=evaluate(base.input,topic,m,d),exp=expected(topic,r.variant.kind,a,first.state);
  const oldArchive=legacy.validation.pairResults.find(x=>x.topic===topic&&x.permission===m&&x.group===group&&x.action.id===a.id&&x.variant===r.variant.kind),oldDiff=Object.keys(base.truth).filter(k=>base.truth[k]!==out.old[k]);
  if(!oldArchive)throw Error("missing pair archive "+group);
  const fields=Object.keys(exp).map(k=>({field:k,before:first.state[k],expected:exp[k],actual:out.state[k],restored:restored.state[k],kind:exp[k]==="B"?"blocked":exp[k]!==first.state[k]?"change":"retain",pass:out.state[k]===exp[k]&&restored.state[k]===first.state[k]}));
  const forbidden=topic==="natal"&&exp.CONTEXT==="C",expectedUsable=topic==="natal"?(forbidden?[]:sort(reasons.filter(k=>exp[k]==="T"))):topic==="limit"?exp.INTRO_PERIOD_CHANG==="T"?["INTRO_PERIOD_CHANG"]:[]:Object.keys(exp).filter(k=>exp[k]==="T");
  const oldPass=same(out.old,dec.truth)&&same(sort(oldDiff),sort(oldArchive.changed)),restorePass=restored.audit&&same(first.state,restored.state)&&same(first.old,restored.old)&&same(first.usable,restored.usable),adoptionPass=same(sort(out.usable),sort(expectedUsable))&&(!forbidden||out.prohibited&&out.usable.length===0);
  pairs.push({variant:r.variant,action:a,input:dec.input,archivedState:dec.truth,archivedDiff:oldArchive.changed,archivedPass:oldArchive.pass,actualOldDiff:oldDiff,actual:out,expected:exp,fields,restore:{state:restored.state,usable:restored.usable,old:restored.old},checks:{basePass,audit:out.audit,oldPass,restorePass,adoptionPass},pass:basePass&&out.audit&&oldPass&&restorePass&&adoptionPass&&fields.every(x=>x.pass)});
 }
 if(topic==="natal"&&group.endsWith("-ke-sun"))for(const r of archive.records.filter(r=>["conflict","negative"].includes(r.variant.kind)&&r.variant.index===1)){
  const dec=decode(archive,r),out=evaluate(dec.input,topic,m,d),z=out.proof,negative=z.local.FORM_WITNESS.negative.some(x=>x.name==="太阳"&&x.value==="F");
  blocked.push({variant:r.variant,input:dec.input,archivedState:dec.truth,actual:out,negativePreserved:negative,pass:out.audit&&same(out.old,dec.truth)&&dec.truth.CARRIER==="C"&&z.old.carrier===null&&z.carrier.state==="B"&&z.carrier.evaluation==="blocked"&&z.hourEvaluation.state==="B"&&z.localCarrier.state==="T"&&z.local.TL_GENERAL.state==="T"&&negative&&z.usableClaims.length===0&&z.global.candidateCount===0});
 }
 return {topic,permission:m,group,baseline:{input:base.input,archivedState:base.truth,actual:first,pass:basePass},pairs,blocked};
}
export function summarizeReplay(rs){
 const pairs=rs.flatMap(r=>r.pairs),fields=pairs.flatMap(r=>r.fields),blocked=rs.flatMap(r=>r.blocked);
 return {groups:rs.length,pairs:pairs.length,passed:pairs.filter(r=>r.pass).length,oldFrozenPass:pairs.filter(r=>r.checks.oldPass).length,restored:pairs.filter(r=>r.checks.restorePass).length,fields:fields.length,fieldsPassed:fields.filter(x=>x.pass).length,byKind:Object.fromEntries(["change","retain","blocked"].map(k=>[k,{n:fields.filter(x=>x.kind===k).length,passed:fields.filter(x=>x.kind===k&&x.pass).length}])),forbidden:pairs.filter(r=>r.actual.prohibited).length,forbiddenPassed:pairs.filter(r=>r.actual.prohibited&&r.checks.adoptionPass).length,blocked:blocked.length,blockedPassed:blocked.filter(r=>r.pass).length,legacyFailed:pairs.filter(r=>!r.archivedPass).length,legacyFailedRechecked:pairs.filter(r=>!r.archivedPass&&r.pass).length,byTopic:Object.fromEntries(["finance","natal","limit"].map(k=>{const q=rs.filter(r=>r.topic===k).flatMap(r=>r.pairs);return [k,{pairs:q.length,passed:q.filter(r=>r.pass).length}];}))};
}
