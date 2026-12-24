import {judge,inspect,same} from './core.mjs';
import {makeSpecs} from './adapters.mjs';
const sort=a=>[...new Set(a)].sort();
const alph={C:["bright","dark"],S:["harmonious","isolated"],M:["fallen_ji","auspicious"]};
const source128="中州派深造讲义上册，印刷52，PDF27";
export function semanticQuestion(f){
 const rules=f.rules.map(r=>({id:r.id,source:source128,requires:Object.entries(r.requires).map(([a,v])=>a+"="+v),claims:[r.claim]}));
 // Source-derived path roles; no answer, probe identifier, or future observation.
 return {topic:"semantic",rules,targets:rules.flatMap(r=>r.claims),actions:[...f.actions],
 slots:{base:["B","D"],favorable:["R","S","A"],adverse:["T","M"]}};
}
export function financeQuestion(f,metadata,center){
 const rules=f.rules.filter(r=>["B1","B2","B3","B4"].includes(r.id)).map(r=>({...r,claims:[...r.claims,...(r.id==="B2"?["early_middle_difficulty"]:[])]}));
 const general=metadata.filter(m=>m.claim==="hard_accumulation"&&m.time==="unspecified").map(m=>m.path);
 const early=metadata.filter(m=>m.claim==="hard_accumulation"&&m.time==="early_middle").map(m=>m.path);
 return {topic:"finance",rules,targets:sort(rules.flatMap(r=>r.claims)),actions:["opposite_tiantong","same_horse"],model:makeSpecs("finance",center,"single_auspicious"),slots:{general,early,selfStart:["B2"],service:["B1"]},sourceMetadata:metadata.filter(m=>general.includes(m.path)||early.includes(m.path))};
}
function visibleRecords(records,question){
 const seen=new Set(records.map(r=>r.key));
 if(records.some(r=>!question.actions.includes(r.key)))throw Error("unknown observation");
 if(question.topic==="semantic"){
  const facts={};
  for(const [key,values] of Object.entries(alph)){
   const rs=[...new Map(records.filter(r=>r.key===key&&r.value!=="U").map(r=>[JSON.stringify([r.key,r.value,r.source]),{key:r.key,value:r.value,source:r.source}])).entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([,r])=>r),vals=sort(rs.map(r=>r.value));
   if(vals.some(x=>!values.includes(x))||vals.length>1)throw Error("invalid or conflicting categorical observation");
   for(const v of values)facts[key+"="+v]={v:vals.length?vals[0]===v?"T":"F":"U",evidence:rs.map(r=>({key:r.key,value:r.value,source:r.source})),basis:"upstream supplied category, not independently derived"};
  }
  return {facts,seen:[...seen]};
 }
 throw Error("use financeObservation");
}
export function financeObservation(question,raw,visible){
 // raw rows may be supplied only after they become visible. Missing records are open world.
 const {model}=question,seen=new Set(visible),facts={};
 for(const key of Object.keys(model.specs)){
  if(model.base.includes(key)||seen.has(key))facts[key]=inspect(raw,model.scope,model.specs[key],[]);
  else facts[key]={v:"U",evidence:[],basis:"unobserved"};
 }
 return {facts,seen:[...seen]};
}
function pathStates(q,obs,cache){
 if(!cache)return judge(q.rules,obs.facts,q.targets).status;
 const status={};
 for(const r of q.rules){
  const key=JSON.stringify(r.requires.map(k=>obs.facts[k]?.v??"U"));
  if(cache[r.id]?.key!==key)cache[r.id]={key,v:judge([r],obs.facts,r.claims).status[r.id]};
  status[r.id]=cache[r.id].v;
 }
 return status;
}
function collect(q,obs,status){
 const paths=sort(Object.keys(status).filter(k=>status[k]==="T"));
 const evidence=Object.fromEntries(q.rules.filter(r=>paths.includes(r.id)).map(r=>[r.id,{source:r.source,conditions:Object.fromEntries(r.requires.map(k=>[k,obs.facts[k]??{v:"U"}]))}]));
 return {paths,evidence};
}
function subset(paths,ids){return paths.filter(x=>ids.includes(x));}
function scoped(q,paths,mode,previous,added){
 const s=q.slots;
 if(q.topic==="semantic"){
  let f=subset(paths,s.favorable),a=subset(paths,s.adverse);
  if(mode==="last"&&f.length&&a.length){
   const last=added.filter(x=>s.favorable.includes(x)||s.adverse.includes(x)).at(-1);
   const choose=last??(previous?.direction==="adverse_only_observed"?a.at(-1):f.at(-1));
   if(s.favorable.includes(choose))a=[];else f=[];
  }
  const direction=f.length&&a.length?"mixed":f.length?"favorable_only_observed":a.length?"adverse_only_observed":"U";
  return {base:subset(paths,s.base),favorable:f,adverse:a,direction:mode==="paths"?"U":direction,globalDirection:"U",scope:"original-natal textual paths only; not a real-person judgment"};
 }
 let general=subset(paths,s.general),early=subset(paths,s.early);
 if(mode==="last"&&general.length&&early.length){
  const last=added.filter(x=>s.general.includes(x)||s.early.includes(x)).at(-1);
  const choose=last??(previous?.early?.length?early.at(-1):general.at(-1));
  if(s.early.includes(choose))general=[];else early=[];
 }
 return {general,early,selfStart:subset(paths,s.selfStart),service:subset(paths,s.service),lateSpecific:"U",neverAccumulate:"U",scope:"natal financial tendency; not a dated event or lifetime assertion"};
}
function revision(previous,answer,paths){
 const prior=previous?.paths??[],added=paths.filter(x=>!prior.includes(x)),retained=prior.filter(x=>paths.includes(x)),removed=prior.filter(x=>!paths.includes(x));
 const priorDirection=previous?.answer.direction;
 const restrict=priorDirection&&priorDirection!=="U"&&priorDirection!=="mixed"&&answer.direction==="mixed";
 const kind=restrict?"scope_restricted":removed.length?"support_removed":added.length?"new_support":"preserve";
 return {kind,added,retained,removed,reason:restrict?"new opposing path; prior support retained but single observed direction no longer sufficient":removed.length?"support missing":added.length?"additional independent or qualified support":"no new positive support; unchanged claims"};
}
/** Main callable: current observations only; optional previous answer used solely to explain changes. */
export function answerVisible(question,observation,{previous=null,budget=question.actions.length,order=question.actions,mode="recompute",cache=null}={}){
 const obs=Array.isArray(observation)?visibleRecords(observation,question):observation;
 const status=pathStates(question,obs,mode==="cache"?cache:null),got=collect(question,obs,status); // paths_rendered is the stateless path baseline plus the identical renderer
 const paths=mode==="pending"?[]:got.paths,added=paths.filter(x=>!(previous?.paths??[]).includes(x));
 const answer=scoped(question,paths,mode,previous?.answer,added);
 const legal=order.filter(x=>!obs.seen.includes(x)),next=obs.seen.length<budget?legal[0]??null:null;
 return {paths,answer,evidence:Object.fromEntries(paths.map(x=>[x,got.evidence[x]])),status,revision:revision(previous,answer,paths),next,stop:next?null:obs.seen.length>=budget?"budget exhausted; retain unresolved scope":"no remaining observations; retain unresolved scope",cost:obs.seen.length};
}
