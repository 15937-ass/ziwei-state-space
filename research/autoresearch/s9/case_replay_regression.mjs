import {same} from './core.mjs';
import {replayVisible} from './case_replay.mjs';
const modes=["typed","mixed","initial_only"];
function rawRow(r){const {block,...x}=r;return x}
function build(f,v){
 let rows=f.rows.filter(r=>!(v.omit??[]).includes(r.name)&&!(v.omitBlock??[]).includes(r.block)).map(r=>{
  const t=(v.retag??[]).find(x=>x.name===r.name&&(!x.originalLayer||x.originalLayer===r.layer));
  if(!t)return {...r};const {name,originalLayer,...change}=t;return {...r,...change};
 });
 if(v.duplicate)rows=[...rows,...rows.map(r=>({...r}))];
 if(v.reverse)rows=rows.reverse();
 const anchors=JSON.parse(JSON.stringify(f.anchors));
 if(v.hideAnchor)delete anchors[v.hideAnchor];
 for(const [k,x] of Object.entries(v.anchorPatch??{}))anchors[k]={...anchors[k],...x};
 return {rows,anchors};
}
function run(f,v,mode,policy,method=f.method){
 const {rows,anchors}=build(f,v),asked=[],trace=[];
 let visible=rows.filter(r=>r.block==="initial").map(rawRow);
 const budget=mode==="initial_only"?0:2;
 for(let i=0;i<=budget;i++){
  const ans=replayVisible({question:f.publicQuestion,method,anchors,rows:visible,asked:[...asked],previous:trace.at(-1)??null,budget,policy,mode:mode==="mixed"?"mixed":"typed"});
  trace.push(ans);
  if(!ans.next)break;
  if(!ans.legal.includes(ans.next)||asked.includes(ans.next))throw Error("illegal observation");
  asked.push(ans.next);
  visible=[...visible,...rows.filter(r=>r.block===ans.next).map(rawRow)];
 }
 return {mode,policy,id:v.id,trace,asked};
}
const final=r=>r.trace.at(-1);
const stats=(r,e,semantic)=>{let correct=0,miss=0,strong=0;for(const k of Object.keys(e)){correct+=Number(final(r).states[k]===e[k]);miss+=Number(e[k]==="T"&&final(r).states[k]!=="T");strong+=Number(e[k]==="U"&&final(r).states[k]==="T")}return {correct,total:Object.keys(e).length,miss,strong,semantic:same(final(r).semantic,semantic)}};
function proofEqual(a,b){return same(a.raw,b.raw)&&same(a.evidence,b.evidence)&&same(a.anchorEvidence,b.anchorEvidence)&&same(a.states,b.states)}
export function scoreReplay(f){
 const runs=[],checks=[];
 const check=(id,pass,detail=null)=>checks.push({id,pass:!!pass,...(detail?{detail}:{})});
 const full=f.frozen.variants[0];
 for(const v of f.frozen.variants)for(const mode of modes)for(const policy of ["complete_current","companion_first"]){
  const r=run(f,v,mode,policy);r.metrics=stats(r,v.final,f.frozen.semantic);runs.push(r);
  check("no unsupported semantics "+v.id+" "+mode+" "+policy,r.trace.every(x=>same(x.semantic,f.frozen.semantic)));
  check("no invented natal root "+v.id+" "+mode+" "+policy,r.trace.every(x=>x.anchorState.natalRoot===null));
  check("budget/legal "+v.id+" "+mode+" "+policy,r.asked.length<=(mode==="initial_only"?0:2)&&new Set(r.asked).size===r.asked.length&&r.trace.every((x,i)=>x.cost===i&&(x.next===null||x.legal.includes(x.next))));
  if(mode==="typed"){
   check("frozen final "+v.id+" "+policy,r.metrics.correct===r.metrics.total,r.metrics);
   check("no old support lost on addition "+v.id+" "+policy,r.trace.every(x=>!x.revision.removed.length));
   check("all supported slots have real evidence "+v.id+" "+policy,r.trace.every(x=>Object.entries(x.states).every(([k,s])=>s!=="T"||x.evidence[k].rows.length>0)));
   if(v.noRoot)check("missing anchor first action "+v.id+" "+policy,r.trace[0].next===f.frozen.noRootNext&&final(r).stop.includes("missing annual anchor"));
  }
 }
 const find=(id,mode="typed",policy="complete_current")=>runs.find(r=>r.id===id&&r.mode===mode&&r.policy===policy);
 const a=find("full"),b=find("full","typed","companion_first");
 check("initial known shared evidence",same(a.trace[0].states,f.frozen.initial),a.trace[0].states);
 check("life complete",same(a.trace[1].states,f.frozen.life),a.trace[1].states);
 check("fortune first",same(b.trace[1].states,f.frozen.afterFortuneState),b.trace[1].states);
 check("both legal before choosing",same(a.trace[0].legal,f.frozen.legalAtInitial));
 check("co-view after current completed",same(a.trace[1].legal,f.frozen.afterLife)&&a.trace[1].next==="fortune");
 check("life check after companion",same(b.trace[1].legal,f.frozen.afterFortune)&&b.trace[1].next==="life");
 check("author sequence compatible but not forced",same(a.asked,f.frozen.orderFromSource)&&!same(b.asked,a.asked)&&a.trace[0].orderStatus.includes("not identified"));
 for(const v of f.frozen.variants)check("same information across policy "+v.id,proofEqual(final(find(v.id)),final(find(v.id,"typed","companion_first"))));
 for(const id of ["duplicate","reverse"])check(id+" whole final evidence",proofEqual(final(a),final(find(id))));
 const hidden=find("hide_life_pair");check("general co-view survives pair concealment",hidden.trace[1].states.life_pair==="U"&&hidden.trace[1].next==="fortune");
 const noMethod=run(f,full,"typed","complete_current",{...f.method,coView:null});
 check("without co-view premise no invented next step",noMethod.trace.length===1&&final(noMethod).next===null&&final(noMethod).stop==="no general co-observation rule");
 // Every proof reference resolves to an actual visible row; no forward-only evidence.
 for(const r of runs)check("proof indices resolve "+r.id+" "+r.mode+" "+r.policy,r.trace.every(t=>Object.values(t.evidence).every(e=>[...e.rows,...Object.values(e.requires).flatMap(x=>[...x.rows,...x.conflicts])].every(i=>Number.isInteger(i)&&i>=0&&i<t.raw.length))));
 const summary=Object.fromEntries(modes.map(m=>{const x=runs.filter(r=>r.mode===m),sum=k=>x.reduce((a,r)=>a+r.metrics[k],0);return [m,{runs:x.length,correct:sum("correct"),total:sum("total"),miss:sum("miss"),strong:sum("strong"),semanticUnknown:x.filter(r=>r.metrics.semantic).length}]}));
 // Complete proof objects are kept in a separate deduplicated snapshot table; trajectory stores indices.
 const snapshots=[],indices=new Map();
 const pack=t=>{const k=JSON.stringify(t);if(!indices.has(k)){indices.set(k,snapshots.length);snapshots.push(t)}return indices.get(k)};
 const packed=runs.map(({trace,...r})=>({...r,trace:trace.map(pack)}));
 const main=a.trace.map(pack),reverse=b.trace.map(pack),without=noMethod.trace.map(pack);
 return {experiment:"E136",input_commit:f.input_commit,summary,checks,runs:packed,snapshots,mainTrace:main,reverseTrace:reverse,noMethod:without,decision:{structuralReplay:"conditional local process only",generalNext:"co-view rule supports fortune query but not unique trigger/order",firstGap:"initial structural package -> general academic performance lacks independent general semantic bridge",secondGap:"paired life signal and fortune structure -> occasion-specific disturbance lacks independent general semantic bridge",outcome:"U",method:"simple direct recompute; no learned or case-specific semantic rule",next:"return to manager; no new experiment authorized"}};
}
