import {inspect,receipt,publicInput,choose} from './physical_query_e164.mjs';
// E172: a missing complete palace receipt provides no negative row.
// Policy is compiled from the public domain, never from the actual hour/fault.
const H=Array.from({length:12},(_,i)=>i),C=[10,9,8,7,6,5,4,3,2,1,0,11],Q=[4,5,6,7,8,9,10,11,0,1,2,3];
const area=r=>[r,(r+4)%12,(r+6)%12,(r+8)%12],eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),sum=a=>a.reduce((x,y)=>x+y,0),check=(v,m)=>{if(!v)throw Error(m)};
const perms=a=>a.length?a.flatMap(x=>perms(a.filter(y=>y!==x)).map(z=>[x,...z])):[[]];
const code=(h,s)=>String(+(C[h]===s))+String(+(Q[h]===s));
const response=(w,s)=>w.missing.includes(s)?"?":code(w.h,s);
const truth=(d,h)=>d.includes(C[h])?"T":"F";
export function reference(d,mode,prefix){
 const rows=prefix.filter(x=>x[1]!=="?"),hs=H.filter(h=>rows.every(([s,v])=>code(h,s)===v));
 if(!hs.length)return {state:"C",hs};
 if(mode==="observed"){
  if(rows.some(x=>x[1][0]==="1"))return {state:"T",hs};
  return {state:new Set(rows.map(x=>x[0])).size===4?"F":"U",hs};
 }
 const labels=new Set(hs.map(h=>truth(d,h)));
 return {state:labels.size===1?[...labels][0]:"U",hs};
}
const cmp=(a,b)=>Math.max(...a.v.slice(1))-Math.max(...b.v.slice(1))||sum(a.v)-sum(b.v)||a.cost-b.cost;
const cmpCoverage=(a,b)=>sum(a.v)-sum(b.v)||Math.max(...a.v.slice(1))-Math.max(...b.v.slice(1))||a.cost-b.cost;
function pareto(xs){let out=[];for(const x of xs){if(out.some(y=>y.v.every((v,i)=>v<=x.v[i])&&y.cost<=x.cost))continue;out=out.filter(y=>!(x.v.every((v,i)=>v<=y.v[i])&&x.cost<=y.cost));out.push(x)}return out}
export function compile(root,mode){
 const d=area(root),worlds=H.flatMap(h=>[[],...d.map(s=>[s])].map((missing,j)=>({h,missing,j})));
 const full=w=>reference(d,mode,d.map(s=>[s,response(w,s)])).state;
 let nodes=0;
 // Each coordinate is lost otherwise-certifiable answers in one fixed fault location.
 // Retaining all nondominated vectors, not greedily minimizing each subtree's max,
 // makes minimax across the aggregate fault strata exact.
 function solve(ws,p,b,order){
  nodes++;const v=[0,0,0,0,0];
  if(reference(d,mode,p).state!=="U")return [{v,cost:0,t:null}];
  if(!b){for(const w of ws)if(full(w)!=="U")v[w.j]++;return [{v,cost:0,t:null}]}
  const rem=d.filter(s=>!p.some(x=>x[0]===s));let all=[];
  for(const s of order?[order.find(s=>rem.includes(s))]:rem){
   let ls=[{v:[0,0,0,0,0],cost:ws.length,t:{s,ch:{}}}];
   for(const z of ["?","00","01","10","11"]){
    const sub=ws.filter(w=>response(w,s)===z);if(!sub.length)continue;
    const child=solve(sub,[...p,[s,z]],b-1,order);
    ls=pareto(ls.flatMap(a=>child.map(c=>({v:a.v.map((v,i)=>v+c.v[i]),cost:a.cost+c.cost,t:{s,ch:{...a.t.ch,[z]:c.t}}}))));
   }all.push(...ls);
  }return pareto(all);
 }
 const available=[0,0,0,0,0];for(const w of worlds)if(full(w)!=="U")available[w.j]++;
 const plans=[];
 for(let b=0;b<=4;b++){
  const fixed=perms(d).map(o=>({...solve(worlds,[],b,o)[0],o}));
  const robust=solve(worlds,[],b,null).sort(cmp)[0];
  plans.push({b,fixed:fixed.slice().sort(cmp)[0],coverage:fixed.slice().sort(cmpCoverage)[0],robust,fixedScores:fixed.map(({v,cost,o})=>({v,cost,o}))});
 }
 const witnesses=[];
 for(const missing of d.map(s=>[s])){
  const g=new Map();for(const h of H){const prefix=d.map(s=>[s,response({h,missing},s)]),key=JSON.stringify(prefix);if(!g.has(key))g.set(key,{prefix,hs:[]});g.get(key).hs.push(h)}
  for(const {prefix,hs} of g.values()){
   if(reference(d,mode,prefix).state!=="U")continue;
   const pos=hs.find(h=>truth(d,h)==="T"),neg=hs.find(h=>truth(d,h)==="F");
   witnesses.push({missing,prefix,hs,labels:hs.map(h=>truth(d,h)),kind:pos!==undefined&&neg!==undefined?"different_truth":"authority_only",pair:pos!==undefined&&neg!==undefined?[pos,neg]:null});
  }
 }
 return {root,mode,d,available,plans,nodes,witnesses};
}
function getCode(pub,s,r,mode){
 const a=inspect(pub,[{requested:s,returned:r}],mode);
 if(!a.completeSites.includes(s)||a.rejected.length||a.rows.length!==2||a.state==="C")return "?";
 return ["文昌","文曲"].map(n=>a.rows.find(x=>x.name===n)?.value==="T"?"1":"0").join("");
}
export function play(pub,mode,budget,kind,plan,observe){
 const anchor=pub.anchors[pub.question.layer==="D"?"decade":"annual"],d=area(anchor.root);
 const hist=[],prefix=[],trace=[];let tree=plan[kind]?.t,offModel=false;
 const legacyOrder=mode==="derived"?[d[0],d[2],d[1],d[3]]:d;
 for(;;){
  const a=inspect(pub,hist,mode),rem=d.filter(s=>!prefix.some(x=>x[0]===s));let next=null;
  if(a.state==="U"&&hist.length<budget&&rem.length){
   if(kind==="legacy")next=choose(pub,hist,mode,"adaptive",legacyOrder,budget-hist.length);
   else if(kind==="fixed"||kind==="coverage")next=plan[kind].o.find(s=>rem.includes(s));
   else{if(tree&&rem.includes(tree.s))next=tree.s;else{offModel=true;next=rem[0]}}
  }
  trace.push({state:a.state,hs:a.candidates,claims:a.claimIds,event:a.event,next,reason:a.reason,evidence:a.evidence.map(x=>[x.name,x.site,x.value,x.source]),rejected:a.rejected,completeSites:a.completeSites});
  if(next===null)return {state:a.state,paid:hist.length,claims:a.claimIds,event:a.event,prefix,trace,offModel,stop:a.state!=="U"?"certified_or_blocked":!rem.length?"domain_exhausted":"budget"};
  check(rem.includes(next),"invalid/duplicate action");
  const r=observe(next),z=getCode(pub,next,r,mode);
  hist.push({requested:next,returned:r});prefix.push([next,z]);
  if(kind==="robust")tree=tree?.ch[z];
 }
}
function decode(a,x){const p=a.pools,i=x.input;return {chart:i.chart,question:p.questions[i.question],anchors:p.anchors[i.anchors],rows:i.rows.map(j=>p.rows[j]),empty:p.empty[i.empty],borrow:p.borrow[i.borrow],...(i.dayNight!==null?{dayNight:p.dayNight[i.dayNight]}:{})}}
function zero(){return {n:0,certified:0,unavoidable:0,budgetMiss:0,wrong:0,falseStable:0,forbidden:0,paid:0,availablePaid:0,missingPaid:0,offModel:0,T:0,F:0,U:0}}
export function experiment(archive,raw){
 const groups=archive.groups,methods=["fixed","coverage","robust","legacy"],plans=[],shards=[],controls={checks:0,passed:0},seen=new Map(),firstFault=[],rawChecks=[];
 const ck=(v,m)=>{controls.checks++;check(v,m);controls.passed++};
 ck(groups.length===24,"groups");ck(archive.runs.length===4320,"old runs");
 for(const a of raw){
  const root=a.z===6?3:9,rs=a.runs.filter(x=>x.root===root);ck(rs.length===72,"raw count");
  for(const x of rs){
   const epoch=x.layer+":"+x.cycle,pub=publicInput(decode(a,x)),gs=groups.filter(g=>g.root===root&&g.epoch===epoch);
   ck(gs.length===2&&gs.every(g=>eq(g.public,pub)),"strong public equality");
   const gold=a.pools.answer_claims[x.answers[2].claims].some(c=>c.id==="I109_EXAM")?"T":"F";
   ck(gold===truth(area(root),x.h),"archived truth");
   rawChecks.push({root,epoch,h:x.h,gold});
  }
 }
 ck(rawChecks.length===144,"raw total");
 for(const root of [3,9])for(const mode of ["observed","derived"]){
  const plan=compile(root,mode),d=plan.d,gs=groups.filter(g=>g.root===root&&g.mode===mode),pool=[],map=new Map(),runs=[],stats={};
  ck(gs.length===6,"period groups");plans.push(plan);
  const idx=x=>{const k=JSON.stringify(x);if(!map.has(k)){map.set(k,pool.length);pool.push(x)}return map.get(k)};
  const missingSets=[[],...d.map(s=>[s]),...d.flatMap((s,i)=>d.slice(i+1).map(t=>[s,t]))];
  for(const g of gs){
   const pub=g.public;
   ck(!pub.rows.some(r=>/^文[昌曲]/.test(r.name))&&eq(pub,publicInput(pub)),"forbidden public field");
   for(const h of H){
    const old=archive.runs.find(x=>x.root===root&&x.epoch===g.epoch&&x.mode===mode&&x.kind==="direct"&&x.h===h&&x.budget===4);
    ck(old?.truth===truth(d,h),"old truth agreement");
    for(const missing of missingSets){
     const w={h,missing},full=reference(d,mode,d.map(s=>[s,response(w,s)])).state;
     const observe=s=>missing.includes(s)?{...receipt(pub,h,s),complete:false,rows:[]}:receipt(pub,h,s);
     const fullHist=d.map(s=>({requested:s,returned:observe(s)})),actualFull=inspect(pub,fullHist,mode);
     ck(actualFull.state===full,"full independent oracle");
     // A deliberately unsafe mutation is executed on the actual upstream consumer.
     if(missing.length===1){
      const s=missing[0],bad=fullHist.map(z=>z.requested!==s?z:{requested:s,returned:{...receipt(pub,h,s),rows:receipt(pub,h,s).rows.map(r=>({...r,value:"F"}))}});
      const before=inspect(pub,bad,mode),after=actualFull;
      if(before.state!==after.state&&["T","F"].includes(before.state)&&after.state==="U"&&firstFault.filter(x=>x.root===root&&x.mode===mode).length===0)
       firstFault.push({kind:"deliberate missing-as-negative mutant",root,mode,epoch:g.epoch,h,missing,truth:truth(d,h),mutated:bad,before,correct:fullHist,after,restored:inspect(pub,d.map(s=>({requested:s,returned:receipt(pub,h,s)})),mode)});
      ck(eq(inspect(pub,fullHist.concat(fullHist.filter(x=>x.requested===s)),mode).rows,after.rows),"retry no new evidence");
      ck(inspect(pub,d.map(s=>({requested:s,returned:receipt(pub,h,s)})),mode).state===truth(d,h),"clean restoration");
     }
     for(let b=0;b<=4;b++)for(const kind of methods){
      const z=play(pub,mode,b,kind,plan.plans[b],observe),label=truth(d,h),available=z.prefix.filter(x=>x[1]!=="?").length;
      ck(z.paid<=b&&new Set(z.prefix.map(x=>x[0])).size===z.paid,"budget");
      ck(z.event==="U"&&eq(z.claims,z.state==="T"?["INTRO_PERIOD_CHANG"]:[]),"authority");
      ck(z.state==="U"||z.state===label,"wrong determined");
      ck(z.state==="U"||z.state===full,"unsupported determined");
      if(missing.length<=1)ck(!z.offModel,"in-domain tree");
      for(const [i,t] of z.trace.entries()){
       const pr=z.prefix.slice(0,i),ref=reference(d,mode,pr),key=JSON.stringify([root,g.epoch,mode,kind,b-i,pr]);
       ck(t.state===ref.state&&eq(t.hs,ref.hs),"prefix reference");
       ck(!seen.has(key)||seen.get(key)===t.next,"hidden prefix action leak");seen.set(key,t.next);
       ck(t.evidence.every(x=>pr.some(([s,v])=>s===x[1]&&v!=="?"&&v[x[0]==="文昌"?0:1]===(x[2]==="T"?"1":"0"))),"evidence not visible");
      }
      const k=JSON.stringify([missing.length,b,kind]),st=stats[k]??(stats[k]=zero());
      st.n++;st.certified+=+(z.state!=="U");st.unavoidable+=+(full==="U");st.budgetMiss+=+(full!=="U"&&z.state==="U");st.paid+=z.paid;st.availablePaid+=available;st.missingPaid+=z.paid-available;st.offModel+=+z.offModel;st[z.state]++;
      runs.push({epoch:g.epoch,h,missing,b,kind,full,truth:label,trace:idx(z)});
     }
    }
   }
  }
  for(let b=0;b<=4;b++)for(const kind of ["fixed","coverage","robust"]){
   const r=runs.filter(x=>x.b===b&&x.kind===kind&&x.missing.length<=1),v=[0,0,0,0,0];let paid=0;
   for(const x of r){const z=pool[x.trace],j=x.missing.length?d.indexOf(x.missing[0])+1:0;v[j]+=+(x.full!=="U"&&z.state==="U");paid+=z.paid}
   ck(eq(v,plan.plans[b][kind].v.map(x=>x*6))&&paid===plan.plans[b][kind].cost*6,"actual tree vs exact loss/cost");
  }
  shards.push({root,mode,groups:gs.map(g=>({epoch:g.epoch,public:g.public})),stats,runs,pool});
 }
 ck(firstFault.length>0,"negative mutant witness");
 return {plans,shards,controls,firstFault,rawChecks,distinctPrefixes:seen.size};
}
// Archive every evaluated path, factoring only byte-identical epoch-independent rows.
// Raw scoped receipts can be reconstructed from the public group, hour and missing
// set by receipt(); the pool records all prefix states and actual selected actions.
export function pack(x){
 const totals={},paired={},files=[],methods=["fixed","coverage","robust","legacy"];
 for(const sh of x.shards){
  for(const [k,v] of Object.entries(sh.stats)){const z=totals[sh.mode+":"+k]??(totals[sh.mode+":"+k]={});for(const [f,a] of Object.entries(v))z[f]=(z[f]??0)+a;}
  const rows=sh.runs.filter(r=>r.epoch===sh.groups[0].epoch).map(({epoch,...r})=>r);
  for(const g of sh.groups)check(eq(rows,sh.runs.filter(r=>r.epoch===g.epoch).map(({epoch,...r})=>r)),"archive factoring mismatch");
  for(const b of H.slice(0,5))for(const base of ["fixed","coverage","legacy"]){
   const k=sh.mode+":"+b+":"+base,st=paired[k]??(paired[k]={win:0,loss:0,tie:0,firstWin:null,firstLoss:null});
   for(const r of rows.filter(r=>r.kind==="robust"&&r.b===b&&r.missing.length<=1)){
    const q=rows.find(q=>q.kind===base&&q.b===b&&q.h===r.h&&eq(q.missing,r.missing));
    check(!!q,"pair missing");const a=sh.pool[r.trace],z=sh.pool[q.trace],v=+(a.state!=="U")-+(z.state!=="U");
    const label=v>0?"win":v<0?"loss":"tie";st[label]+=sh.groups.length;
    if(v){const f=v>0?"firstWin":"firstLoss";st[f]??={root:sh.root,mode:sh.mode,b,base,h:r.h,missing:r.missing,robust:a,baseline:z}}
   }
  }
  files.push({root:sh.root,mode:sh.mode,groups:sh.groups,stats:sh.stats,multiplicity:sh.groups.length,fields:["h","missing","b","kind","full","truth","trace"],methods,rows:rows.map(r=>[r.h,r.missing,r.b,methods.indexOf(r.kind),r.full,r.truth,r.trace]),pool:sh.pool});
 }
 const concise={};for(const mode of ["observed","derived"]){concise[mode]=[];for(let b=0;b<=4;b++){let t={b};for(const kind of methods){const a=totals[mode+":"+JSON.stringify([0,b,kind])],f=totals[mode+":"+JSON.stringify([1,b,kind])];t[kind]={cert:a.certified+f.certified,clean:a.certified,single:f.certified,paid:a.paid+f.paid,miss:a.budgetMiss+f.budgetMiss}}concise[mode].push(t)}}
 const mutant={cases:0,falseStable:0,wrong:0,conflict:0,firstWrong:null};
 for(const sh of x.shards)for(const g of sh.groups)for(const h of H)for(const missing of area(sh.root)){
  const pub=g.public,d=area(sh.root),correct=d.map(s=>({requested:s,returned:s===missing?{...receipt(pub,h,s),complete:false,rows:[]}:receipt(pub,h,s)}));
  const changed=correct.map(z=>z.requested!==missing?z:{requested:missing,returned:{...receipt(pub,h,missing),rows:receipt(pub,h,missing).rows.map(r=>({...r,value:"F"}))}});
  const a=inspect(pub,correct,sh.mode),b=inspect(pub,changed,sh.mode),label=truth(d,h);mutant.cases++;
  mutant.falseStable+=+(a.state==="U"&&["T","F"].includes(b.state));mutant.conflict+=+(b.state==="C");
  if(["T","F"].includes(b.state)&&b.state!==label){mutant.wrong++;mutant.firstWrong??={root:sh.root,mode:sh.mode,epoch:g.epoch,h,missing,correct,changed,before:b,after:a,truth:label,restored:inspect(pub,d.map(s=>({requested:s,returned:receipt(pub,h,s)})),sh.mode)}}
 }
 const summary={physical:144,groups:24,methods:4,budgets:5,mainRuns:28800,doubleRuns:34560,allRuns:63360,controls:x.controls,distinctPrefixes:x.distinctPrefixes,totals,concise,paired,mutant:{...mutant,firstWrong:undefined}};
 return {summary,files,certificates:{plans:x.plans,rawChecks:x.rawChecks},first:{witnesses:x.firstFault,wrong:mutant.firstWrong}};
}
