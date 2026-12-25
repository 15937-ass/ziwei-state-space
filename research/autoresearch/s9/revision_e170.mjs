export function revisionUtils(f, trustedIssuers){
 const cp=x=>JSON.parse(JSON.stringify(x)),canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x,key=x=>JSON.stringify(canon(x)),eq=(a,b)=>key(a)===key(b),sorted=a=>a.slice().sort((x,y)=>key(x).localeCompare(key(y))),uniq=a=>[...new Map(a.map(x=>[key(x),x])).values()],S="甲乙丙丁戊己庚辛壬癸",K=["禄","权","科","忌"],B="子丑寅卯辰巳午未申酉戌亥",periods=["Y1980","Y1981"];
 const slot=r=>key([r.chart,r.layer,r.period,r.name,r.site,r.source]);
 // Trust is supplied by the caller/transport, never by the arrival timestamp; this is a closed fixture, not authentication.
 function normalized(p){const a=p.anchor,allowed=a&&a.chart===f.chart&&a.layer==="Y"&&periods.includes(a.period)&&Number.isInteger(a.cycle)&&a.period==="Y"+(1924+a.cycle)&&a.stem===S[a.cycle%10]&&a.root===a.cycle%12&&a.branch===B[a.root]&&a.source==="figure8 scoped epoch";if(!allowed)return {anchor:null,accepted:[],rejected:p.rows.length};
 const valid=p.rows.filter(r=>r.chart===a.chart&&r.layer===a.layer&&r.period===a.period&&Number.isInteger(r.site)&&r.site>=0&&r.site<12&&typeof r.source==="string"&&r.source.trim()&&typeof r.name==="string"&&/化[禄权科忌]$/.test(r.name)&&["T","F"].includes(r.value));
 return {anchor:cp(a),accepted:valid.map(row=>({row:cp(row),v:trustedIssuers.includes(p.issuer)&&Number.isSafeInteger(p.version)&&p.version>=0?p.version:null})),rejected:p.rows.length-valid.length};}
 return {cp,key,eq,sorted,uniq,S,K,B,periods,slot,normalized};
}

export function createRevisionLedger(f,trustedIssuers){
 const {key,sorted,uniq,slot,normalized}=revisionUtils(f,trustedIssuers),groups=new Map(),anchors=new Map(),seen=new Set();let receipts=0,accepted=0,rejected=0,duplicates=0;
 return {add(p){receipts++;const q=normalized(p);rejected+=q.rejected;if(q.anchor)anchors.set(q.anchor.period,q.anchor);for(const x of q.accepted){accepted++;const k=key(x);if(seen.has(k)){duplicates++;continue;}seen.add(k);const s=slot(x.row);if(!groups.has(s))groups.set(s,[]);groups.get(s).push(x);}return q;},snapshot(period){const a=anchors.get(period)||null,rows=[],witness=[];for(const g of groups.values()){if(g[0].row.period!==period)continue;const vs=g.map(x=>x.v).filter(x=>x!==null),max=vs.length?Math.max(...vs):null,active=sorted(g.filter(x=>x.v===null||x.v===max)),superseded=sorted(g.filter(x=>x.v!==null&&x.v!==max));rows.push(...active.map(x=>x.row));witness.push({slot:slot(g[0].row),active,superseded,unorderable:active.some(x=>x.v===null)&&new Set(active.map(x=>x.row.value)).size>1});}return {anchor:a,rows:sorted(uniq(rows)),witness:sorted(witness)};},cost(){return {receipts,accepted,rejected,duplicates,unique:seen.size};}};
}

export function revisionExperiment(f,t,openPositionCompatibility){
 const auth="fixture-authorized-revision-stream",trusted=[auth],{cp,key,eq,sorted,uniq,S,K,periods,slot,normalized}=revisionUtils(f,trusted);
 const A=f.stages[2],B1=f.stages[3],n=f.stages[0],d=f.stages[1],checks=[],assert=(p,msg,detail)=>{checks.push({pass:!!p,msg});if(!p)throw Error(msg+" "+key(detail).slice(0,1600));};
 const packet=(id,stage,rows,version,issuer=auth)=>({id,anchor:cp(stage.anchor),rows:cp(rows),version,issuer});
 // Independent batch reference: pairwise dominance, no incremental state or maximum implementation.
 function batch(history,period){const ps=history.map(normalized),a=ps.map(x=>x.anchor).find(x=>x?.period===period)||null,all=uniq(ps.flatMap(x=>x.accepted).filter(x=>x.row.period===period));const active=all.filter(x=>!all.some(y=>slot(x.row)===slot(y.row)&&x.v!==null&&y.v!==null&&y.v>x.v));return {anchor:a,rows:sorted(uniq(active.map(x=>x.row)))};}
 function lastWrite(history,period){const ps=history.map(normalized),a=ps.map(x=>x.anchor).find(x=>x?.period===period)||null,m=new Map();for(const x of ps.flatMap(x=>x.accepted))if(x.row.period===period)m.set(slot(x.row),x.row);return {anchor:a,rows:sorted([...m.values()])};}
 function solve(a,rows){if(!a)return null;const rs=rows.map(r=>({...r,carrier:r.name.slice(0,-2),kind:r.name.slice(-1)})),req=t.rows[S.indexOf(a.stem)].map((carrier,j)=>({binding:a,carrier,kind:K[j],source:"bounded period identity query"}));const q=openPositionCompatibility({chart:f.chart,anchors:[a],physical:f.physical,rows:rs,requirements:req},{...t,version:"E051/初39"},"observed"),c=q.consume(q.answer);if(!c.audit.pass)throw Error("position audit "+key(c.audit));return c.answer.positionFacts.map(r=>({carrier:r.carrier,kind:r.kind,site:r.physical.knownSite,state:r.state}));}
 const tab=["廉破武阳","机梁紫阴","同机昌廉","阴同机巨","贪阴阳机","武贪梁曲","阳武府同","巨阳曲昌","梁紫府武","破巨阴贪"],sym={廉:"廉贞",破:"破军",武:"武曲",阳:"太阳",机:"天机",梁:"天梁",紫:"紫微",阴:"太阴",同:"天同",昌:"文昌",巨:"巨门",贪:"贪狼",曲:"文曲",府:"天府"};
 function direct(a,rows){if(!a)return null;return [...tab[S.indexOf(a.stem)]].map((v,j)=>{const carrier=sym[v],kind=K[j],site=f.physical.find(r=>r.name===carrier)?.site??null,own=rows.filter(r=>r.name===carrier+"化"+kind),pos=own.filter(r=>r.value==="T"),neg=own.filter(r=>r.value==="F"),conflict=rows.some(r=>r.value==="T"&&r.name!==sym[tab[S.indexOf(a.stem)][K.indexOf(r.name.slice(-1))]]+"化"+r.name.slice(-1));return {carrier,kind,site,state:conflict||pos.some(r=>site!==null&&r.site!==site)||pos.some(r=>neg.some(q=>q.site===r.site))||site!==null&&neg.some(r=>r.site===site)?"C":site!==null&&pos.some(r=>r.site===site)?"T":"U"};});}
 const fixed=[solve(n.anchor,n.rows),solve(d.anchor,d.rows)],fixedRef=[direct(n.anchor,n.rows),direct(d.anchor,d.rows)];assert(eq(fixed,fixedRef),"fixed N/D reference",fixed);
 const solCache=new Map();function answer(s,period,solver){const cacheKey=key([s.anchor,s.rows]),m=solver===solve?(solCache.has(cacheKey)?solCache.get(cacheKey):(()=>{const v=solve(s.anchor,s.rows);solCache.set(cacheKey,v);return v;})()):solver(s.anchor,s.rows);const state=(l,n,k,site)=>l?.find(r=>r.carrier===n&&r.kind===k&&r.site===site)?.state??"U",and=(a,b)=>[a,b].includes("C")?"C":a==="T"&&b==="T"?"T":"U";const a=s.anchor,scope=a?[a.root,(a.root+4)%12,(a.root+6)%12,(a.root+8)%12]:[],wu=a?state(m,"武曲","权",a.root):"U",cq=scope.includes(1)&&["文昌","文曲"].every(name=>f.physical.some(r=>r.name===name&&r.site===1&&r.value==="T"))?and(state(m,"文昌","忌",1),state(m,"文曲","科",1)):"U",donor=scope.includes(1)&&f.empty.some(r=>r.site===1&&r.value==="T")&&["天同","巨门"].every(name=>f.physical.some(r=>r.name===name&&r.site===(1+6)%12&&r.value==="T"));
 return {period,root:a?.root??null,marks:m,natalSolarKe:state(fixed[0],"太阳","科",9),decadeSolarJi:state(fixed[1],"太阳","忌",9),annualWuQuanAtLife:wu,annualChangQuAtOne:cq,donorTongJu:donor?"T":"U",permission:"U",event:"U",wholeDonor:"U",birthCycle:"U",evidence:s.rows};}
 const rowA=A.rows[0],rowB=B1.rows[0],negative=r=>({...r,value:"F"}),pA=packet("A",A,A.rows,1),pB=packet("B",B1,B1.rows,1),dup=packet("B-repeat",B1,B1.rows,1);
 const scenarios=[
 {id:"clean+duplicate",packets:[pA,pB,dup],expected:["T","T"]},
 {id:"old-late-correction",packets:[pA,pB,dup,packet("A-v2",A,[negative(rowA)],2)],expected:["C","T"]},
 {id:"current-late-correction",packets:[pA,pB,dup,packet("B-v2",B1,[negative(rowB)],2)],expected:["T","C"]},
 {id:"same-version-conflict",packets:[pA,pB,dup,packet("B-v1-neg",B1,[negative(rowB)],1)],expected:["T","C"]},
 {id:"untrusted-number",packets:[pA,pB,dup,packet("B-untrusted",B1,[negative(rowB)],99,"unverified")],expected:["T","C"]},
 {id:"restore-higher-version",packets:[pA,pB,dup,packet("B-v2",B1,[negative(rowB)],2),packet("B-v3",B1,[rowB],3)],expected:["T","T"]},
 {id:"different-source-no-overwrite",packets:[pA,pB,dup,packet("B-other-source",B1,[{...negative(rowB),source:"synthetic independent review"}],9)],expected:["T","C"]},
 {id:"unversioned-both",packets:[pA,packet("B-no-v",B1,B1.rows,null),packet("B-no-v-neg",B1,[negative(rowB)],null),packet("B-no-v-repeat",B1,B1.rows,null)],expected:["T","C"]},
 {id:"bad-chart-and-period",packets:[pA,pB,dup,packet("bad-row",B1,[{...negative(rowB),chart:"foreign"},{...negative(rowB),period:A.anchor.period}],99)],expected:["T","T"]},
 {id:"bad-anchor",packets:[pA,pB,dup,{...packet("bad-anchor",B1,[negative(rowB)],99),anchor:{...B1.anchor,root:8}}],expected:["T","T"]}
 ];
 function* perm(a){if(!a.length){yield [];return;}for(let j=0;j<a.length;j++)for(const b of perm(a.filter((_,i)=>i!==j)))yield [a[j],...b];}
 const pool=[],pi=new Map(),intern=x=>{const k=key(x);if(!pi.has(k)){pi.set(k,pool.length);pool.push(x);}return pi.get(k);};
 let sequences=0,prefixes=0,match=0,baselineMatch=0,oldIsolation=0,dupIsolation=0,first=null,unorderable=null,terminalStable=0,baselineTerm=0,arrivalTerm=0;
 const runs=[],stats=[],qfields=["annualWuQuanAtLife","annualChangQuAtOne","donorTongJu"],projection=a=>({period:a.period,root:a.root,marks:a.marks,...Object.fromEntries(qfields.map(k=>[k,a[k]])),evidence:a.evidence});
 for(const sc of scenarios){let terminal=null,group={id:sc.id,sequences:0,baselineTerminal:0,arrivalTerminal:0};for(const seq of perm(sc.packets)){sequences++;group.sequences++;const l=createRevisionLedger(f,trusted),history=[],trace=[];let prev=null,lastBase=null,lastArrival=null;
 for(const p of seq){const accepted=l.add(p);history.push(p);prefixes++;const actual=periods.map(q=>{const s=l.snapshot(q),b=batch(history,q);assert(eq({anchor:s.anchor,rows:s.rows},b),"indexed vs batch",s);return answer(s,q,solve);}),ref=periods.map(q=>answer(batch(history,q),q,direct)),base=periods.map(q=>answer(lastWrite(history,q),q,solve));const last=history.map(normalized).filter(x=>x.anchor).at(-1)?.anchor?.period??null;assert(eq(actual,ref),"actual position vs direct",actual);match++;baselineMatch+=Number(eq(base,ref));
 if(prev&&accepted.anchor?.period===periods[0]){assert(eq(actual[1],prev[1]),"old period cannot change current",p);oldIsolation++;}
 if(prev&&p.id.includes("repeat")&&history.slice(0,-1).some(x=>eq(normalized(x),normalized(p)))){assert(eq(actual,prev),"duplicate no change",p);dupIsolation++;}
 assert(actual.every(a=>a.permission==="U"&&a.event==="U"&&a.wholeDonor==="U"&&a.birthCycle==="U"&&a.natalSolarKe==="T"&&a.decadeSolarJi==="T"),"gates and fixed marks",actual);
 if(!first&&!eq(base,actual))first={scenario:sc.id,order:history.map(x=>x.id),actual,baseline:base};
 const w=periods.flatMap(q=>l.snapshot(q).witness);if(!unorderable&&w.some(x=>x.unorderable))unorderable={scenario:sc.id,order:history.map(x=>x.id),witness:w.find(x=>x.unorderable)};
 // Lossless replay: packet IDs reference immutable raw packets, every prefix records resolved marks, source rows, revision witnesses and actual cost.
 trace.push(intern({actual:actual.map(projection),base:base.map(projection),witness:w,cost:l.cost(),arrivalPeriod:last}));prev=actual;lastBase=base;lastArrival=last;
 }
 assert(eq([prev[0].annualWuQuanAtLife,prev[1].annualChangQuAtOne],sc.expected),"preset terminal expectation",prev);
 if(terminal===null)terminal=key(prev);assert(terminal===key(prev),"equivalent arrival permutations converge",prev);terminalStable++;
 const b=eq(lastBase,prev);baselineTerm+=Number(b);group.baselineTerminal+=Number(b);const a=lastArrival===periods[1];arrivalTerm+=Number(a);group.arrivalTerminal+=Number(a);
 runs.push({scenario:sc.id,order:seq.map(x=>x.id),trace});
 }stats.push(group);}
 assert(first!==null&&unorderable!==null,"negative witnesses exist",{first,unorderable});
 // Two independent fixed expected rows from E167, derived without packet IDs.
 const clean=createRevisionLedger(f,trusted);clean.add(pA);clean.add(pB);
 const r=periods.map(q=>answer(clean.snapshot(q),q,solve));
 assert(eq(r.map(a=>qfields.map(k=>a[k])),[["T","U","U"],["U","T","T"]]),"E167 clean projection",r);
 return {summary:{sourceGroups:1,sourceYearAnchors:2,scenarios:scenarios.length,sequences,prefixes,match,terminalStable,baselineMatch,baselineTerm,arrivalTerm,oldIsolation,dupIsolation,checks:checks.length,passed:checks.filter(x=>x.pass).length,positionCalls:solCache.size+2,tracePool:pool.length},stats,scenarios,first,unorderable,pool,runs};
}
