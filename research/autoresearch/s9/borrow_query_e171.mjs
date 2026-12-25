export function borrowExperiment(f,scopedBorrow,consumeScoped){
 const cp=x=>JSON.parse(JSON.stringify(x)),canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x,key=x=>JSON.stringify(canon(x)),eq=(a,b)=>key(a)===key(b),sorted=a=>a.slice().sort((x,y)=>key(x).localeCompare(key(y))),uniq=a=>[...new Map(a.map(x=>[key(x),x])).values()],opp=s=>(s+6)%12,major=new Set("紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" ")),source="E171 synthetic partial physical reader",revision="E167_fixture_frozen",checks=[];
 const assert=(p,msg,detail)=>{checks.push({pass:!!p,msg});if(!p)throw Error(msg+" "+key(detail).slice(0,1700));};
 const year=f.stages.find(x=>x.anchor.period==="Y1981").anchor;
 const questions=[{center:year.root,view:1,names:["天同","巨门"],layer:"Y",period:year.period},{center:year.root,view:3,names:["太阳","天梁"],layer:"Y",period:year.period},{center:year.root,view:9,names:["太阳","天梁"],layer:"Y",period:year.period}];
 const scopes=(q,s)=>({chart:f.chart,layer:"P",period:"fixed",appliesLayer:q.layer,appliesPeriod:q.period,revision,site:s,source});
 const slot=(q,s)=>key(scopes(q,s));
 function makeReceipt(q,s){const e=f.empty.find(r=>r.site===s&&r.value==="T"),rows=f.physical.filter(r=>r.site===s);return {...scopes(q,s),cell:{chart:f.chart,site:s,occupancy:e?"empty":"unknown",...(e?{occupancySource:e.source}:{}),payload:"partial",rows:cp(rows)}};}
 const variants=[
 {id:"clean",edit:(q,s,r)=>r},
 {id:"missing-empty-1",edit:(q,s,r)=>{if(s===1){delete r.cell.occupancySource;r.cell.occupancy="unknown";}return r;}},
 {id:"missing-empty-3",edit:(q,s,r)=>{if(s===3){delete r.cell.occupancySource;r.cell.occupancy="unknown";}return r;}},
 {id:"missing-donor-7",edit:(q,s,r)=>{if(s===7)r.cell.rows=[];return r;}},
 {id:"missing-donor-9",edit:(q,s,r)=>{if(s===9)r.cell.rows=[];return r;}},
 {id:"partial-donor-9",edit:(q,s,r)=>{if(s===9)r.cell.rows=r.cell.rows.filter(x=>x.name!=="天梁");return r;}},
 {id:"duplicate-original",edit:(q,s,r)=>{r.cell.rows=r.cell.rows.concat(cp(r.cell.rows));return r;}},
 {id:"contradictory-donor-9",edit:(q,s,r)=>{if(s===9)r.cell.rows.push({...r.cell.rows.find(x=>x.name==="天梁"),value:"F",source:"synthetic counter-observation"});return r;}},
 {id:"wrong-site-9",edit:(q,s,r)=>s===9?makeReceipt(q,7):r},
 {id:"wrong-period-9",edit:(q,s,r)=>{if(s===9)r.appliesPeriod="Y1980";return r;}},
 {id:"foreign-chart-7",edit:(q,s,r)=>{if(s===7){r.chart="foreign";r.cell.chart="foreign";}return r;}},
 {id:"empty-plus-major-3",edit:(q,s,r)=>{if(s===3)r.cell.rows.push({...f.physical.find(x=>x.name==="太阳"),site:3,source:"synthetic contradictory occupancy"});return r;}},
 {id:"wrong-revision-9",edit:(q,s,r)=>{if(s===9)r.revision="unverified";return r;}}
 ];
 const observe=(v,q,s)=>v.edit(q,s,makeReceipt(q,s));
 function admit(q,s,r){if(!r||Object.entries(scopes(q,s)).some(([k,v])=>r[k]!==v)||!r.cell||r.cell.chart!==f.chart||r.cell.site!==s)return null;const c=cp(r.cell);c.rows=(c.rows??[]).filter(x=>x.chart===f.chart&&x.layer==="P"&&x.period==="fixed"&&x.site===s&&typeof x.source==="string"&&x.source.trim()&&["T","F"].includes(x.value));c.payload="partial";return c;}
 const solverCache=new Map();let calls=0;
 function solve(q,cells,old=false){
  const i={chart:f.chart,question:{goal:"target",topic:"domain",center:q.center},observedSites:Object.keys(cells).map(Number),cells,anchors:{},links:[],overlays:[]},k=key(i);if(!solverCache.has(k)){const a=scopedBorrow(i),b=consumeScoped(i,a);calls++;assert(b.audit.pass,"actual E145 consumption",b.audit);solverCache.set(k,a.answer);}
  const a=solverCache.get(k),v=a.views.find(x=>x.site===q.view);if(!v)throw Error("view out of domain");
  const borrowed=v.occupancy==="empty",origin=borrowed?opp(q.view):q.view,rows=borrowed?v.borrowed:v.native,hasConflict=v.occupancy==="conflict"||q.names.some(n=>a.conflicts.includes(n)),occupied=v.occupancy==="occupied"||borrowed&&v.proof!==null;
  // First actual failure: raw native positive retained despite contradictory empty proof. Gate projected evidence, keep raw receipt in trace.
  const w=(old||occupied?rows:[]).filter(r=>q.names.includes(r.name)).map(r=>({name:r.name,physical:r.site,view:r.viewSite,borrowed:r.borrowed,sources:r.sources}));
  return {state:hasConflict?"C":occupied&&q.names.every(n=>w.some(r=>r.name===n))?"T":"U",occupancy:v.occupancy,origin:occupied?origin:null,witness:sorted(w),unique:uniq(w.map(r=>[f.chart,"P","fixed",r.physical,r.name])).length,emptySource:borrowed?v.nativeProof?.source??null:null,wholeGroup:"U",event:"U",permission:"U"};
 }
 function reference(q,cells){
  const c=cells[q.view],by=s=>{const x=cells[s],rows=x?.rows??[],posit=rows.filter(r=>r.value==="T"),conf=new Set(posit.filter(r=>rows.some(z=>z.value==="F"&&z.name===r.name)).map(r=>r.name)),good=posit.filter(r=>!conf.has(r.name)),posMajor=posit.some(r=>major.has(r.name)),okMajor=good.some(r=>major.has(r.name)),empty=x?.occupancy==="empty"&&!!x.occupancySource,occ=empty&&posMajor?"conflict":okMajor?"occupied":empty?"empty":"unknown";return {occ,conf,good,rows};};
  const a=by(q.view),borrow=a.occ==="empty",b=borrow?by(opp(q.view)):a,occupied=a.occ==="occupied"||borrow&&b.occ==="occupied",origin=occupied?(borrow?opp(q.view):q.view):null,ws=[];
  if(occupied)for(const n of q.names){const r=b.good.filter(x=>x.name===n);if(r.length)ws.push({name:n,physical:origin,view:q.view,borrowed:borrow,sources:[...new Set(r.map(x=>x.source))].sort()});}
  const all=Object.values(cells).flatMap(x=>x.rows),disputed=q.names.some(n=>all.some(r=>r.name===n&&r.value==="T"&&all.some(z=>z.name===n&&(z.value==="F"&&z.site===r.site||z.value==="T"&&z.site!==r.site))));
  return {state:a.occ==="conflict"||disputed?"C":occupied&&q.names.every(n=>ws.some(x=>x.name===n))?"T":"U",occupancy:a.occ,origin,witness:sorted(ws),unique:ws.length,emptySource:borrow?c?.occupancySource??null:null,wholeGroup:"U",event:"U",permission:"U"};
 }
 function play(q,policy,reader,cache,budget=2){
  const cells={},trace=[],asked=new Set();let paid=0,hits=0,rejected=0,available=0;
  function open(s){asked.add(s);const k=slot(q,s);let r,hit=false;if(policy==="shared"&&cache.has(k)){r=cp(cache.get(k));hits++;hit=true;}else{if(paid>=budget)return false;r=reader(q,s);paid++;}
   const c=admit(q,s,r);if(c){cells[s]=c;if(!hit&&policy==="shared")cache.set(k,cp(r));if(!hit)available+=Number(c.rows.length>0||!!c.occupancySource);}else rejected++;
   const a=solve(q,cells),ref=reference(q,cells);assert(eq(a,ref),"prefix physical projection",{q,s,a,ref});trace.push({requested:s,returned:r,hit,accepted:!!c,answer:a,paid});return true;}
  if(!open(q.view))return {paid,hits,rejected,available,trace,answer:solve(q,cells),stop:"budget"};
  const a=solve(q,cells);
  if(policy!=="display"&&a.occupancy==="empty"&&!asked.has(opp(q.view)))open(opp(q.view));
  const answer=solve(q,cells);return {paid,hits,rejected,available,trace,answer,stop:answer.state==="T"?"bounded_pair":answer.state==="C"?"conflict_review":answer.occupancy==="unknown"?"missing_empty_or_occupancy_proof":answer.occupancy==="empty"&&!cells[opp(q.view)]?"missing_donor_receipt":"missing_pair_rows"};
 }
 function oracle(q,reader){const cells={},r=admit(q,q.view,reader(q,q.view));if(r)cells[q.view]=r;const x=reference(q,cells);if(x.occupancy==="empty"){const d=admit(q,opp(q.view),reader(q,opp(q.view)));if(d)cells[opp(q.view)]=d;}return reference(q,cells);}
 function* permutations(a){if(!a.length){yield [];return;}for(let j=0;j<a.length;j++)for(const b of permutations(a.filter((_,i)=>i!==j)))yield [a[j],...b];}
 // Replay exact first failed raw input before main run.
 const fq=questions[1],fr=observe(variants.find(x=>x.id==="empty-plus-major-3"),fq,3),fc={3:admit(fq,3,fr)},before=solve(fq,fc,true),after=solve(fq,fc),expected=reference(fq,fc);
 assert(!eq(before,expected)&&eq(after,expected)&&before.witness.length===1&&after.witness.length===0,"first fault reproduced and corrected",{before,after,expected});
 const firstFault={question:fq,receipt:fr,before,after,expected};
 const pool=[],idx=new Map(),intern=x=>{const k=key(x);if(!idx.has(k)){idx.set(k,pool.length);pool.push(x);}return idx.get(k);};
 const stats={},runs=[],controls=[];let first=null,cleanWitness=null,fullMatches=0,sharedHits=0,physicalDedup=0;
 const modes=["display","cold","shared"];
 for(const v of variants){stats[v.id]={};for(const p of modes)stats[v.id][p]={questions:0,match:0,paid:0,hits:0,rejected:0,available:0,wrong:0,miss:0};
 for(const order of permutations([0,1,2])){const cache=new Map(),reader=(q,s)=>observe(v,q,s),records={};
 for(const p of modes){const r=[];for(const j of order){const q=questions[j],z=play(q,p,reader,p==="shared"?cache:new Map()),want=oracle(q,reader),m=eq(z.answer,want),st=stats[v.id][p];st.questions++;st.match+=Number(m);st.paid+=z.paid;st.hits+=z.hits;st.rejected+=z.rejected;st.available+=z.available;st.wrong+=Number(z.answer.state!=="U"&&z.answer.state!==want.state);st.miss+=Number(z.answer.state==="U"&&want.state==="T");
  assert(z.answer.event==="U"&&z.answer.permission==="U"&&z.answer.wholeGroup==="U","hard gates",z.answer);
  if(p!=="display"){assert(m,"full candidate vs independent oracle",{v:v.id,q,z,want});fullMatches++;}
  if(!first&&!m)first={variant:v.id,policy:p,question:q,actual:z,expected:want};
  if(p==="shared"){sharedHits+=z.hits;assert(z.trace.every(t=>!t.hit||t.accepted),"cache never promotes invalid response",z);for(const t of z.trace)assert(t.answer.witness.every(w=>w.physical===(w.borrowed?opp(w.view):w.view)),"physical identity",t);}
  r.push(intern(z));}records[p]=r;}
 const c=records.cold.map(i=>pool[i]),s=records.shared.map(i=>pool[i]);assert(eq(c.map(x=>x.answer),s.map(x=>x.answer)),"cold/shared same evidence",{v:v.id,order});assert(s.reduce((n,x)=>n+x.paid,0)<=c.reduce((n,x)=>n+x.paid,0),"no cost regression",{v:v.id,order});
 if(v.id==="clean"){
  const w=s.flatMap(x=>x.answer.witness),u=uniq(w.map(r=>[r.physical,r.name]));assert(w.length===6&&u.length===4,"same source counted once",{w,u});physicalDedup++;
  assert(c.reduce((n,x)=>n+x.paid,0)===5&&s.reduce((n,x)=>n+x.paid,0)===4,"clean bound",order);
  if(!cleanWitness)cleanWitness={order,cold:c,shared:s,uniquePhysical:u};
 }
 runs.push({variant:v.id,order,records});}}
 for(const j of [0,1,2])for(let budget=0;budget<=2;budget++){
  const q=questions[j],z=play(q,"shared",(q,s)=>makeReceipt(q,s),new Map(),budget);
  assert(z.paid<=budget,"budget",{q,budget,z});
  assert(z.answer.state===(budget>=(j===2?1:2)?"T":"U"),"bounded clean prefix",{q,budget,z});controls.push({type:"budget",q:j,budget,trace:intern(z)});
 }
 const q=questions[1],bad=play(q,"shared",(q,s)=>s===9?makeReceipt(q,7):makeReceipt(q,s),new Map()),good=play(q,"shared",(q,s)=>makeReceipt(q,s),new Map());
 assert(bad.answer.state==="U"&&bad.rejected===1&&good.answer.state==="T","wrong site recovery",{bad,good});controls.push({type:"binding_restore",bad:intern(bad),good:intern(good)});
 const old={...questions[1],layer:"D",period:f.stages[1].anchor.period},cache=new Map(),u=play(old,"shared",(q,s)=>makeReceipt(q,s),cache),z=play(q,"shared",(q,s)=>makeReceipt(q,s),cache);
 assert(u.paid===2&&z.paid===2&&z.hits===0&&eq(u.answer,z.answer),"scope change must revalidate",{u,z});controls.push({type:"scope_change",old:intern(u),current:intern(z)});
 for(const id of ["missing-empty-1","missing-empty-3","missing-donor-7","missing-donor-9","partial-donor-9","contradictory-donor-9","wrong-period-9","foreign-chart-7","empty-plus-major-3","wrong-revision-9"]){
  const v=variants.find(x=>x.id===id),j=id.endsWith("-1")||id.endsWith("-7")?0:1,q=questions[j],a=play(q,"shared",(q,s)=>observe(v,q,s),new Map()),b=play(q,"shared",(q,s)=>makeReceipt(q,s),new Map());
  assert(a.answer.state!=="T"&&b.answer.state==="T","restore bounded evidence",{id,a,b});controls.push({type:"restore",variant:id,bad:intern(a),good:intern(b)});
 }
 const required=[1,3,7,9],witnesses=[];
 for(const s of required){const missing=(q,j)=>{const r=makeReceipt(q,j);if(j===s){r.cell.rows=[];r.cell.occupancy="unknown";delete r.cell.occupancySource;}return r;},changed=questions.map(q=>oracle(q,missing)),base=questions.map(q=>oracle(q,(q,s)=>makeReceipt(q,s)));assert(base.some((x,i)=>!eq(x,changed[i])),"necessary evidence address",s);witnesses.push({site:s,base:base.map(x=>x.state),withheld:changed.map(x=>x.state)});}
 assert(first!==null,"display-only failure exists",first);
 return {summary:{sourceGroups:1,physicalAnchorPairs:2,variants:variants.length,ordersPerVariant:6,sequences:runs.length,questionRuns:runs.length*3*3,fullMatches,sharedHits,physicalDedup,checks:checks.length,passed:checks.filter(x=>x.pass).length,solverCalls:calls,pool:pool.length},questions,stats,runs,pool,first,firstFault,cleanWitness,controls,witnesses};
}
