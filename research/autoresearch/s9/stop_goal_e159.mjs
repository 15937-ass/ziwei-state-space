// E159 exploratory stopping-goal test. Fixed E157 order, unit cost and finite reply domain.
// Status: E158 conditional-local state and global gate; no event or authority promotion.
// Evidence: named proof fields and scoped receipts, not whole-response hashes.
// Conflicts: observed contradictory pairs and named failing constraint domains, not a causal diagnosis.
// Distinguish actual source IDs from synthetic completion witnesses; both are stored.
// E155 wider-domain verification is a separate dependency; this module alone does not close E159.
import {solveCross,openCross} from './cross_period_e153.mjs';
import {independent} from './stop_e155.mjs';
import {natalExam} from './exam_e152.mjs';
import {referenceNatal} from './score_e152.mjs';
import {localReference,key,reasons,scoped,geometry,consistency} from './conflict_reference_e158.mjs';
import {openConflict} from './conflict_e158.mjs';
import {solve as limitSolve,reference as limitReference,openLimitYear} from './limit_year_e156.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>key(a)===key(b);
const limitNames=["SUN_GENERAL","SUN_NECESSARY","FORM_WITNESS","INTRO_PERIOD_CHANG","UPPER_PERIOD_PATTERN","UPPER_INHERITANCE","BORROW_PERIOD_SCOPE","INTRO_QU_ONLY_SCOPE"];
const valid=x=>typeof x==="string"&&x.trim().length>0;
const legalRow=r=>valid(r.source)&&valid(r.name)&&Number.isInteger(r.site)&&r.site>=0&&r.site<12&&["T","F"].includes(r.value);
const fits=(r,a)=>r.chart===a.chart&&r.layer===a.layer&&r.period===a.period&&r.name===a.name;
const sorted=rows=>rows.slice().sort((a,b)=>key(a).localeCompare(key(b)));
const rowsOf=(i,a)=>sorted(i.rows.filter(r=>fits(r,a)&&legalRow(r)));
const apply=(i,a,rows)=>({...i,rows:i.rows.filter(r=>!fits(r,a)).concat(cp(rows))});
export const financeClean=i=>({...i,rows:i.rows.filter(r=>r.chart===i.chart&&i.anchors[r.layer]?.period===r.period&&legalRow(r)),physical:i.physical.filter(r=>r.chart===i.chart&&r.layer==="P"&&r.period==="fixed"&&legalRow(r))});
const financeState=a=>Object.fromEntries(Object.entries(a.facts).map(([k,v])=>[k,v.state]));
const natalOld=a=>({...Object.fromEntries(reasons.map(k=>[k,a.claims.some(c=>c.id===k)?"T":"U"])),CARRIER:a.carrier?.state??(a.gate==="C"?"C":"U"),HOUR_COMPAT:a.physical?.hours.length?"T":a.physical?"C":"U",CONTEXT:a.gate==="OK"?"T":a.gate==="C"?"C":"U"});
const limitState=a=>({...Object.fromEntries(limitNames.map(k=>[k,a.paths.find(p=>p.id===k)?.state??"X"])),SOURCE_PATTERN:a.paths.find(p=>p.id==="UPPER_INHERITANCE")?.sourcePattern??"U",TEXT_TRANSFER:a.paths.find(p=>p.id==="UPPER_INHERITANCE")?.transferPermission??"U",CONTEXT:a.gate==="OK"?"T":a.gate==="C"?"C":"U"});
const proofDep=d=>({state:d.state??null,site:d.site??null,basis:d.basis??null,expected:d.expected??null,identity:d.physicalId??d.identity??null,rows:sorted(d.rows??[]),physical:d.physical??d.tianji??null,layer:d.layer??null,period:d.period??null,anchor:d.anchor??null,tableCarrier:d.tableCarrier??null,audit:d.audit??null,financeCenter:d.financeCenter??null});
const pairConflicts=rows=>rows.flatMap((r,j)=>rows.slice(j+1).filter(s=>r.chart===s.chart&&r.layer===s.layer&&r.period===s.period&&r.name===s.name&&(r.site===s.site&&r.value!==s.value||r.site!==s.site&&r.value==="T"&&s.value==="T")).map(s=>({kind:r.site===s.site?"same_site_positive_negative":"two_positive_sites",rows:[r,s]})));
export function project(i,topic,m,d,actions,{audit=false}={}){
 const {p,t,e,b,c}=d;let old,status,evidence={},conflicts={},checks=[],answer;
 if(topic==="finance"){
  const table={...t,version:"E051/初39"},s=audit?openCross(i,table,e.flowRows):null,a=s?s.answer:solveCross(i,table,e.flowRows);
  old=financeState(a);status=old;checks.push({name:"scoped independent state",pass:eq(old,independent(financeClean(i),e.flowRows))});
  if(s)checks.push({name:"actual consumer",pass:s.consume(a).audit.pass});
  checks.push({name:"event boundary",pass:a.limits.event==="U"&&a.limits.strength==="U"});
  evidence=Object.fromEntries(Object.entries(a.facts).map(([k,f])=>["basis:"+k,f.deps.map(proofDep)]));
  for(const m of a.marks)conflicts["mark:"+[m.layer,m.period,m.name,m.kind].join(":")]=m.state==="C"?proofDep(m):null;
  for(const [l,x] of Object.entries(a.scoped))for(const [n,v] of Object.entries(x))conflicts["aux:"+l+":"+n]=v.state==="C"?proofDep(v):null;
  answer=a;
 }else if(topic==="natal"){
  const a=natalExam(i,m,t),r=referenceNatal(i,m,p),l=localReference(i,m,p,t);
  old=natalOld(a);status={...Object.fromEntries(reasons.map(k=>[k,l.items[k]?.state??"U"])),CARRIER:a.carrier?.state??"B",HOUR_COMPAT:a.physical?(a.physical.hours.length?"T":"C"):"B",CONTEXT:old.CONTEXT};
  // Usability is separate from conditional local support, especially at zero global layout.
  for(const k of reasons)status["USABLE:"+k]=a.gate==="OK"&&a.claims.some(q=>q.id===k);
  checks.push({name:"old independent positive reasons",pass:eq(a.claims.map(c=>c.id).sort(),r.ids)});
  for(const k of reasons){const v=l.items[k];if(!v)continue;const q={...i,rows:v.rows};
    const formula=natalExam(q,m,t).claims.some(c=>c.id===k),reference=referenceNatal(q,m,p).ids.includes(k);
    checks.push({name:"local positive:"+k,pass:formula===(v.state==="T")&&reference===formula});
    evidence["basis:"+k]={required:v.required,positive:sorted(v.positive),negative:sorted(v.negative),hourCandidates:v.hourCandidates,permission:m,factPeriod:i.anchors.natal.period,appliesPeriod:i.question.period};
  }
  evidence["basis:carrier"]=l.localCarrier;
  const g=geometry(scoped(i),p),con=consistency(i,m,p,t);
  conflicts.layout=g.length?null:{kind:"zero_layout",constraints:scoped(i).filter(r=>r.layer==="P"&&"紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" ").includes(r.name))};
  conflicts.hour=l.hours?.length?null:{kind:"zero_shared_hour",rows:scoped(i).filter(r=>r.layer==="P"&&["文昌","文曲"].includes(r.name))};
  conflicts.carrier=con.carrier==="C"?l.localCarrier:null;
  conflicts.lu=con.lu==="C"?scoped(i).filter(r=>r.name==="禄存"):null;
  if(audit){const z=openConflict(i,m,p,t,b,c),v=z.answer;checks.push({name:"E158 actual consumer",pass:z.consume(v).audit.pass});
    checks.push({name:"E158 local/global separation",pass:eq(Object.fromEntries(reasons.map(k=>[k,v.local[k]?.state??"U"])),Object.fromEntries(reasons.map(k=>[k,status[k]])))&&v.carrier.state===status.CARRIER&&v.hourEvaluation.state===status.HOUR_COMPAT&&eq(v.old.states,old)&&(!g.length?v.usableClaims.length===0:true)});
  }
  answer={a,l};
 }else if(topic==="limit"){
  const s=audit?openLimitYear(i,m,t,p):null,a=s?s.answer:limitSolve(i,m,t),r=limitReference(i,m,p,t);old=limitState(a);status=old;
  checks.push({name:"independent positive reasons",pass:eq(a.claims.map(c=>c.id).sort(),r.ids)});
  if(s)checks.push({name:"actual consumer",pass:s.consume(a).audit.pass});
  checks.push({name:"no event or permission promotion",pass:a.globalConclusion==="U"&&old.TEXT_TRANSFER!=="T"&&old.UPPER_INHERITANCE!=="T"});
  evidence={marks:a.marks,hour:a.hour,claims:a.claims.map(c=>({id:c.id,factPeriod:c.factPeriod,appliesPeriod:c.appliesPeriod,evidence:c.evidence})),paths:a.paths.map(q=>({id:q.id,factPeriod:q.factPeriod,appliesPeriod:q.appliesPeriod,sourcePattern:q.sourcePattern??null,permission:q.transferPermission??null}))};
  conflicts.layout=a.gate==="C"?{kind:"context_or_layout_conflict"}:null;
  conflicts.hour=a.hour&&!a.hour.candidates.length?{kind:"zero_shared_hour",rows:i.rows.filter(r=>r.chart===i.chart&&r.layer==="P"&&r.period==="fixed"&&["文昌","文曲"].includes(r.name)&&legalRow(r))}:null;
  for(const k of ["current","natal"])conflicts["mark:"+k]=a.marks?.[k]?.state==="C"?a.marks[k]:null;
  answer=a;
 }else throw Error("topic");
 const receipts=Object.fromEntries(actions.map(a=>[a.id,rowsOf(i,a)]));
 for(const [k,v] of Object.entries(receipts)){evidence["receipt:"+k]=v;conflicts["pair:"+k]=pairConflicts(v);}
 // The field universe is not allowed to shrink when a mark becomes unobserved.
 return {old,status,evidence,conflicts,checks};
}
export const goals=["state","evidence","conflicts"];
const pref=(o,p)=>Object.fromEntries(Object.entries(o).map(([k,v])=>[p+k,v]));
export const projection=(o,g)=>g==="old"?o.old:g==="state"?o.status:g==="evidence"?{...o.status,...pref(o.evidence,"e:")}:{...o.status,...pref(o.conflicts,"c:")};
export function certificate(input,remaining,domains,calculate,goal){
 const current=projection(calculate(input),goal),worlds=[];
 function enumerate(j,i,choices){if(j===remaining.length){worlds.push({fields:projection(calculate(i),goal),choices});return;}const a=remaining[j];for(let k=0;k<domains[a.id].length;k++)enumerate(j+1,apply(i,a,domains[a.id][k]),[...choices,[a.id,k]]);}
 enumerate(0,input,[]);
 const keys=[...new Set([...Object.keys(current),...worlds.flatMap(w=>Object.keys(w.fields))])].sort(),fields={};
 for(const k of keys){const v=current[k]??null,values=new Map();for(const w of worlds){const x=w.fields[k]??null;if(!values.has(key(x)))values.set(key(x),{value:x,choices:w.choices});}
   const pending=[...values.values()].find(w=>!eq(w.value,v));
   fields[k]={current:v,classes:values.size,pending:!!pending,alternative:pending??null};
 }
 return {fields,leaves:worlds.length,pending:Object.keys(fields).filter(k=>fields[k].pending)};
}
const value=(o,k)=>o[k]??null;
function score(current,truth,cert,goal,policy,paid,budget){
 const a=projection(current,goal),z=projection(truth,goal),keys=[...new Set([...Object.keys(a),...Object.keys(z)])],diff=keys.filter(k=>!eq(value(a,k),value(z,k))),pending=cert.pending;
 return {goal,policy,paid,budget,fields:keys.length,miss:diff.length,unanswered:pending.length,
  falseStable:diff.filter(k=>!pending.includes(k)).length,
  missedC:Object.keys(truth.status).filter(k=>truth.status[k]==="C"&&current.status[k]!=="C").length,
  missedSupport:Object.keys(truth.status).filter(k=>truth.status[k]==="T"&&current.status[k]!=="T").length,
  missedConflictFields:goal==="conflicts"?diff.filter(k=>k.startsWith("c:")&&z[k]!==null&&!(Array.isArray(z[k])&&!z[k].length)).length:0,
  differing:diff};
}
export function runArchive(archive,d){
 const p=archive.pools,first=archive.records[0],topic=first.topic,m=first.permission,group=first.group,actions=p.actions[first.actions],domains=p.domains[first.domains],cache=new Map(),errors=[],out=[],saved=[];
 function calculate(i){const k=key(i);if(!cache.has(k)){const v=project(i,topic,m,d,actions);for(const q of v.checks)if(!q.pass&&errors.length<10)errors.push({stage:"hypothetical/reference",check:q.name,input:i});cache.set(k,v);}return cache.get(k);}
 const actualCache=new Map();
 function verifyActual(i){const k=key(i);if(!actualCache.has(k)){const q=project(i,topic,m,d,actions,{audit:true});for(const x of q.checks)if(!x.pass&&errors.length<10)errors.push({stage:"actual consumer",check:x.name,input:i});actualCache.set(k,q);}return actualCache.get(k);}
 for(const r of archive.records){
  const full=r.traces.find(t=>t.policy==="full"&&t.budget===3),old=r.traces.find(t=>t.policy==="direct"&&t.budget===3),steps=full.steps.map(j=>p.step[j]),inputs=[p.input[r.input]];
  for(const s of steps)inputs.push(apply(inputs.at(-1),s.action,s.returned));
  if(steps.some((s,j)=>s.action.id!==actions[j].id))throw Error("fixed sequence mismatch");
  const observations=inputs.map(verifyActual),truth=observations.at(-1),certs=inputs.map((i,j)=>Object.fromEntries(["old",...goals].map(g=>[g,certificate(i,actions.slice(j),domains,calculate,g)])));
  for(let j=0;j<observations.length;j++){const expected=p.state[j===0?full.initial.state:steps[j-1].after];if(!eq(observations[j].old,expected)&&errors.length<10)errors.push({stage:"historical state",variant:r.variant,step:j,actual:observations[j].old,expected});}
  const stops=Object.fromEntries(["old",...goals].map(g=>[g,certs.findIndex(c=>!c[g].pending.length)]));
  if(stops.old!==old.paid&&errors.length<10)errors.push({stage:"historical stopping",variant:r.variant,actual:stops.old,expected:old.paid});
  const metrics=[];
  for(const g of goals)for(const budget of [1,2,3])for(const policy of ["old","goal","full"]){
   const paid=Math.min(budget,policy==="old"?old.paid:policy==="goal"?stops[g]:steps.length);
   const q=score(observations[paid],truth,certs[paid][g],g,policy,paid,budget);q.internalLeaves=certs.slice(0,paid+1).reduce((n,c)=>n+c[g].leaves,0);metrics.push(q);
  }
  if(old.paid<full.paid){const before=observations[old.paid],after=truth,unpaid=steps.slice(old.paid);
   saved.push({variant:r.variant,unpaid,oldState:before.old,fullOldState:after.old,newState:before.status,fullNewState:after.status,stops,
    evidenceDiff:Object.keys(projection(after,"evidence")).filter(k=>!eq(value(projection(before,"evidence"),k),value(projection(after,"evidence"),k))).map(k=>({field:k,before:value(projection(before,"evidence"),k),after:value(projection(after,"evidence"),k)})),
    alternativeAtOldStop:Object.fromEntries(goals.map(g=>[g,certs[old.paid][g].pending.map(k=>({field:k,...certs[old.paid][g].fields[k]}))]))});
  }
  out.push({variant:r.variant,oldPaid:old.paid,fullPaid:full.paid,stops,returns:steps.map(s=>({action:s.action,returned:s.returned})),status:observations.map(o=>o.status),metrics,certificate:certs.map(c=>Object.fromEntries(Object.entries(c).map(([g,z])=>[g,{leaves:z.leaves,pending:z.pending,fields:z.fields}])))});
 }
 return {topic,m,group,cases:out.length,uniqueEvaluations:cache.size,actualPrefixes:actualCache.size,errors,saved,records:out};
}
export function summarize(groups){
 const rr=groups.flatMap(g=>g.records).flatMap(r=>r.metrics),aggregate=[];
 for(const goal of goals)for(const budget of [1,2,3])for(const policy of ["old","goal","full"]){const a=rr.filter(r=>r.goal===goal&&r.budget===budget&&r.policy===policy);aggregate.push({goal,budget,policy,n:a.length,...Object.fromEntries(["paid","fields","miss","unanswered","falseStable","missedC","missedSupport","missedConflictFields","internalLeaves"].map(k=>[k,a.reduce((s,r)=>s+r[k],0)]))});}
 return {groups:groups.length,cases:groups.reduce((s,g)=>s+g.cases,0),uniqueEvaluations:groups.reduce((s,g)=>s+g.uniqueEvaluations,0),actualPrefixes:groups.reduce((s,g)=>s+g.actualPrefixes,0),errors:groups.flatMap(g=>g.errors.map(e=>({group:g.group,permission:g.m,...e}))),saved:groups.flatMap(g=>g.saved.map(s=>({group:g.group,permission:g.m,...s}))),aggregate};
}
