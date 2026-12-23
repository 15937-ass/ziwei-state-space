import fs from 'node:fs';
function run(f){
 const R=Array.from({length:12},(_,i)=>i),mod=(x,n=12)=>(x%n+n)%n,key=x=>JSON.stringify(x),eq=(a,b)=>key(a)===key(b),assert=(x,m)=>{if(!x)throw Error(m)},uniq=a=>[...new Set(a)].sort((a,b)=>a-b);
 const charts=R.map(z=>R.map(p=>f.offsets.flatMap((o,i)=>mod((i<6?z:4-z)+o)===p?[i]:[]).join(",")));
 function refCell(z,p){const positions=[z,z-1,z-3,z-4,z-5,z-8,4-z,5-z,6-z,7-z,8-z,9-z,10-z,14-z];return positions.flatMap((x,i)=>mod(x)===p?[i]:[]).join(",")}
 for(let z of R)for(let p of R)assert(charts[z][p]===refCell(z,p),"layout");
 const actions=["STOP",...f.actions.map(a=>a[0])],states=[];
 for(let z of R)for(let n of R)for(let d of R)for(let y of R)states.push([z,n,d,y]);
 function referenceGroups(mode,obs){const out=new Map();for(const r of states){if(obs==="CONFLICT"||(obs==="EMPTY"&&refCell(r[0],r[1])!==""))continue;const v=r.slice(1).map(x=>mode==="ABS"?x:x%4),k=key(v);if(!out.has(k))out.set(k,[]);out.get(k).push(r);}return out;}
 function solve(v,mode,obs){
  const allowed=v.map(x=>mode==="ABS"?[x]:R.filter(y=>y%4===x)),out=[];
  if(obs==="CONFLICT")return out;
  for(let z of R)for(let n of allowed[0]){if(obs==="EMPTY"&&charts[z][n]!=="")continue;for(let d of allowed[1])for(let y of allowed[2])out.push([z,n,d,y]);}return out;
 }
 const best=(scores,n)=>Math.min(...scores)===n?["STOP"]:actions.filter((a,i)=>scores[i]===Math.min(...scores));
 function score(rs){const n=uniq(rs.map(r=>r[0])).length,scores=[n];for(const [name,k,o] of f.actions){let bins=new Map();for(const r of rs){let v=charts[r[0]][mod(r[k]+o)];if(!bins.has(v))bins.set(v,new Set());bins.get(v).add(r[0]);}scores.push(Math.max(0,...[...bins.values()].map(x=>x.size)));}return {scores,best:best(scores,n)}}
 function scoreRef(rs){let scores=[uniq(rs.map(r=>r[0])).length];for(const [name,k,o] of f.actions){let values=[...new Set(rs.map(r=>refCell(r[0],mod(r[k]+o))))],worst=0;for(const v of values){let possible=R.filter(z=>rs.some(r=>r[0]===z&&refCell(z,mod(r[k]+o))===v));worst=Math.max(worst,possible.length);}scores.push(worst);}return {scores,best:best(scores,scores[0])}}
 const summary={},packets=[],witnesses=[],compact={};
 for(const mode of ["ABS","TRINE"])for(const obs of ["EMPTY","UNKNOWN","CONFLICT"]){
  const gold=referenceGroups(mode,obs),D=mode==="ABS"?R:[0,1,2,3],rows=[];
  for(let n of D)for(let d of D)for(let y of D){
   let v=[n,d,y],rs=solve(v,mode,obs),rr=gold.get(key(v))??[];
   assert(eq(rs,rr),"candidate "+mode+obs+key(v));
   let a=score(rs),b=scoreRef(rr);assert(eq(a,b),"score "+mode+obs+key(v));
   let z=uniq(rs.map(r=>r[0])),status=z.length===0?"CONFLICT":z.length===1?"UNIQUE":"MULTI";
   const directBest=z.length>1?["DIRECT_TIANJI"]:["STOP"],directWorst=z.length?1:0;
   if(z.length>1){let bins=new Map();for(const r of rr){let q=mod(r[0]-1);if(!bins.has(q))bins.set(q,new Set());bins.get(q).add(r[0]);}assert(Math.max(...[...bins.values()].map(s=>s.size))===1,"direct bijection")}
   rows.push({v,mode,obs,status,z,candidates:rs.length,...a,directBest,directWorst});
  }
  const freq={},status={},fixed=Object.fromEntries(actions.map(x=>[x,0])),bucket=new Map();
  for(const r of rows){let k=r.best.join("|");freq[k]=(freq[k]??0)+1;status[r.status]=(status[r.status]??0)+1;for(const a of actions)fixed[a]+=Number(r.best.includes(a));let v=r.v,m=mode==="ABS"?12:4,feature=key([...v.map(x=>x%2),mod(v[1]-v[0],m),mod(v[2]-v[0],m)]);if(!bucket.has(feature))bucket.set(feature,[]);bucket.get(feature).push(r);}
  let parityRel=0;for(const arr of bucket.values())parityRel+=Math.max(...actions.map(a=>arr.filter(r=>r.best.includes(a)).length));
  let distinctPairs=[],paired=new Set(),pairGroups=0;
  for(const arr of bucket.values()){let hit=false;for(const a of arr){if(paired.has(key(a.v))||a.best.includes("STOP")||new Set(a.v).size!==3)continue;let b=arr.find(b=>!paired.has(key(b.v))&&new Set(b.v).size===3&&!b.best.includes("STOP")&&a.best.every(x=>!b.best.includes(x)));if(b){hit=true;paired.add(key(a.v));paired.add(key(b.v));distinctPairs.push([a,b]);}}pairGroups+=Number(hit)}
  const pairN=distinctPairs.length*2,pairedBest=pairN?Math.max(...actions.map(a=>distinctPairs.flat().filter(r=>r.best.includes(a)).length)):0;
  const sk=mode+"_"+obs;
  summary[sk]={n:rows.length,status,freq,fixed,templateUpper:Math.max(...Object.values(fixed)),parityRelUpper:parityRel,buckets:bucket.size,directUnique:rows.filter(r=>r.status==="MULTI").length,referenceAgreed:rows.length,pairs:distinctPairs.length,pairGroups,pairN,pairedBest,pairedUpperPerPair:distinctPairs.length,firstPair:distinctPairs[0]??null};
  packets.push(...rows);
  compact[sk]=rows.map(r=>[...r.v,r.status,r.z,r.candidates,r.scores,r.best]);
  if(distinctPairs.length)witnesses.push({stratum:sk,pairs:distinctPairs.map(p=>p.map(x=>x.v))});
 }
 const groupWitness=f.managementWitness.map(n=>{let d=mod(n+2),z=R.filter(z=>charts[z][n]===""&&charts[z][d]==="");return {n,d,z,candidates:z.length*12,best:z.length===1?"STOP":"DIRECT_TIANJI"}});
 assert(eq(groupWitness.map(x=>x.z),[[11],[0,10],[5],[4,6]]),"management witness");
 const pair=[[1,9,3],[3,11,5]].map(v=>packets.find(r=>r.mode==="ABS"&&r.obs==="EMPTY"&&eq(r.v,v)));
 assert(pair.every(r=>r&&r.status==="MULTI"&&!r.best.includes("STOP"))&&pair[0].best.every(a=>!pair[1].best.includes(a)),"witness");
 return {experiment:"E108",input_commit:f.input_commit,domain:states.length,layoutChecks:144,summary,groupWitness,pair,witnesses,packetColumns:["N","D","Y","status","anchor_candidates","state_count","scores_STOP_N_D_Y","best"],packets:compact,limits:["Public development; offsets chosen after exploratory search, no model or private holdout.","Trine view returns named star list at actual hidden layer-relative cell, not its coordinate. Candidate states abstract, not real calendars.","Pairs share chart family and source; no independent groups or leakage-free split claimed; parity/relative score is in-sample upper bound.","Conflict synthetic contradictory complete cell claims; no legal state. STOP on conflict/known/no improvement, not same status.","Two JS implementations share formulas, not independent source or model; no semantic training."]};
}
const f=JSON.parse(fs.readFileSync(new URL('./E108_fixture.json',import.meta.url),'utf8'));const r=run(f);if(process.argv.includes('--check')){const expected=JSON.parse(fs.readFileSync(new URL('./E108.json',import.meta.url),'utf8'));if(JSON.stringify(r)!==JSON.stringify(expected))throw Error('result mismatch');console.log('E108 OK')}else console.log(JSON.stringify(r,null,2));
