// E164: search physical palaces without revealing the hidden hour.
const R=[0,1,2,3,4,5,6,7,8,9,10,11], B="子丑寅卯辰巳午未申酉戌亥",S="甲乙丙丁戊己庚辛壬癸",K="禄权科忌",CQ=["文昌","文曲"],LU=[2,3,5,6,5,6,8,9,11,0],AK={N:"natal",D:"decade",Y:"annual"};
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),mod=x=>(x%12+12)%12,area=r=>[r,mod(r+4),mod(r+6),mod(r+8)],hour=(h,n)=>n===CQ[0]?mod(10-h):mod(4+h),stem=(n,r)=>S[(2*(S.indexOf(n)%5)+2+mod(r-2))%10],alias=n=>CQ.some(s=>n===s||n.startsWith(s+"化")),good=x=>typeof x==="string"&&!!x.trim();
const check=(v,s)=>{if(!v)throw Error(s);};
const source="E164 synthetic physical palace observer";
export function publicInput(i){
 const anchors=Object.fromEntries(Object.entries(i.anchors??{}).map(([k,a])=>[k,Object.fromEntries(["chart","layer","period","root","stem","cycle","branch","source"].filter(x=>Object.hasOwn(a,x)).map(x=>[x,a[x]]))]));
 const q=i.question??{};
 return {chart:i.chart,question:Object.fromEntries(["goal","role","layer","period"].map(k=>[k,q[k]])),anchors,rows:(i.rows??[]).filter(r=>!alias(r.name)).map(r=>({chart:r.chart,name:r.name,site:r.site,layer:r.layer,period:r.period,value:r.value,source:r.source})),empty:(i.empty??[]).map(r=>({chart:r.chart,site:r.site,value:r.value,source:r.source})),borrow:(i.borrow??[]).map(r=>({chart:r.chart,layer:r.layer,period:r.period,role:r.role,view:r.view,sourceSite:r.sourceSite,source:r.source}))};
}
function scope(p){
 const q=p.question??{},a=p.anchors?.[AK[q.layer]],n=p.anchors?.natal,d=p.anchors?.decade;
 if(q.goal!=="exam"||q.role!=="life"||!["D","Y"].includes(q.layer))return {gate:"X"};
 if(!a||!n||!d||a.period!==q.period)return {gate:"U"};
 const base=(x,l)=>x?.chart===p.chart&&x.layer===l&&R.includes(x.root)&&S.includes(x.stem)&&x.stem.length===1&&good(x.period)&&good(x.source);
 const cyc=x=>Number.isInteger(x.cycle)&&x.cycle>=0&&x.cycle<60&&x.stem===S[x.cycle%10]&&x.branch===B[x.cycle%12];
 if(!base(n,"N")||!cyc(n)||!base(d,"D")||d.stem!==stem(n.stem,d.root)||!base(a,q.layer)||q.layer==="Y"&&(!cyc(a)||a.root!==a.cycle%12)||new Set(Object.values(p.anchors).map(x=>x.period)).size!==Object.keys(p.anchors).length)return {gate:"C"};
 if(![3,9].includes(a.root))return {gate:"X"};
 for(const name of ["太阳","天梁"]){
  const rows=p.rows.filter(r=>r.chart===p.chart&&r.layer==="P"&&r.period==="fixed"&&good(r.source)&&r.name===name);
  if(rows.some(r=>r.value==="T"&&r.site===a.root)&&rows.some(r=>r.value==="F"&&r.site===a.root||r.value==="T"&&r.site!==a.root))return {gate:"C"};
  if(!rows.some(r=>r.value==="T"&&r.site===a.root))return {gate:"U"};
 }
 return {gate:"OK",domain:area(a.root),root:a.root};
}
// Simulator alone receives the actual hour. No labels or future values in a policy input.
export function receipt(p,h,s){
 return {chart:p.chart,layer:"P",period:"fixed",appliesLayer:p.question.layer,appliesPeriod:p.question.period,site:s,source,complete:true,rows:CQ.map(name=>({chart:p.chart,layer:"P",period:"fixed",site:s,name,value:hour(h,name)===s?"T":"F",source}))};
}
// Each history element binds actual requested physical site to its receipt.
// A bare empty/malformed/incomplete page never produces an inferred negative.
export function inspect(p,history,mode){
 if(!["observed","derived"].includes(mode))throw Error("permission");
 const g=scope(p),rs=[],rejected=[],completeSites=[];
 if(g.gate!=="OK")return {state:g.gate,claimIds:[],event:"U",reason:"scope",candidates:[],rows:[],rejected,completeSites,evidence:[]};
 for(const [j,{requested:s,returned:r}] of history.entries()){
  if(!r||!g.domain.includes(s)||r.site!==s||r.chart!==p.chart||r.layer!=="P"||r.period!=="fixed"||r.appliesLayer!==p.question.layer||r.appliesPeriod!==p.question.period||r.source!==source){rejected.push(j);continue;}
  const raw=Array.isArray(r.rows)?r.rows:[],valid=raw.filter(x=>x.chart===p.chart&&x.layer==="P"&&x.period==="fixed"&&x.site===s&&CQ.includes(x.name)&&["T","F"].includes(x.value)&&x.source===source);
  if(valid.length!==raw.length)rejected.push(j);
  if(r.complete===true&&CQ.every(n=>valid.some(x=>x.name===n)))completeSites.push(s);
  for(const x of valid)if(!rs.some(y=>eq(y,x)))rs.push(x);
 }
 const hs=R.filter(h=>rs.every(r=>(hour(h,r.name)===r.site)===(r.value==="T")));
 const own=R.filter(s=>rs.filter(r=>r.name===CQ[0]).every(r=>(s===r.site)===(r.value==="T")));
 const poss=mode==="derived"?hs.map(h=>hour(h,CQ[0])):own;
 const state=!hs.length||!poss.length?"C":poss.every(s=>g.domain.includes(s))?"T":poss.every(s=>!g.domain.includes(s))?"F":"U";
 return {state,claimIds:state==="T"?["INTRO_PERIOD_CHANG"]:[],event:"U",reason:state==="C"?"inconsistent observations":state==="U"?"remaining legal/permission alternatives":state==="T"?"bounded Chang premise":"bounded Chang premise not met; other readings unresolved",candidates:hs,rows:rs,rejected,completeSites:[...new Set(completeSites)],evidence:state==="T"?rs.filter(r=>mode==="derived"||r.name===CQ[0]):[]};
}
const perms=a=>a.length?a.flatMap(x=>perms(a.filter(y=>y!==x)).map(y=>[x,...y])):[[]];
const HC=[10,9,8,7,6,5,4,3,2,1,0,11],HQ=[4,5,6,7,8,9,10,11,0,1,2,3];
// Exact independent finite tree: table, not formula or production inspect.
// For each horizon, minimize aggregate cost subject to every branch terminating.
export function oracle(d,mode){
 let nodes=0;
 const label=h=>d.includes(HC[h]),reply=(h,s)=>String(Number(HC[h]===s))+String(Number(HQ[h]===s));
 function term(xs,p){
  if(mode==="derived")return new Set(xs.map(label)).size===1;
  const available=R.filter(pos=>p.every(([s,v])=>(pos===s)===Boolean(+v[0])));
  return available.length>0&&new Set(available.map(pos=>d.includes(pos))).size===1;
 }
 function bound(xs,p,budget,order){
  nodes++;
  if(term(xs,p))return 0;
  if(!budget)return Infinity;
  const unused=d.filter(s=>!p.some(([j])=>s===j)),acts=order?[order.find(s=>unused.includes(s))]:unused;
  let out=Infinity;
  for(const s of acts){
   if(s===undefined)continue;
   let v=xs.length;
   for(const code of ["00","01","10","11"]){
    const child=xs.filter(h=>reply(h,s)===code);if(child.length)v+=bound(child,[...p,[s,code]],budget-1,order);
   }out=Math.min(out,v);
  }return out;
 }
 const evalOrder=o=>{const costs=Array.from({length:5},(_,b)=>bound(R,[],b,o)).map(v=>Number.isFinite(v)?v:null),w=costs.findIndex(v=>v!==null);return {order:o,worst:w,total:costs[w],costs};};
 const adaptive=evalOrder(null),allFixed=perms(d).map(evalOrder),fixed=allFixed.slice().sort((a,b)=>a.worst-b.worst||a.total-b.total)[0];
 const witnesses=[],authorityOnly=[];
 for(let mask=0;mask<16;mask++){
  const sites=d.filter((_,i)=>mask&(1<<i)),groups=new Map();
  for(const h of R){const code=sites.map(s=>reply(h,s)).join("/");if(!groups.has(code))groups.set(code,[]);groups.get(code).push(h);}
  for(const [code,hs] of groups){
   const p=sites.map((s,i)=>[s,code.split("/")[i]]),pairs=[];
   for(const a of hs)for(const b of hs)if(a<b&&label(a)!==label(b))pairs.push([a,b]);
   if(pairs.length)witnesses.push({sites,code,pairs});
   else if(!term(hs,p))authorityOnly.push({sites,code,legal:hs,remainingChang:R.filter(pos=>p.every(([s,v])=>(pos===s)===Boolean(+v[0])))});
  }
 }
 return {adaptive,fixed,allFixed,witnesses,authorityOnly,nodes};
}
// Candidate is deliberately small: reuse shared-hour candidates only to rank,
// not to authorize the observed-mode conclusion. Derived mode uses simple fixed optimum.
export function choose(p,history,mode,kind,order,budget){
 const a=inspect(p,history,mode),d=scope(p).domain??[];
 if(a.state!=="U"||!d.length||budget<=0)return null;
 const rem=d.filter(s=>!history.some(x=>x.requested===s));if(!rem.length)return null;
 if(kind==="direct")return rem[0];
 if(kind==="adaptive"&&mode==="observed"&&a.candidates.length===1){
  const target=hour(a.candidates[0],CQ[0]);if(rem.includes(target))return target;
 }
 return order.find(s=>rem.includes(s))??rem[0];
}
export function play(p,mode,kind,observe,order,budget=4){
 const history=[],trace=[];
 for(;;){
  const a=inspect(p,history,mode),next=choose(p,history,mode,kind,order,budget-history.length);
  trace.push({prefix:history.map(x=>({requested:x.requested,returned:x.returned})),state:a.state,claims:a.claimIds,candidates:a.candidates,next,reason:a.reason,evidence:a.evidence});
  if(next===null)return {paid:history.length,state:a.state,claims:a.claimIds,event:a.event,trace,history};
  check(history.length<budget&&!history.some(x=>x.requested===next),"duplicate/out of budget");
  history.push({requested:next,returned:observe(next)});
 }
}
function decode(a,x){
 const p=a.pools,i=x.input;
 return {chart:i.chart,question:p.questions[i.question],anchors:p.anchors[i.anchors],rows:i.rows.map(j=>p.rows[j]),empty:p.empty[i.empty],borrow:p.borrow[i.borrow],...(i.dayNight!==null?{dayNight:p.dayNight[i.dayNight]}:{})};
}
function certifyFull(i,x,a,p,t,e){
 const pos=Object.fromEntries(i.rows.filter(r=>r.layer==="P").map(r=>[r.name,r.site])),n=i.anchors.natal,d=i.anchors.decade,y=i.anchors.annual;
 const slots=p.slots.filter(r=>r.z===B[x.z]&&r.g);
 check(slots.every(r=>r.g.split("+").every(n=>pos[n]===B.indexOf(r.p)))&&Object.keys(pos).length===19,"main layout");
 check(pos.文昌===HC[x.h]&&pos.文曲===HQ[x.h]&&pos.禄存===LU[4]&&pos.擎羊===mod(LU[4]+1)&&pos.陀罗===mod(LU[4]-1),"linked original position");
 check(n.cycle===4&&n.stem==="戊"&&d.stem===stem(n.stem,d.root)&&(!y||y.root===y.cycle%12&&y.stem===S[y.cycle%10]),"epoch");
 const aux=a.pools.auxiliaries[x.auxiliaries];
 for(const ep of Object.values(i.anchors)){
  const j=S.indexOf(ep.stem);
  for(const [k,name] of t.rows[j].entries())check(i.rows.some(r=>r.layer===ep.layer&&r.period===ep.period&&r.name===name+"化"+K[k]&&r.site===pos[name]&&r.value==="T"),"linked marks");
  const v=aux.find(r=>r.layer===ep.layer&&r.period===ep.period);
  check(v&&v.lu===LU[j]&&v.sheep===mod(LU[j]+1)&&v.tuo===mod(LU[j]-1)&&eq(v.flowChangQu,ep.layer==="N"?null:e.flowRows[j].slice(-2)),"linked auxiliary receipt");
 }
 return a.pools.answer_claims[x.answers[2].claims].some(c=>c.id==="I109_EXAM");
}
// Compact traces keep actual requested site, scoped response, visible candidate set, decision.
const mini=z=>z.trace.map(t=>({prefix:t.prefix.map(x=>[x.requested,x.returned?.site??null,x.returned?.rows?.map(r=>[r.name,r.value])??[],x.returned?.complete??false]),state:t.state,claims:t.claims,candidates:t.candidates,next:t.next,reason:t.reason,evidence:t.evidence.map(r=>[r.name,r.site,r.value])}));
export function experiment(archives,p,t,e){
 const runs=[],groups=[],controls=[],certificates=[],seen=new Map(),totals={},modes=["observed","derived"],kinds=["direct","fixed","adaptive"],tracePool=[],traceMap=new Map(),firstFault=[];
 const index=x=>{const k=JSON.stringify(x);if(!traceMap.has(k)){traceMap.set(k,tracePool.length);tracePool.push(x);}return traceMap.get(k);};
 const cc=(name,ok,detail)=>{controls.push({name,pass:!!ok,detail});check(ok,"control: "+name);};
 for(const a of archives){
  const root=a.z===6?3:9,d=area(root),full=a.runs.filter(x=>x.root===root),by=new Map();
  for(const x of full){
   const i=decode(a,x),truth=certifyFull(i,x,a,p,t,e),pub=publicInput(i),gk=x.layer+":"+x.cycle;
   check(truth===d.includes(HC[x.h]),"archive target discrepancy");
   if(!by.has(gk))by.set(gk,[]);
   by.get(gk).push({h:x.h,pub,truth});
  }
  check(by.size===6&&full.length===72,"domain size");
  for(const mode of modes){
   const ref=oracle(d,mode);certificates.push({root,mode,...ref});
   for(const [epoch,ws] of by){
    check(ws.length===12&&new Set(ws.map(x=>x.h)).size===12&&ws.every(x=>eq(x.pub,ws[0].pub)),"public leakage");
    const pub=ws[0].pub,g={root,epoch,mode,n:12,public:pub,stats:{}};
    for(const kind of kinds){
     const order=ref.fixed.order,rs=[];
     for(const w of ws)for(let b=0;b<=4;b++){
      const z=play(pub,mode,kind,s=>receipt(pub,w.h,s),order,b),want=w.truth?"T":"F";
      check(z.event==="U"&&(!z.claims.length||z.state==="T")&&(z.state==="U"||z.state===want),"false stable/illegal claim");
      if(b===4)check(z.state===want,"full budget miss");
      const trace=mini(z);
      for(const step of trace){
       const k=JSON.stringify([root,epoch,mode,kind,b-step.prefix.length,step.prefix]);
       if(seen.has(k))check(seen.get(k)===step.next,"hidden action leak");else seen.set(k,step.next);
      }
      const row={root,epoch,mode,kind,h:w.h,budget:b,truth:want,paid:z.paid,state:z.state,miss:Number(z.state==="U"),wrong:Number(z.state!=="U"&&z.state!==want),falseStable:Number(z.state!=="U"&&z.state!==want),forbidden:Number(z.event!=="U"||z.claims.length>0&&want!=="T"),trace:index(trace)};
      runs.push(row);if(b===4)rs.push(row);
     }
     g.stats[kind]={paid:rs.reduce((n,x)=>n+x.paid,0),worst:Math.max(...rs.map(x=>x.paid)),miss:rs.reduce((n,x)=>n+x.miss,0),wrong:rs.reduce((n,x)=>n+x.wrong,0)};
    }
    check(g.stats.fixed.paid===ref.fixed.total&&g.stats.adaptive.paid===ref.adaptive.total&&g.stats.adaptive.worst===ref.adaptive.worst,"actual/reference cost");
    groups.push(g);
   }
   const pub=by.values().next().value[0].pub,wrap=(s,r)=>[{requested:s,returned:r}],read=(s,r)=>inspect(pub,wrap(s,r),mode),snap=x=>({state:x.state,claims:x.claimIds,candidates:x.candidates,reason:x.reason,rejected:x.rejected});
   for(const h of R)for(const s of d){
    const r=receipt(pub,h,s),normal=read(s,r),empty={...r,complete:false,rows:[]},foreign={...r,chart:"B"},wrong={...r,appliesPeriod:"Y9"},foreignRows={...r,rows:r.rows.map(x=>({...x,chart:"B"}))},badPhysical={...r,rows:r.rows.map(x=>({...x,period:"D1"}))};
    const poisoned={...pub,hour:h,positionCandidates:{文昌:[hour(h,"文昌")]},diagnostic:{hour:h},rows:[...pub.rows,{...r.rows[0],name:"文昌化忌"}]};
    const raw=publicInput(poisoned),partial={...r,complete:false,rows:[r.rows[0]]},clash={...r,rows:[...r.rows,{...r.rows[0],value:r.rows[0].value==="T"?"F":"T"}]};
    const detail={h,s,mode,root};
    cc("unproven empty",read(s,empty).state==="U",detail);
    cc("foreign/period/physical receipt",[foreign,wrong,foreignRows,badPhysical].every(x=>read(s,x).state==="U"),detail);
    cc("wrong opened site",read(d.find(x=>x!==s),r).state==="U",detail);
    cc("poison cache",eq(raw,pub)&&eq(inspect(raw,[],mode),inspect(pub,[],mode)),detail);
    const pc=read(s,partial);
    cc("explicit Chang row distinct from missing",r.rows[0].value==="T"?pc.state==="T":pc.state==="U",{...detail,actual:snap(pc)});
    cc("same-site contradiction then restore",read(s,clash).state==="C"&&eq(read(s,r),normal),{...detail,normal:snap(normal)});
    cc("duplicate no extra evidence",inspect(pub,[...wrap(s,r),...wrap(s,r)],mode).rows.length===normal.rows.length,detail);
   }
   // Reproduce first prototype's unbound history.push(observe(next)) acceptance:
   // the same receipt was interpreted as its own paid site rather than requested site.
   const wanted=d[0],other=d[3],h=HC.indexOf(other),r=receipt(pub,h,other);
   const before=inspect(pub,wrap(r.site,r),mode),after=read(wanted,r),restored=read(other,r);
   cc("request binding first fault",before.state==="T"&&after.state==="U"&&restored.state==="T",{root,mode});
   firstFault.push({root,mode,requested:wanted,returned:r,before:snap(before),after:snap(after),restored:snap(restored)});
   const borrowed=cp(pub);borrowed.anchors.decade.root=mod(root+6);borrowed.anchors.decade.stem=stem("戊",borrowed.anchors.decade.root);
   for(const h of R.filter(h=>d.includes(HQ[h])&&!d.includes(HC[h]))){
    const r=receipt(pub,h,HQ[h]),q={...r,complete:false,rows:[r.rows[1]]};
    cc("Qu only no positive",read(HQ[h],q).state!=="T",{root,h,mode});
   }
   cc("borrow no expansion",inspect(borrowed,[],mode).state==="U",{root,mode});
   // Actual faulty query path: wrong-site/empty cannot become false negatives, recovery by clean replay.
   for(const h of R){
    const clean=play(pub,mode,"adaptive",s=>receipt(pub,h,s),ref.fixed.order);
    const bad=play(pub,mode,"adaptive",s=>s===d[0]?{...receipt(pub,h,s),complete:false,rows:[]}:receipt(pub,h,s),ref.fixed.order);
    cc("one missing page path then recovery",["U",clean.state].includes(bad.state)&&clean.state===(d.includes(HC[h])?"T":"F"),{root,mode,h,bad:mini(bad),clean:mini(clean)});
   }
  }
 }
 for(const mode of modes)for(const kind of kinds){
  const rs=runs.filter(x=>x.mode===mode&&x.kind===kind);
  totals[mode+":"+kind]=Array.from({length:5},(_,b)=>{const z=rs.filter(x=>x.budget===b);return {budget:b,n:z.length,paid:z.reduce((n,x)=>n+x.paid,0),miss:z.reduce((n,x)=>n+x.miss,0),wrong:z.reduce((n,x)=>n+x.wrong,0),falseStable:z.reduce((n,x)=>n+x.falseStable,0),forbidden:z.reduce((n,x)=>n+x.forbidden,0),worst:Math.max(...z.map(x=>x.paid))};});
 }
 return {groups,certificates,runs,tracePool,controls,firstFault,totals,counts:{physical:144,groups:groups.length,runs:runs.length,controls:controls.length,passed:controls.filter(x=>x.pass).length,distinctActionPrefixes:seen.size,tracePool:tracePool.length}};
}
