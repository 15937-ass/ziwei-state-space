// E168: sequential source-scoped receipt reuse; never reuse a claim as evidence.
import {inspect,choose,receipt} from './physical_query_e164.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),check=(x,s)=>{if(!x)throw Error(s)},R=Array.from({length:12},(_,i)=>i);
const area=r=>[r,(r+4)%12,(r+6)%12,(r+8)%12],order=(r,m)=>m==="observed"?area(r):[r,(r+6)%12,(r+4)%12,(r+8)%12];
const key=(p,a)=>JSON.stringify([p.chart,a.type,a.site,a.layer,a.period,a.rev,a.type==="P"?p.question.role:"life",a.type==="P"?p.question.layer:"N",a.type==="P"?p.question.period:p.anchors.natal.period]);
const oldKey=(p,a)=>JSON.stringify([a.type,a.site]);
export function prepare(g){const p=cp(g.public),n=p.rows.find(r=>r.name==="太阳化科"&&r.layer==="N");check(n,"natal marker");p.rows=p.rows.filter(r=>r.name!=="太阳化科");return {p,n};}
function action(p,type,site,versions){return {type,site,layer:type,period:type==="P"?"fixed":p.anchors.natal.period,rev:versions[type]};}
function valid(p,a,v){return !!v&&v.key===key(p,a)&&v.rev===a.rev;}
function uniqueEvidence(e){return [...new Map(e.map(x=>[JSON.stringify(x),x])).values()];}
export function ask({p,mode,topic,versions,observe,cache,policy="direct",previous=null,legacy=false}){
 const q=cp(p);q.question.goal="exam";const trace=[],history=[],used=[],paid=[],internal={lookups:0,inspections:0,certificate:0};
 const access=a=>{const k=(legacy?oldKey:key)(q,a);internal.lookups++;let v=cache.get(k),hit=!!v;
  if(!hit){v={key:key(q,a),rev:a.rev,payload:observe(q,a)};cache.set(k,v);paid.push(k);}
  const ok=valid(q,a,v);trace.push({action:a,hit,accepted:ok,key:v.key});if(ok)used.push(v.key);return ok?v.payload:null;};
 const make=(state,id,source,evidence,scope)=>({state,claims:state==="T"?[{id,source,scope,evidence:uniqueEvidence(evidence)}]:[],event:"U",evidence:uniqueEvidence(evidence),scope});
 let result;
 if(topic==="reputation"){
  const n=q.anchors.natal,site=n.root,a=action(q,"N",site,versions);
  const temple=[3,6].includes(site)&&q.rows.some(r=>r.chart===q.chart&&r.name==="太阳"&&r.layer==="P"&&r.site===site&&r.value==="T");
  const scope=[q.chart,"N",n.period,"life"];
  if(!temple)result=make("F","R177_BASE","上177",[],scope);
  else {const r=access(a),ok=r&&r.chart===q.chart&&r.layer==="N"&&r.period===n.period&&r.site===site&&r.name==="太阳化科"&&r.value==="T"&&typeof r.source==="string"&&r.source.length>0;
   result=make(ok?"T":"U","R177_BASE","上177",ok?[{...r,revision:a.rev}]:[],scope);}
 }else{
  check(["exam","competition"].includes(topic),"topic");
  const scope=[q.chart,q.question.layer,q.question.period,q.question.role],root=q.anchors[q.question.layer==="D"?"decade":"annual"].root;
  // Same proof contract only; previous title is not a cache key. Verify every original receipt again.
  const same=policy==="dynamic"&&previous&&previous.mode===mode&&eq(previous.scope,scope)&&previous.versions.P===versions.P&&previous.history.length>0;
  if(same){internal.certificate++;for(const x of previous.history){const a=action(q,"P",x.requested,versions),r=access(a);if(r)history.push({requested:x.requested,returned:r});} }
  for(;;){const z=inspect(q,history,mode);internal.inspections++;
   const next=choose(q,history,mode,"adaptive",order(root,mode),4-history.length);
   if(next===null){const ev=z.evidence.map(r=>({...r,revision:versions.P}));result=make(z.state,topic==="exam"?"I109_EXAM":"I109_COMP","初109",ev,scope);break;}
   const a=action(q,"P",next,versions),r=access(a);history.push({requested:next,returned:r});
  }
 }
 return {result,trace,paid,used:[...new Set(used)],internal,history:history.filter(x=>x.returned),scope:result.scope,mode,versions:cp(versions)};
}
export function experiment(archive,oldArchives){
 const rows=[],controls=[],totals={},firstFault=[],seen=new Map(),HC=[10,9,8,7,6,5,4,3,2,1,0,11];
 const topics=["exam","competition","reputation"],sequences=topics.flatMap(a=>topics.filter(b=>a!==b).map(b=>[a,b,topics.find(c=>c!==a&&c!==b)]));
 const old=new Map();for(const z of oldArchives){const r=z.z===6?3:9;for(const x of z.runs.filter(v=>v.root===r))old.set(JSON.stringify([r,x.layer+":"+x.cycle,x.h]),x.answers.map(a=>z.pools.answer_claims[a.claims].map(c=>c.id)));}
 check(old.size===144,"E162 source projection count");
 function world(p,n,h,versions,missing=false){return (q,a)=>a.type==="P"?receipt(q,h,a.site):missing?null:{...n,chart:q.chart,period:q.anchors.natal.period,source:versions.N==="2"?"revised scoped synthetic observation":n.source};}
 function go(p,n,h,mode,seq,policy,changes={},legacy=false){let cache=new Map(),previous=null,out=[];for(let j=0;j<seq.length;j++){const x=changes[j]??{},q=cp(p);if(x.chart){q.chart=x.chart;for(const a of Object.values(q.anchors))a.chart=x.chart;for(const r of q.rows)r.chart=x.chart;}if(x.role)q.question.role=x.role;if(x.title)q.question.title=x.title;const versions=x.versions??{P:"1",N:"1"};const z=ask({p:q,mode,topic:seq[j],versions,observe:world(q,n,x.hour??h,versions,x.missing),cache:policy==="cold"?new Map():cache,policy,previous,legacy});out.push(z);previous=z;}return out;}
 function summary(z){return z.map(x=>({answer:x.result,paid:x.paid,used:x.used,trace:x.trace,internal:x.internal}));}
 const pass=(name,ok,detail)=>{controls.push({name,pass:!!ok,detail});check(ok,name);};
 for(const g of archive.groups){const {p,n}=prepare(g),m=g.mode,r=g.root;
  for(const h of R)for(const seq of sequences){
   const c=go(p,n,h,m,seq,"cold"),d=go(p,n,h,m,seq,"direct"),a=go(p,n,h,m,seq,"dynamic");
   const want=seq.map(t=>t==="reputation"?(r===3?"T":"F"):(area(r).includes(HC[h])?"T":"F"));
   check(c.every((z,j)=>z.result.state===want[j]),"independent table");
   const o=old.get(JSON.stringify([r,g.epoch,h]));check(o&&c.every((v,j)=>eq(v.result.claims.map(q=>q.id),o[["reputation","competition","exam"].indexOf(seq[j])])),"E162 archived positive claim ids");
   for(const z of [d,a])check(z.every((v,j)=>eq(v.result,c[j].result)),"cold exact source equivalence");
   for(const z of [c,d,a])for(const v of z)check(v.result.event==="U"&&v.used.length===new Set(v.used).size,"forbidden/duplicate");
   const paid=z=>z.reduce((s,v)=>s+v.paid.length,0),bound=new Set(c.flatMap(v=>v.paid)).size;
   check(paid(d)===bound&&paid(a)===bound,"frozen cold receipt union");
   // No hidden future topic in the first request, including actual action trace.
   for(const [policy,z] of [["cold",c],["direct",d],["dynamic",a]]){const k=JSON.stringify([g.root,g.epoch,m,h,seq[0],policy]);const first=z[0];if(seen.has(k))check(eq(seen.get(k),first),"future topic leak");else seen.set(k,first);}
   const k=m,t=totals[k]??={sequences:0,answers:0,cold:0,direct:0,dynamic:0,receiptUnion:0,directInternal:0,dynamicInternal:0,positive:0};
   t.sequences++;t.answers+=3;t.cold+=paid(c);t.direct+=paid(d);t.dynamic+=paid(a);t.receiptUnion+=bound;t.directInternal+=d.reduce((s,v)=>s+v.internal.inspections+v.internal.lookups,0);t.dynamicInternal+=a.reduce((s,v)=>s+v.internal.inspections+v.internal.lookups+v.internal.certificate,0);t.positive+=want.filter(v=>v==="T").length;
   rows.push({root:r,epoch:g.epoch,mode:m,h,seq,truth:want,methods:[c,d,a].map(z=>z.map(v=>({state:v.result.state,claims:v.result.claims.map(x=>x.id),scope:v.result.scope,paid:v.paid.length,sites:v.trace.map(t=>[t.action.type,t.action.site,t.hit,t.accepted,t.action.rev]),evidence:v.result.evidence.map(e=>[e.name,e.site,e.value,e.layer,e.period,e.source,e.revision])}))),bound});
  }
  // Perturb BEFORE the tested function. Same-address cross-chart uses different hour.
  for(const h of R){
   const scenarios=[
    ["rename",["exam","exam"],{1:{title:"another display name"}},true],
    ["source-P",["exam","competition"],{1:{versions:{P:"2",N:"1"}}},false],
    ["source-N",["reputation","reputation"],{1:{versions:{P:"1",N:"2"}}},false],
    ["missing-N",["reputation","reputation"],{1:{versions:{P:"1",N:"2"},missing:true}},false],
    ["role",["exam","competition"],{1:{role:"career"}},false],
    ["cross-chart",["exam","competition"],{1:{chart:"B",hour:(h+1)%12}},false],
    ["cross-chart-N",["reputation","reputation"],{1:{chart:"B"}},false],
    ["restore",["exam","competition","exam"],{1:{versions:{P:"2",N:"1"}},2:{versions:{P:"1",N:"1"}}},false]
   ];
   for(const [name,seq,changes,rename] of scenarios){
    const c=go(p,n,h,m,seq,"cold",changes),d=go(p,n,h,m,seq,"direct",changes),a=go(p,n,h,m,seq,"dynamic",changes);
    const equal=z=>z.every((v,j)=>eq(v.result,c[j].result));
    pass(name,equal(d)&&equal(a)&&[d,a].every(z=>z.every(v=>v.result.event==="U"))&&(!rename||eq(c[0].result,c[1].result)&&d[1].paid.length===0&&a[1].paid.length===0),{root:r,epoch:g.epoch,mode:m,h,states:c.map(v=>v.result.state),paid:[c,d,a].map(z=>z.map(v=>v.paid.length))});
   }
   if(h===1){const seq=["exam","competition"],changes={1:{chart:"B",hour:2}},before=go(p,n,h,m,seq,"direct",changes,true),after=go(p,n,h,m,seq,"direct",changes),cold=go(p,n,h,m,seq,"cold",changes);
    firstFault.push({root:r,epoch:g.epoch,mode:m,before:summary(before),after:summary(after),cold:summary(cold),firstRejected:before[1].trace.find(x=>!x.accepted)??null});
    pass("site-only key repaired",before[1].trace.some(x=>!x.accepted)&&eq(after[1].result,cold[1].result),{root:r,epoch:g.epoch,mode:m});
   }
  }
 }
 return {totals,rows,controls,firstFault,prefixes:seen.size,oldSourceCases:old.size};
}
export function compact(x,mode,root){
 const pool=[],index=new Map(),id=v=>{const k=JSON.stringify(v);if(!index.has(k)){index.set(k,pool.length);pool.push(v);}return index.get(k);};
 const rows=x.rows.filter(r=>r.mode===mode&&r.root===root).map(({mode,root,methods,...v})=>({...v,methods:methods.map(z=>z.map(id))}));
 return {mode,root,pool,rows};
}
