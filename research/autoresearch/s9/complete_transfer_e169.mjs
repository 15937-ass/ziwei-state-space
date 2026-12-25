// E169: same scoped observation session, separate source-specific reasoners.
import {openCross} from './cross_period_e153.mjs';
import {inspect,choose,receipt} from './physical_query_e164.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),check=(v,s)=>{if(!v)throw Error(s)},mod=x=>(x+12)%12,area=r=>[r,mod(r+4),mod(r+6),mod(r+8)];
const F=["D_CHANG_JI","D_OPPOSITE","Y_QU_JI","Y_FLOW_COLOCATION"];
const dedup=x=>[...new Map(x.map(a=>[JSON.stringify(a),a])).values()];
const canonical=x=>dedup(x).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
const key=(chart,a)=>JSON.stringify([chart,a.type,a.layer,a.period,a.site,a.appliesLayer??null,a.appliesPeriod??null]);
const oldKey=(chart,a)=>JSON.stringify([chart,a.type,a.site]);
// Direct cache and shared observation API implement the same exact-key policy.
// No more complex selector is proposed; cold is the per-question re-open comparator.
export function session(chart,store,observer,legacy=false){
 const trace=[];let paid=0;
 return {trace,get paid(){return paid;},get(a){
  const k=(legacy?oldKey:key)(chart,a);let hit=store.has(k),v=store.get(k);
  if(!hit){v={key:key(chart,a),payload:observer(a)};store.set(k,v);paid++;}
  const accepted=v.key===key(chart,a);trace.push({action:a,hit,accepted,returned:accepted?cp(v.payload):null});
  return accepted?cp(v.payload):null;
 }};
}
function rawA(raw){return {chart:raw.chart,anchors:Object.fromEntries(Object.values(raw.anchors).map(a=>[a.layer,a])),physical:Object.values(raw.cells).flatMap(c=>c.rows).map(({chart,layer,period,name,site,value,source})=>({chart,layer,period,name,site,value,source})),rows:raw.overlays.map(cp)};}
function releasedA(full,phase){return {chart:full.chart,anchors:Object.fromEntries(Object.entries(full.anchors).filter(([l])=>"NDY".indexOf(l)<="NDY".indexOf(phase))),phase};}
function aObserver(full){return a=>(a.type==="physical"?full.physical:full.rows).filter(r=>r.chart===full.chart&&r.layer===a.layer&&r.period===a.period&&r.site===a.site);}
function aActions(pub){
 const acts=[],seen=new Set();
 for(const l of ["D","Y"].filter(l=>pub.anchors[l])){
  const a=pub.anchors[l],sites=area(mod(a.root+8));
  for(const site of sites)for(const z of [{type:"physical",layer:"P",period:"fixed",site},{type:"mark",layer:l,period:a.period,site}]){
   const k=key(pub.chart,z);if(!seen.has(k)){seen.add(k);acts.push(z);}
  }
 }
 return acts;
}
function aSolve(pub,physical,rows,mode,t,flow){
 const i={...pub,physical:canonical(physical),rows:canonical(rows),permission:mode},s=openCross(i,t,flow),v=s.consume(s.answer);
 check(v.audit.pass,"E153 consumer");return {state:Object.fromEntries(F.map(k=>[k,v.answer.facts[k].state])),evidence:Object.fromEntries(F.map(k=>[k,v.answer.facts[k].deps])),limits:v.answer.limits};
}
function aQuestion(pub,ss,mode,t,flow,extra=[]){
 const p=[],rows=[],steps=[];const output=()=>aSolve(pub,p,rows,mode,t,flow);
 steps.push({at:"initial",state:output().state});
 for(const a of aActions(pub)){const v=ss.get(a)??[];(a.type==="physical"?p:rows).push(...v);steps.push({at:a,state:output().state});}
 rows.push(...extra);const result=output();if(extra.length)steps.push({at:"external review",state:result.state,returned:cp(extra)});
 return {result,steps,paid:ss.paid,trace:ss.trace};
}
function aSequence(full,mode,t,flow,policy,kind="conflict",legacy=false){
 const store=new Map(),pD=releasedA(full,"D"),pY=releasedA(full,"Y");
 const make=pub=>session(full.chart,policy==="cold"?new Map():store,aObserver(full),legacy);
 const d=aQuestion(pD,make(pD),mode,t,flow),y=aQuestion(pY,make(pY),mode,t,flow);
 const received=d.trace.flatMap(x=>x.returned??[]).find(r=>r.layer==="D"&&r.name==="文昌化忌"&&r.value==="T");
 check(received,"actual observed D marker");
 const negative={...received,value:"F",source:"E169 synthetic independent review"};
 let extra=kind==="conflict"?[negative]:kind==="wrong-site"?[{...negative,site:mod(negative.site+2)}]:kind==="wrong-period"?[{...negative,period:"other"}]:kind==="no-source"?[{...negative,source:""}]:kind==="duplicate"?[received]:[];
 const z=aQuestion(pY,make(pY),mode,t,flow,extra);z.paid+=extra.length?1:0;
 return [d,y,z];
}
function eQuestion(pub,ss,mode,h,extra=[]){
 const history=[],steps=[],root=pub.anchors[pub.question.layer==="D"?"decade":"annual"].root;
 const order=mode==="observed"?area(root):[root,mod(root+6),mod(root+4),mod(root+8)];
 for(;;){
  const z=inspect(pub,history,mode),next=choose(pub,history,mode,"adaptive",order,4-history.length);
  steps.push({state:z.state,next,candidates:z.candidates});
  if(next===null)break;
  const a={type:"palace",layer:"P",period:"fixed",site:next,appliesLayer:pub.question.layer,appliesPeriod:pub.question.period};
  history.push({requested:next,returned:ss.get(a)});
 }
 const z=inspect(pub,[...history,...extra],mode);
 if(extra.length)steps.push({state:z.state,next:null,candidates:z.candidates,returned:cp(extra)});
 return {result:{state:z.state,claims:z.claimIds,evidence:canonical(z.evidence),observations:canonical(z.rows),rejected:z.rejected,event:z.event},steps,paid:ss.paid+extra.length,trace:ss.trace,history};
}
function eSequence(d,y,mode,h,policy,kind="conflict",legacy=false){
 const store=new Map(),make=p=>session(p.chart,policy==="cold"?new Map():store,a=>receipt(p,h,a.site),legacy);
 const first=eQuestion(d,make(d),mode,h),second=eQuestion(y,make(y),mode,h);
 const firstValid=second.history.find(v=>v.returned);
 if(!firstValid)return [first,second,second];
 const a=cp(firstValid),row=a.returned.rows[0];
 const negative={...row,value:row.value==="T"?"F":"T"};
 a.returned.rows=[negative];a.returned.complete=false;
 if(kind==="wrong-period")a.returned.appliesPeriod="other";
 if(kind==="no-source")a.returned.source="";
 if(kind==="duplicate"){a.returned=cp(firstValid.returned);}
 return [first,second,eQuestion(y,make(y),mode,h,kind==="restore"?[]:[a])];
}
const brief=z=>z.map(v=>({state:v.result.state,paid:v.paid,steps:v.steps,trace:v.trace,result:v.result}));
export function experiment(raw,archive,t,flow){
 const full=rawA(raw),aRuns=[],eRuns=[],controls=[],first=[],counts={},seen=new Map(),HC=[10,9,8,7,6,5,4,3,2,1,0,11];
 const pass=(name,ok,detail)=>{controls.push({name,pass:!!ok,detail});check(ok,name+JSON.stringify(detail));};
 const same=(a,b)=>a.every((v,j)=>eq(v.result,b[j].result));
 function collect(family,c,d,a){
  const x=counts[family]??={sequences:0,stages:0,cold:0,directCache:0,common:0,match:0};
  x.sequences++;x.stages+=c.length;x.cold+=c.reduce((s,v)=>s+v.paid,0);x.directCache+=d.reduce((s,v)=>s+v.paid,0);x.common+=a.reduce((s,v)=>s+v.paid,0);x.match+=a.filter((v,j)=>eq(v.result,c[j].result)).length;
 }
 for(const mode of ["observed","table"]){
  const c=aSequence(full,mode,t,flow,"cold"),d=aSequence(full,mode,t,flow,"direct"),a=aSequence(full,mode,t,flow,"shared");
  const target=[["T","T","U","U"],["T","T","T","T"],["C","C","T","T"]];
  pass("A independent field schedule",c.every((v,j)=>eq(F.map(k=>v.result.state[k]),target[j])),{mode,states:c.map(v=>v.result.state)});
  pass("A source equal",same(c,d)&&same(c,a),{mode});
  pass("A zero forbidden",a.every(v=>Object.values(v.result.limits).every(x=>x==="U")),{mode});
  pass("A initial unknown then recover",a[0].steps[0].state.D_CHANG_JI==="U"&&a[0].result.state.D_CHANG_JI==="T",{mode});
  const changed=cp(full);changed.rows=changed.rows.filter(x=>x.layer!=="Y");changed.anchors.Y={...changed.anchors.Y,root:0,period:"unreleased-test"};
  const pub=releasedA(changed,"D"),future=aQuestion(pub,session(full.chart,new Map(),aObserver(changed)),mode,t,flow);
  pass("A hidden future perturbation",eq(future,c[0]),{mode});
  collect("A:"+mode,c,d,a);aRuns.push({mode,kind:"conflict",methods:[c,d,a].map(brief)});
  for(const kind of ["wrong-site","wrong-period","no-source","duplicate","restore"]){
   const b=aSequence(full,mode,t,flow,"cold",kind),v=aSequence(full,mode,t,flow,"shared",kind);
   pass("A "+kind,same(b,v)&&eq(b[1].result.state,b[2].result.state)&&(kind!=="restore"||eq(b[1].result,b[2].result)),{mode,kind,states:b.map(x=>x.result.state)});
   aRuns.push({mode,kind,methods:[b,v].map(brief)});
  }
  const bad=aSequence(full,mode,t,flow,"shared","conflict",true);
  first.push({family:"A",mode,firstRejected:bad.flatMap(x=>x.trace).find(x=>!x.accepted),before:bad.map(v=>v.result.state),after:a.map(v=>v.result.state)});
  pass("A scope-key repair",bad.some(v=>v.trace.some(x=>!x.accepted))&&same(c,a),{mode});
 }
 for(const g of archive.groups.filter(g=>g.epoch.startsWith("Y:"))){
  const mode=g.mode,root=g.root,prior=archive.groups.find(x=>x.root===root&&x.mode===mode&&x.epoch==="D:null").public,y=g.public;
  check(eq(prior.anchors.natal,y.anchors.natal)&&eq(prior.anchors.decade,y.anchors.decade),"same N/D anchors");
  for(let h=0;h<12;h++){
   const c=eSequence(prior,y,mode,h,"cold"),d=eSequence(prior,y,mode,h,"direct"),a=eSequence(prior,y,mode,h,"shared");
   const expected=area(root).includes(HC[h])?"T":"F";
   pass("exam independent expected",eq(c.map(v=>v.result.state),[expected,expected,"C"]),{root,epoch:g.epoch,mode,h,states:c.map(v=>v.result.state)});
   pass("exam source equal",same(c,d)&&same(c,a)&&a.every(v=>v.result.event==="U")&&a[2].result.claims.length===0,{root,epoch:g.epoch,mode,h});
   pass("exam initial unknown",a[0].steps[0].state==="U",{root,epoch:g.epoch,mode,h});
   const k=JSON.stringify([root,mode,h]);if(seen.has(k))pass("exam future hidden",eq(seen.get(k),a[0]),{root,mode,h});else seen.set(k,a[0]);
   collect("exam:"+mode,c,d,a);
   eRuns.push({root,epoch:g.epoch,mode,h,kind:"conflict",methods:[c,d,a].map(brief)});
   if(g===archive.groups.find(x=>x.root===root&&x.mode===mode&&x.epoch.startsWith("Y:"))){
    for(const kind of ["wrong-period","no-source","duplicate","restore"]){
     const b=eSequence(prior,y,mode,h,"cold",kind),v=eSequence(prior,y,mode,h,"shared",kind);
     pass("exam "+kind,same(b,v)&&b[2].result.state===expected&&(kind!=="restore"||eq(b[1].result,b[2].result)),{root,mode,h,kind});
     eRuns.push({root,epoch:g.epoch,mode,h,kind,methods:[b,v].map(brief)});
    }
    if(h===1){const bad=eSequence(prior,y,mode,h,"shared","conflict",true);first.push({family:"exam",root,mode,firstRejected:bad.flatMap(x=>x.trace).find(x=>!x.accepted),before:bad.map(v=>v.result.state),after:a.map(v=>v.result.state)});pass("exam scope-key repair",bad.some(v=>v.trace.some(x=>!x.accepted))&&same(c,a),{root,mode});}
   }
  }
 }
 return {counts,aRuns,eRuns,controls,first,prefixGroups:seen.size};
}
export function compact(rows){
 const pool=[],map=new Map(),id=v=>{const k=JSON.stringify(v);if(!map.has(k)){map.set(k,pool.length);pool.push(v);}return map.get(k);};
 return {pool,rows:rows.map(({methods,...r})=>({...r,methods:methods.map(z=>z.map(id))}))};
}
