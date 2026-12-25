// E163: integration of frozen domain engines, no new semantic clause.
import {actions as oldActions,domains as oldDomains,apply as oldApply} from './stop_e155.mjs';
import {buildInput} from './cross_period_e153.mjs';
import {project} from './stop_goal_e159.mjs';
import {solve as switchSolve,openSwitch} from './question_switch_e162.mjs';
import {openConflict} from './conflict_e158.mjs';
import {key} from './natal_ke_e161.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>key(a)===key(b),uniq=a=>[...new Map(a.map(x=>[key(x),x])).values()],sort=a=>a.slice().sort((x,y)=>key(x).localeCompare(key(y))),mod=x=>(x+12)%12;
const own=(i,r)=>r.chart===i.chart&&r.source&&["T","F"].includes(r.value)&&Number.isInteger(r.site)&&r.site>=0&&r.site<12;
const by=Object.fromEntries(oldActions.map(a=>[a.id,a]));
const financeIds=["N_CHANG_KE","D_CHANG_JI","D_QU_KE","SAME_CHANG_CROSS_PERIOD","D_OPPOSITE","N_CLIP_D_JI","Y_QU_JI","Y_FLOW_COLOCATION"];
const qFinance={all:financeIds,clip:["N_CLIP_D_JI"],flow:["Y_FLOW_COLOCATION"]};
const qExam={reputation:["R177_BASE","R177_SUN","R177_TONG"],competition:["C221_CURRENT","C221_ORIGINAL_SEEN","I109_COMP"],exam:["I109_EXAM"]};
const clean=i=>({...i,rows:sort(uniq(i.rows)),...(i.physical?{physical:sort(uniq(i.physical))}:{})});
const evidenceRows=(i,fn)=>sort(uniq(i.rows.filter(r=>own(i,r)&&fn(r))));
const cq=r=>r.layer==="P"&&r.period==="fixed"&&["文昌","文曲"].includes(r.name)||["N","D","Y"].includes(r.layer)&&/^(文昌|文曲)化[禄权科忌]$/.test(r.name);
const ke=(i,r)=>r.layer==="N"&&r.period===i.anchors.natal.period&&r.name==="太阳化科";
function financeFields(i,goal,d){
 const q=project(clean(i),"finance",i.permission,d,oldActions.filter(a=>["Nsheep","Yflow"].includes(a.id)).map(a=>({...a,chart:i.chart,period:i.anchors[a.layer].period})),{audit:true});
 if(q.checks.some(x=>!x.pass))throw Error("E159/E153 reference or actual consumer");
 const ids=qFinance[goal],out={event:"U",strength:"U",authority:"bounded structural facts only"};
 for(const id of ids){out["state:"+id]=q.status[id];out["basis:"+id]=q.evidence["basis:"+id];out["usable:"+id]=q.status[id]==="T";}
 const want=goal==="all"?["Nsheep","Yflow"]:goal==="clip"?["Nsheep"]:["Yflow"];
 for(const a of want){out["receipt:"+a]=q.evidence["receipt:"+a];out["conflict:"+a]=q.conflicts["pair:"+a];}
 // Include a scope-stamped local conflict, not only explicit contradictory pairs.
 if(want.includes("Nsheep"))out["constraint:Nsheep"]=q.conflicts["aux:N:擎羊"]??null;
 if(want.includes("Yflow"))out["constraint:Yflow"]=q.conflicts["aux:Y:流昌"]??null;
 return out;
}
function examFields(i,goal,d){
 const x=openSwitch(clean(i),goal,d.p,d.t),a=x.answer;
 if(!x.consume(a).pass)throw Error("E162 actual consumer");
 if(a.gate==="OK"&&!eq(a.policies.direct,a.policies.typed))throw Error("E162 direct/typed mismatch");
 const out={gate:a.gate,event:"U",authority:"upper213-214 cross-period transfer U; no event",next:a.next};
 for(const id of qExam[goal]){
  const c=a.claims.find(r=>r.id===id)??null,u=a.conditional.find(r=>r.id===id)??null,not=a.notLicensed.find(r=>r.id===id)??null;
  out["state:"+id]=c?"T":u?"U":not?.state??"B";
  out["claim:"+id]=c;out["conditional:"+id]=u;out["usable:"+id]=!!c;
 }
 if(goal==="reputation"){out["receipt:solarKe"]=evidenceRows(i,r=>ke(i,r));out["constraint:solarKe"]=a.markReceipts?.source?.state==="C"?a.markReceipts.source:null;}
 else {out["receipt:ChangQu"]=evidenceRows(i,r=>cq(r)&&(r.layer==="P"||i.anchors[{N:"natal",D:"decade",Y:"annual"}[r.layer]]?.period===r.period));out["constraint:ChangQu"]=a.facts?.intro==="C"?{state:"C",rows:out["receipt:ChangQu"]}:null;}
 return out;
}
function buildFinance(raw,archive,d){
 const r=archive.records.find(r=>r.label==="complete"),all=r.returns.reduce((i,[id,v])=>oldApply(i,by[id],v),buildInput(raw,"Y","observed",d.p,[]));
 const as=["Nsheep","Yflow"].map(id=>({id,apply:(i,v)=>oldApply(i,by[id],v),values:oldDomains(all,by[id])}));
 const initial=as.reduce((i,a)=>a.apply(i,[]),all);
 return {initial:clean(initial),actions:as,goals:Object.keys(qFinance),calc:(i,g)=>financeFields(i,g,d),direct:g=>g==="clip"?["Nsheep"]:g==="flow"?["Yflow"]:["Nsheep","Yflow"]};
}
export function decode(g,r){
 const x=r.input,p=g.pools;return {chart:x.chart,question:cp(p.questions[x.question]),anchors:cp(p.anchors[x.anchors]),rows:x.rows.map(j=>cp(p.rows[j])),empty:cp(p.empty[x.empty]),borrow:cp(p.borrow[x.borrow]),...(x.dayNight===null?{}:{dayNight:cp(p.dayNight[x.dayNight])}),...cp(x.other)};
}
function buildExam(g,d){
 // Fixed public legal cohort. Hour 1 and hour 0 are both allowable conditional
 // completions of the same shared-hour-hidden observation. No stored answer enters.
 const seed=h=>decode(g,g.runs.find(r=>r.layer==="Y"&&r.root===3&&r.cycle===3&&r.h===h)),s=seed(1),alt=seed(0);
 const remove=(i,fn,rows)=>clean({...i,rows:i.rows.filter(r=>!fn(i,r)).concat(cp(rows))});
 const p=evidenceRows(s,r=>ke(s,r))[0],kneg={...p,value:"F",source:"scoped synthetic control"},kout={...kneg,site:mod(p.site+2)};
 const cv=evidenceRows(s,cq),av=evidenceRows(alt,cq),c=cv.find(r=>r.name==="文昌"&&r.layer==="P"),neg={...c,value:"F",source:"scoped synthetic control"},out={...neg,site:mod(c.site+2)};
 const actions=[{id:"solarKe",values:[[],[p],[kneg],[p,kneg],[kout],[p,kout]],apply:(i,v)=>remove(i,ke,v)},{id:"ChangQu",values:[[],cv,av,cv.concat(neg),cv.concat(out)],apply:(i,v)=>remove(i,(_,r)=>cq(r),v)}];
 return {initial:actions.reduce((i,a)=>a.apply(i,[]),s),actions,goals:Object.keys(qExam),calc:(i,g)=>examFields(i,g,d),direct:g=>g==="reputation"?["solarKe"]:["ChangQu"]};
}
// This generic layer receives only visible input, allowed action IDs/return domains,
// and the current question's field evaluator. No source/answer IDs, hidden scenario,
// archived terminal state, or future observations are arguments.
function completions(i,remaining,calc){
 const worlds=[];function rec(j,x,choices){if(j===remaining.length){worlds.push({fields:calc(x),choices});return;}const a=remaining[j];for(let v=0;v<a.values.length;v++)rec(j+1,a.apply(x,a.values[v]),choices.concat([[a.id,v]]));}rec(0,i,[]);return worlds;
}
const val=(o,k)=>o[k]??null,delta=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>!eq(val(a,k),val(b,k))).sort();
function certify(i,remaining,calc){
 const current=calc(i),worlds=completions(i,remaining,calc),pending={},keys=[...new Set([...Object.keys(current),...worlds.flatMap(x=>Object.keys(x.fields))])].sort();
 for(const k of keys){const w=worlds.find(x=>!eq(val(x.fields,k),val(current,k)));if(w)pending[k]={choices:w.choices,value:val(w.fields,k)};}
 // Influence is determined by holding all other actions fixed; a witness may
 // contain unrelated choices, so its choice list is not itself a dependency.
 const influence=remaining.filter(a=>{const groups=new Map();for(const w of worlds){const k=key(w.choices.filter(([id])=>id!==a.id)),old=groups.get(k);if(old&&!eq(old,w.fields))return true;groups.set(k,w.fields);}return false;}).map(a=>a.id);
 return {current,pending,leaves:worlds.length,influence};
}
const stateKey=k=>k.startsWith("state:"),conflictKey=k=>k.startsWith("conflict:")||k.startsWith("constraint:");
function directPending(fields,remaining,depends){
 const pending=remaining.filter(a=>depends.includes(a.id)).map(a=>a.id);
 return Object.keys(fields).filter(k=>pending.some(id=>{
  if(id==="Nsheep")return k.includes("N_CLIP_D_JI")||k.endsWith(":Nsheep");
  if(id==="Yflow")return k.includes("Y_FLOW_COLOCATION")||k.endsWith(":Yflow");
  if(id==="solarKe")return k==="next"||k.includes("R177_")||k.endsWith(":solarKe");
  if(id==="ChangQu")return k==="next"||k.includes("I109_")||k.endsWith(":ChangQu");
  return false;
 }));
}
function play(spec,goal,budget,policy,ask,calc){
 let i=cp(spec.initial),remaining=spec.actions.slice(),paid=[],steps=[],last,prev=null,leaves=0;
 const deps=policy==="direct"?spec.direct(goal):null;
 while(true){
  const f=calc(i),cert=policy==="common"?certify(i,remaining,calc):null;
  if(cert)leaves+=cert.leaves;
  const pending=cert?Object.keys(cert.pending):directPending(f,remaining,deps);
  const changed=prev?delta(prev,f):[],withdraw=prev?Object.keys(prev).filter(k=>k.startsWith("usable:")&&prev[k]===true&&f[k]!==true):[],retain=prev?Object.keys(prev).filter(k=>k.startsWith("usable:")&&prev[k]===true&&f[k]===true):[];
  // A change in the actual evidence can alter some requested field only if an allowed
  // completion disagrees. Keep fixed order among actions; no learned ranking.
  const action=cert?(pending.length?remaining.find(a=>cert.influence.includes(a.id)):null):remaining.find(a=>deps.includes(a.id));
  last={fields:f,pending,certificate:cert?.pending??null,influence:cert?.influence??null,changed,withdraw,retain,paid:paid.length,next:action?.id??null,stop:!pending.length?"bounded":"budget_or_pending"};
  steps.push(last);if(!action||paid.length>=budget||!pending.length)break;
  const v=ask(action.id);if(!action.values.some(x=>eq(x,v)))throw Error("observer outside finite return domain");
  paid.push([action.id,cp(v)]);prev=f;i=action.apply(i,v);remaining=remaining.filter(a=>a.id!==action.id);
 }
 return {paid,steps,terminal:last,leaves,visible:i};
}
function metrics(r,truth){
 const f=r.terminal.fields,d=delta(f,truth),pending=r.terminal.pending,stable=k=>!pending.includes(k);
 return {paid:r.paid.length,miss:d.length,missState:d.filter(stateKey).length,missConflict:d.filter(k=>(conflictKey(k)&&truth[k]!==null&&(!Array.isArray(truth[k])||truth[k].length))||(stateKey(k)&&truth[k]==="C")).length,falseStable:d.filter(stable).length,strongWrong:Object.keys(f).filter(k=>k.startsWith("usable:")&&f[k]===true&&truth[k]!==true&&stable(k)).length,omittedUsable:Object.keys(truth).filter(k=>k.startsWith("usable:")&&truth[k]===true&&f[k]!==true).length,pending:pending.length,leaves:r.leaves};
}
function runFamily(spec){
 const runs=[],checks=[],cache=new Map(),truths=[],tracePool=[],traceIndex=new Map(),put=x=>{const k=key(x);if(!traceIndex.has(k)){traceIndex.set(k,tracePool.length);tracePool.push(x);}return traceIndex.get(k);};
 const check=(name,pass,detail)=>checks.push({name,pass:!!pass,...(!pass?{detail}:{})});
 const ids=spec.actions.map(a=>a.id),choices=spec.actions[0].values.flatMap((_,i)=>spec.actions[1].values.map((_,j)=>[i,j]));
 for(const goal of spec.goals){
  const calc=i=>{const k=key([goal,clean(i)]);if(!cache.has(k))cache.set(k,spec.calc(i,goal));return cache.get(k);};
  for(const ix of choices){
   const hidden=spec.actions.reduce((i,a,j)=>a.apply(i,a.values[ix[j]]),spec.initial),truth=spec.calc(hidden,goal);
   const truthId=put(truth);truths.push({goal,ix,truth:truthId});
   for(const budget of [0,1,2]){
    const ask=id=>spec.actions.find(a=>a.id===id).values[ix[ids.indexOf(id)]];
    const pair=["direct","common"].map(policy=>play(spec,goal,budget,policy,ask,calc));
    const ms=pair.map(r=>metrics(r,truth));
    check("admission/stability "+[goal,...ix,budget],pair.every(r=>r.terminal.fields.event==="U")&&ms.every(m=>m.falseStable===0&&m.strongWrong===0),ms);
    check("full budget equality "+[goal,...ix,budget],budget!==2||ms.every(m=>m.miss===0),{ms,diff:pair.map(r=>delta(r.terminal.fields,truth))});
    const firstDifference=pair[0].paid.findIndex((r,j)=>!eq(r,pair[1].paid[j]));
    runs.push({goal,ix,budget,truth:truthId,metrics:{direct:ms[0],common:ms[1]},firstDifference:firstDifference<0&&pair[0].paid.length!==pair[1].paid.length?Math.min(pair[0].paid.length,pair[1].paid.length):firstDifference,trace:pair.map(put)});
   }
  }
 }
 return {initial:spec.initial,domains:spec.actions.map(a=>({id:a.id,values:a.values})),runs,truths,tracePool,checks,uniqueEvaluations:cache.size};
}
export function primary(raw,archive,exam,d){
 const f=buildFinance(raw,archive,d),e=buildExam(exam,d),finance=runFamily(f),examination=runFamily(e);
 return {finance,examination};
}
export function controls(raw,archive,exam,d,zero){
 const f=buildFinance(raw,archive,d),e=buildExam(exam,d),out=[],test=(name,pass,detail)=>out.push({name,pass:!!pass,detail});
 const full=s=>s.actions.reduce((i,a)=>a.apply(i,a.values[1]),s.initial);
 for(const [name,s] of [["finance",f],["exam",e]]){
  const i=full(s);
  for(const g of s.goals){
   const a=s.calc(i,g),dup={...i,rows:i.rows.concat(cp(i.rows)).reverse()},alien={...i,rows:i.rows.concat(i.rows.slice(0,1).map(r=>({...r,chart:"foreign",value:"F"})))};
   test(name+" exact same-source duplicates "+g,eq(a,s.calc(dup,g)),{before:a,after:s.calc(dup,g)});
   test(name+" foreign row "+g,eq(a,s.calc(alien,g)),{before:a,after:s.calc(alien,g)});
  }
 }
 const i=full(e),x=openSwitch(i,"exam",d.p,d.t),a=x.answer;
 for(const [name,edit] of [["wrong clause source",q=>q.claims[0].source="上177"],["wrong applicability period",q=>q.claims[0].scopeReceipt.appliesPeriod="N1"],["invent event",q=>q.event="T"],["source swap topic",q=>q.claims[0].topic="reputation"],["invent upper transfer",q=>q.claims.push({...q.claims[0],id:"UPPER_PERIOD_PATTERN",source:"上214"})]]){
  const b=cp(a);edit(b);test("consumer "+name,!eq(a,b)&&!x.consume(b).pass,{before:a.claims,after:b.claims,gate:b.event});
 }
 const absent=cp(i);delete absent.anchors.annual;const no= switchSolve(absent,"exam",d.p,d.t);test("remove current time edge",no.gate==="U"&&!no.claims.length,{gate:no.gate,claims:no.claims});
 const j=cp(i);j.rows.push({...j.rows.find(r=>r.name==="太阳"&&r.layer==="P"),value:"F",source:"same-site negative"});const con=switchSolve(j,"exam",d.p,d.t);test("zero layout no exam license",con.gate==="C"&&!con.claims.length,{gate:con.gate,claims:con.claims});
 // Frozen E158 independent local evidence vs global gate. Do not feed its answer to either policy.
 const z=openConflict(zero.input,zero.permission,d.p,d.t,d.b,d.c),v=z.answer;
 test("E158 zero layout blocked but local evidence retained",z.consume(v).audit.pass&&v.global.gate==="C"&&v.global.candidateCount===0&&v.carrier.state==="B"&&v.usableClaims.length===0&&v.local.TL_GENERAL?.state==="T",{gate:v.global.gate,local:v.local.TL_GENERAL,carrier:v.carrier,usable:v.usableClaims});
 return out;
}

export function auditTrace(spec,goal,budget,policy,trace){
 try{
  let used=0;const calc=i=>spec.calc(i,goal),ask=id=>{const r=trace.paid[used++];if(!r||r[0]!==id)throw Error("unavailable paid reply");return r[1];};
  const actual=play(spec,goal,budget,policy,ask,calc);
  return {pass:used===trace.paid.length&&eq(actual,trace)&&actual.terminal.fields.event==="U"};
 }catch(e){return {pass:false,error:String(e)};}
}
export function traceControls(raw,archive,exam,d){
 const specs=[["finance",buildFinance(raw,archive,d),"all"],["exam",buildExam(exam,d),"exam"]],records=[];
 for(const [family,s,goal] of specs){
  const calc=i=>s.calc(i,goal),trace=play(s,goal,2,"common",id=>s.actions.find(a=>a.id===id).values[1],calc);
  const genuine=auditTrace(s,goal,2,"common",trace).pass;
  const edits=[["invent event",z=>z.terminal.fields.event="T"],["strip pending at prefix",z=>z.steps[0].pending=[]],["unpaid evidence",z=>z.paid.pop()],["swap observation scope",z=>z.paid[0][0]="foreign"],["alter receipt",z=>{const k=Object.keys(z.terminal.fields).find(x=>x.startsWith("receipt:"));z.terminal.fields[k]=[];}]];
  for(const [name,edit] of edits){const z=cp(trace);edit(z);records.push({family,name,genuine,pass:!eq(z,trace)&&!auditTrace(s,goal,2,"common",z).pass});}
 }
 return records;
}
