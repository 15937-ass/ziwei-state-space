import {same} from './core.mjs';
import {semanticQuestion,financeQuestion,financeObservation,answerVisible} from './answer.mjs';
const modes=["recompute","cache","paths_rendered","paths","last","pending"];
const sorted=x=>[...new Set(x)].sort();
const sarr=s=>[...s].sort();
const barr=s=>s?s.split(" ").sort():[];
const key=x=>JSON.stringify(x);
function expectedSemantic(paths,f){
 const fwd=paths.filter(x=>f.directions.favorable.includes(x)),back=paths.filter(x=>f.directions.adverse.includes(x));
 return {paths,base:paths.filter(x=>f.directions.base.includes(x)),favorable:fwd,adverse:back,direction:fwd.length&&back.length?"mixed":fwd.length?"favorable_only_observed":back.length?"adverse_only_observed":"U",globalDirection:"U"};
}
function expectedFinance(paths,f){
 return {paths:sorted(["B1",...paths]),general:paths.filter(x=>f.finance.generalPaths.includes(x)),early:paths.filter(x=>f.finance.earlyPaths.includes(x)),selfStart:paths.includes("B2")?["B2"]:[],service:["B1"],lateSpecific:"U",neverAccumulate:"U"};
}
function observed(out){const {scope,...answer}=out.answer;return {paths:out.paths,...answer};}
function expectedChange(prev,now){
 const added=now.paths.filter(x=>!prev.paths.includes(x)),retained=prev.paths.filter(x=>now.paths.includes(x)),removed=prev.paths.filter(x=>!now.paths.includes(x));
 const narrow=prev.direction&&prev.direction!=="U"&&prev.direction!=="mixed"&&now.direction==="mixed";
 return {kind:narrow?"scope_restricted":removed.length?"support_removed":added.length?"new_support":"preserve",added,retained,removed};
}
function revisionFields(out){const {reason,...r}=out.revision;return r;}
function endpointCorrect(got,expected){
 if(!same(observed(got),expected))return false;
 return got.paths.every(x=>got.evidence[x]?.source&&Object.values(got.evidence[x].conditions).every(z=>z.v==="T"));
}
function assess(trace,expected){
 let endpoints=0,pairs=0,overclaim=0,omitted=0,wrongDirection=0,coverage=0,erased=0;const per=[];
 for(let i=0;i<trace.length;i++){
  const o=trace[i],e=expected[i],ok=endpointCorrect(o,e);endpoints+=Number(ok);
  overclaim+=o.paths.filter(x=>!e.paths.includes(x)).length;
  omitted+=e.paths.filter(x=>!o.paths.includes(x)).length;
  coverage+=o.paths.length;
  wrongDirection+=Number(e.direction!==undefined&&o.answer.direction!==e.direction);
  if(i){
   const ex=expectedChange(expected[i-1],e),reasons={scope_restricted:"new opposing path; prior support retained but single observed direction no longer sufficient",support_removed:"support missing",new_support:"additional independent or qualified support",preserve:"no new positive support; unchanged claims"},good=endpointCorrect(trace[i-1],expected[i-1])&&ok&&same(revisionFields(o),ex)&&o.revision.reason===reasons[ex.kind];
   const lost=ex.retained.filter(x=>!o.paths.includes(x)||e.favorable?.includes(x)&&!o.answer.favorable?.includes(x)||e.adverse?.includes(x)&&!o.answer.adverse?.includes(x)||e.general?.includes(x)&&!o.answer.general?.includes(x)||e.early?.includes(x)&&!o.answer.early?.includes(x));
   erased+=lost.length;pairs+=Number(good);per.push({step:i,pass:good,expected:ex,actual:revisionFields(o),lost});
  }
 }
 return {endpoints,totalEndpoints:trace.length,pairs,totalPairs:trace.length-1,overclaim,omitted,wrongDirection,coverage,erased,per};
}
function aggregate(rows,topic,mode){
 const xs=rows.filter(x=>x.topic===topic&&x.mode===mode),sum=k=>xs.reduce((a,x)=>a+x.metrics[k],0);
 return Object.fromEntries(["endpoints","totalEndpoints","pairs","totalPairs","overclaim","omitted","wrongDirection","coverage","erased"].map(k=>[k,sum(k)]));
}
export function scoreAnswer(f,f128,f122,f123){
 const q=semanticQuestion(f128),c=f122.cases.find(x=>x.main==="天梁"&&x.center===5),fq=financeQuestion(f122,f123.metadata,c.center);
 const rows=[],checks=[];
 const check=(id,pass,detail=null)=>checks.push({id,pass,detail});
 function run(topic,id,order,obs,expected){
  for(const mode of modes){
   let prev=null,cache={};const trace=[];
   for(const o of obs){
    const r=answerVisible(topic==="semantic"?q:fq,o,{previous:prev,mode,cache,order,budget:order.length});
    trace.push(r);prev=r;
   }
   rows.push({topic,id,order,mode,expected,trace,metrics:assess(trace,expected)});
  }
 }
 for(const [id,forward,reverse] of f.semanticExpected){
  const p=f128.probes.find(x=>x.id===id);
  for(const [oi,order] of f.orders.entries()){
   const obs=Array.from({length:4},(_,n)=>order.slice(0,n).map(k=>({key:k,value:p[k],source:"E128 given category "+k})));
   const expected=(oi===0?forward:reverse).map(s=>expectedSemantic(sarr(s),f));
   run("semantic",id,order,obs,expected);
  }
 }
 for(const variant of f.finance.variants)for(const [oi,order] of f.finance.orders.entries()){
  const visibleRows=c.rows.filter(([name])=>!variant.mask.includes(name)).map(([name,site])=>({name,site,source:"E122-natal",layer:"N",period:"N",value:"T"}));
  const obs=Array.from({length:3},(_,i)=>{
   const keys=order.slice(0,i),names=["天梁",...(keys.includes("opposite_tiantong")?["天同"]:[]),...(keys.includes("same_horse")?["天马"]:[])];
   return financeObservation(fq,visibleRows.filter(r=>names.includes(r.name)),keys);
  });
  run("finance",variant.id,order,obs,variant.expected[oi].map(s=>expectedFinance(barr(s),f)));
 }
 const best=rows.filter(x=>x.mode==="recompute");
 for(const r of best){
  const cached=rows.find(x=>x.topic===r.topic&&x.id===r.id&&same(x.order,r.order)&&x.mode==="cache");
  check("same cache vs recompute "+r.topic+" "+r.id+" "+r.order.join(","),same(r.trace,cached.trace));
  check("manual contract "+r.topic+" "+r.id+" "+r.order.join(","),r.metrics.pairs===r.metrics.totalPairs&&r.metrics.endpoints===r.metrics.totalEndpoints,r.metrics);
  check("no out of scope "+r.topic+" "+r.id+" "+r.order.join(","),r.trace.every(o=>o.answer.globalDirection==="U"||(o.answer.lateSpecific==="U"&&o.answer.neverAccumulate==="U")));
  check("legal next and budget "+r.topic+" "+r.id+" "+r.order.join(","),r.trace.every((o,i)=>o.cost===i&&o.next===(r.order[i]??null)&&((i===r.order.length)===!!o.stop)));
 }
 const orderPairs=[];
 for(const topic of ["semantic","finance"]){
  const a=best.filter(x=>x.topic===topic);
  for(const id of sorted(a.map(x=>x.id))){
   const rs=a.filter(x=>x.id===id),x=rs[0].trace.at(-1),y=rs[1].trace.at(-1);
   const pass=same(observed(x),observed(y))&&same(x.evidence,y.evidence)&&same(x.status,y.status);
   orderPairs.push({topic,id,pass});check("same final evidence "+topic+" "+id,pass);
  }
 }
 const witnesses=f.scopeWitnesses.map(w=>{
  const t=best.find(r=>r.topic==="semantic"&&r.id===w.probe&&same(r.order,f.orders[w.order])).trace;
  const a=t[w.from],b=t[w.to],pass=a.answer.direction===w.old&&b.answer.direction===w.new&&same(b.revision.added,sorted(w.added))&&same(b.revision.retained,sorted(w.retain))&&!b.revision.removed.length;
  check("scope restriction "+w.probe+" "+w.order,pass);return {...w,pass,before:a,after:b};
 });
 const preserve=best.find(r=>r.topic==="finance"&&r.id==="both_visible"&&same(r.order,f.finance.orders[0])).trace;
 check("general retained on adding bounded early evidence",same(preserve[0].answer.general,["B3"])&&same(preserve[1].answer.general,["B3"])&&same(preserve[1].answer.early,["B2"])&&preserve[1].revision.kind==="new_support");
 const p=f128.probes.find(x=>x.id==="dark_harmony_moon"),records=f.actions??["C","S","M"];
 const rr=records.map(k=>({key:k,value:p[k],source:"E128 given category "+k}));
 // Test a real duplicate and reverse in the input before evaluation; source duplicates do not change support or evidence.
 const d=answerVisible(q,[...rr,...rr.map(r=>({...r}))]),b=answerVisible(q,rr);
 check("duplicate support scope and provenance",same(observed(d),observed(b))&&d.cost===b.cost&&same(d.evidence,b.evidence));
 const rev=answerVisible(q,[...rr].reverse());
 check("reordered records scope and provenance",same(observed(rev),observed(b))&&same(rev.evidence,b.evidence));
 const independent=answerVisible(q,[...rr,{...rr[0],source:"distinct-source"}]);
 check("distinct provenance retained but not double-counted as a path",same(observed(independent),observed(b))&&independent.evidence.D.conditions["C=dark"].evidence.length===2);
 for(const r of best){
  const rendered=rows.find(x=>x.topic===r.topic&&x.id===r.id&&same(x.order,r.order)&&x.mode==="paths_rendered");
  check("path listing plus identical renderer equals direct "+r.topic+" "+r.id+" "+r.order.join(","),same(r.trace,rendered.trace));
  check("only additive path evidence "+r.topic+" "+r.id+" "+r.order.join(","),r.trace.every(o=>o.revision.removed.length===0));
 }
 for(const id of ["dark_harmony_moon","dark_isolated_goodmoon"]){
  const z=best.filter(r=>r.topic==="semantic"&&r.id===id);
  check("both directions retained "+id,z.every(r=>r.trace.at(-1).answer.direction==="mixed"&&r.trace.at(-1).answer.favorable.length&&r.trace.at(-1).answer.adverse.length&&r.trace.at(-1).answer.globalDirection==="U"));
 }
 const summary=Object.fromEntries(["semantic","finance"].map(topic=>[topic,Object.fromEntries(modes.map(m=>[m,aggregate(rows,topic,m)]))]));
 return {experiment:"E135",summary,rows,checks,orderPairs,witnesses,preserve:{before:preserve[0],after:preserve[1]},decision:{method:"recompute",reason:"affected path cache provides no answer gain; preserve simple recomputation",trueSemanticNarrowing:"not_identifiable",scopeRestriction:"single observed direction to mixed; no globally valid earlier directional assertion was established",finance:"B2 adds a time-bound independent path; not a withdrawal",independentGroups:"one conservative author group, two source passage groups"}};
}
