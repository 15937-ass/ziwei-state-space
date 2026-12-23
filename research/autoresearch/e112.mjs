import fs from 'node:fs';
function run(idx,csv,fix){
 const R=[...Array(12).keys()],B="子丑寅卯辰巳午未申酉戌亥",mod=x=>(x%12+12)%12,key=JSON.stringify,eq=(a,b)=>key(a)===key(b);
 const C=R.map(z=>R.map(p=>fix.offsets.flatMap((o,i)=>mod((i<6?z:4-z)+o)===p?[fix.stars[i]]:[]).sort()));
 const T=R.map(()=>R.map(()=>[]));let mapped=0;for(const line of csv.trim().split("\n").slice(1)){const [id,name]=line.split(",");for(const s of idx[id]){T[B.indexOf(s[0])][B.indexOf(s[1])]=name.replace("独坐","").match(/../gu).sort();mapped++}}
 if(mapped!==120||!eq(C,T))throw Error("table");
 const row=(layer,role,kind,stars,source)=>({layer,role,kind,stars:[...stars].sort(),source});
 const packets=[],meta=[];
 function add(roots,records,group){packets.push({roots,records});meta.push(group)}
 const root=[0,4,8],known=root.map(x=>[x]),resid=x=>R.filter(a=>a%4===x%4);
 const e=(layer,p)=>row(layer,mod(root[layer]-p),"complete",[],"s"+layer);
 for(let a=0;a<12;a++)for(let b=a+1;b<12;b++)for(let d=b+1;d<12;d++)add(known,[e(0,a),e(1,b),e(2,d)],"absolute_empty");
 for(let z of R)for(let n of [0,1,4,7]){
  const roots=[resid(n),[4],[8]],rs=[0,2,4].map((role,i)=>row(0,role,"complete",T[z][mod(n-role)],"s"+i));
  add(roots,rs,"shared_root_legal");
  const altered=rs.map(x=>({...x,stars:[...x.stars]}));altered[2]={...altered[2],stars:T[mod(z+1)][mod(n-4)]};add(roots,altered,"shared_root_inject");
  const mix=[row(0,0,"complete",T[z][n],"s0"),row(0,2,"partial",T[z][mod(n-2)].slice(0,1),"s1"),row(1,1,"partial",T[z][3].slice(0,1),"s2")];
  add(roots,mix,"mixed_legal");add(roots,mix.map((x,i)=>i===2?{...x,stars:T[mod(z+3)][3].slice(0,1)}:x),"mixed_inject");
 }
 for(let a=0;a<12;a++)for(let b=a+1;b<12;b++)for(let d=b+1;d<12;d++)for(let t=0;t<4;t++)add([resid(t),[4],[8]],[a,b,d].map((r,i)=>row(0,r,"complete",[],"s"+i)),"shared_empty");
 for(let z of R){
  let a=row(0,0,"complete",T[z][0],"s0"),b=row(1,0,"complete",T[z][4],"s1");
  add(known,[a,b,row(2,0,"missing",[],"s2")],"missing");
  add(known,[a,b,row(2,0,"borrowed",["紫微"],"s2")],"unsupported");
  add(known,[a,b,{...a}],"duplicate");
  add(known,[a,b,row(2,0,"partial",[],"s2")],"empty_partial");
 }
 // Copy a conflicting source: two distinct record-level cores, one source-level core.
 for(const roots of [[resid(1),[4],[8]],[resid(3),[4],[8]]]){
  const rs=[0,1,2].map((r,i)=>row(0,r,"complete",[],"s"+i));add(roots,[...rs,{...rs[0]}],"duplicate_conflict");
 }
 const supported=r=>r.kind==="complete"||r.kind==="partial";
 function match(cell,r){return r.kind==="complete"?eq(cell,r.stars):r.stars.every(s=>cell.includes(s))}
 function solve(q,mask){const out=[];for(const z of R){let domains=q.roots.map((a,l)=>a.filter(m=>q.records.every((r,i)=>!(mask&(1<<i))||!supported(r)||r.layer!==l||match(C[z][mod(m-r.role)],r))));for(const n of domains[0])for(const d of domains[1])for(const y of domains[2])out.push([z,n,d,y])}return out}
 function ref(q,mask){const out=[];for(const z of R)for(const n of q.roots[0])for(const d of q.roots[1])for(const y of q.roots[2]){const a=[n,d,y];let ok=true;for(let i=0;i<q.records.length;i++){const r=q.records[i];if(!(mask&(1<<i))||!supported(r))continue;const cell=T[z][mod(a[r.layer]-r.role)];if(r.kind==="complete"?(cell.length!==r.stars.length||!cell.every(s=>r.stars.includes(s))):!r.stars.every(s=>cell.includes(s))){ok=false;break}}if(ok)out.push([z,n,d,y])}return out}
 function evaluate(q){
  const n=q.records.length,M=(1<<n)-1,A=[],G=[];for(let m=0;m<=M;m++){A.push(solve(q,m));G.push(ref(q,m));if(!eq(A[m],G[m]))throw Error("candidate "+key(q)+m)}
  function cores(a){return a.flatMap((v,m)=>m&&!v.length&&q.records.every((_,i)=>!(m&(1<<i))||a[m^(1<<i)].length)?[m]:[])}
  const ca=cores(A),cg=G.flatMap((v,m)=>m&&!v.length&&!G.some((u,k)=>k!==m&&(k&m)===k&&!u.length)?[m]:[]);
  if(!eq(ca,cg))throw Error("cores");
  const full=A[M],anchor=[...new Set(full.map(x=>x[0]))],status=!full.length?"conflict":full.length===1?"unique":"multi";
  const sources=[...new Set(q.records.map(r=>r.source))].sort(),K=(1<<sources.length)-1,sourceMasks=Array.from({length:K+1},(_,m)=>q.records.reduce((s,r,i)=>s|((m&(1<<sources.indexOf(r.source)))?1<<i:0),0));
  const sc=sourceMasks.flatMap((v,m)=>m&&!A[v].length&&sources.every((_,i)=>!(m&(1<<i))||A[sourceMasks[m^(1<<i)]].length)?[m]:[]);
  const sg=sourceMasks.flatMap((v,m)=>m&&!G[v].length&&!sourceMasks.some((u,k)=>k!==m&&(k&m)===k&&!G[u].length)?[m]:[]);
  if(!eq(sc,sg))throw Error("source cores");
  return {status,candidates:full,anchors:anchor,cores:ca.map(m=>({mask:m,records:q.records.flatMap((r,i)=>m&(1<<i)?[i]:[]),deletions:q.records.flatMap((r,i)=>m&(1<<i)?[{removed:i,witness:A[m^(1<<i)][0]}]:[])})),sourceCores:sc.map(m=>({sources:sources.filter((_,i)=>m&(1<<i)),deletions:sources.flatMap((s,i)=>m&(1<<i)?[{removed:s,witness:A[sourceMasks[m^(1<<i)]][0]}]:[])})),singlePass:q.records.every((_,i)=>A[1<<i].length>0),pairPass:q.records.every((_,i)=>q.records.every((_,j)=>A[(1<<i)|(1<<j)].length>0)),unsupported:q.records.flatMap((r,i)=>!supported(r)&&r.kind!=="missing"?[i]:[]),missing:q.records.flatMap((r,i)=>r.kind==="missing"?[i]:[]),sourceCount:sources.length,subsetChecks:M+1,sourceSubsetChecks:K+1};
 }
 const stats={},details=[],sameShape=new Map(),witness={},legalExample={};let perm=0,dup=0,drop=0,subsetChecks=0,cores=0,del=0,sourceCoreChecks=0,sourceCores=0,anchorMulti=0;
 for(let i=0;i<packets.length;i++){
  const q=packets[i],g=meta[i],r=evaluate(q),a=stats[g]??={n:0,unique:0,multi:0,conflict:0,singleMiss:0,pairMiss:0,unsupported:0,missing:0,cores:0};
  a.n++;a[r.status]++;if(r.status==="conflict"){a.singleMiss+=Number(r.singlePass);a.pairMiss+=Number(r.pairPass)}a.unsupported+=Number(r.unsupported.length>0);a.missing+=Number(r.missing.length>0);a.cores+=r.cores.length;subsetChecks+=r.subsetChecks;cores+=r.cores.length;del+=r.cores.reduce((s,x)=>s+x.deletions.length,0);sourceCoreChecks+=r.sourceSubsetChecks;sourceCores+=r.sourceCores.length;anchorMulti+=Number(r.anchors.length>1);
  let shape=key([q.roots.map(a=>a.length),q.records.map(r=>[r.layer,r.kind,r.stars.length])]);if(!sameShape.has(shape))sameShape.set(shape,{});const sh=sameShape.get(shape);sh[r.status]=(sh[r.status]||0)+1;
  const rev={...q,records:[...q.records].reverse()},rr=evaluate(rev);
  const canon=cs=>cs.map(c=>key(c.records.map(j=>q.records[j]).map(key).sort())).sort();
  const revCore=rr.cores.map(c=>key(c.records.map(j=>rev.records[j]).map(key).sort())).sort();
  if(!eq(r.candidates,rr.candidates)||!eq(canon(r.cores),revCore)||!eq(r.sourceCores,rr.sourceCores))throw Error("perm");perm++;
  if(q.records.some((r,i)=>q.records.slice(0,i).some(a=>eq(a,r)))){const dq={...q,records:q.records.filter((r,i)=>q.records.findIndex(a=>eq(a,r))===i)},dr=evaluate(dq);if(!eq(r.candidates,dr.candidates)||!eq(r.sourceCores,dr.sourceCores))throw Error("dedup");dup++;}
  if(r.cores.length){let j=r.cores[0].records[0];let dq={...q,records:q.records.map((r,i)=>i===j?{...r,kind:"missing",stars:[]}:r)};if(!evaluate(dq).candidates.length&&r.cores.length===1)throw Error("single core drop");drop++}
  if(r.status==="conflict"&&r.pairPass&&!witness[g])witness[g]={q,r};
  if(r.status!=="conflict"&&!legalExample[shape])legalExample[shape]={q,r};
  details.push({group:g,q,r});
 }
 const shapeUpper=[...sameShape.values()].reduce((s,x)=>s+Math.max(x.unique||0,x.multi||0,x.conflict||0),0);
 const conflictShapeUpper=[...sameShape.values()].reduce((s,x)=>s+Math.max((x.unique||0)+(x.multi||0),x.conflict||0),0);
 const matched=Object.entries(witness).flatMap(([g,x])=>{const q=x.q,shape=key([q.roots.map(a=>a.length),q.records.map(r=>[r.layer,r.kind,r.stars.length])]);return legalExample[shape]?[{group:g,legal:legalExample[shape],conflict:x}]:[]});
 return {experiment:"E112",input_commit:"a23b9202736d08ce5c0beebe92920c0198953bca",stats,summary:{packets:packets.length,subsetChecks,cores,deletionWitnesses:del,sourceCoreChecks,sourceCores,permutationChecks:perm,dedupChecks:dup,dropChecks:drop,shapeUpper,conflictShapeUpper,shapeGroups:sameShape.size,anchorMulti,uniquePackets:new Set(packets.map(key)).size},witness,matched,details};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const f=read('./E112_fixture.json');const r=run(f.idx,'id,name\n'+f.csv,f);
if(process.argv.includes('--check')){if(JSON.stringify(r)!==JSON.stringify(read('./E112.json')))throw Error('result mismatch');console.log('E112 OK')}else console.log(JSON.stringify(r,null,2));
