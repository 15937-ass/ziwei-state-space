import fs from 'node:fs';
function run(g,f){
 const R=Array.from({length:12},(_,i)=>i),mod=(x,m=12)=>(x%m+m)%m,key=JSON.stringify,actions=["STOP",...f.actions.map(a=>a[0])];
 const cell=(z,p)=>[z,z-1,z-3,z-4,z-5,z-8,4-z,5-z,6-z,7-z,8-z,9-z,10-z,14-z].flatMap((x,i)=>mod(x)===p?[i]:[]).join(",");
 const C=R.map(z=>R.map(p=>cell(z,p))),E=R.map(p=>R.filter(z=>C[z][p]===""));
 const score=pairs=>{const bins=new Map();for(const [z,p] of pairs){let s=C[z][p];if(!bins.has(s))bins.set(s,new Set());bins.get(s).add(z)}return Math.max(0,...Array.from(bins.values(),v=>v.size))};
 const pick=s=>Math.min(...s)===s[0]?["STOP"]:actions.filter((_,i)=>s[i]===Math.min(...s));
 const unconditional={ABS:E.map(a=>Math.max(1,a.length)),TRINE:[0,1,2,3].map(t=>score(R.flatMap(z=>R.filter(p=>p%4===t).map(p=>[z,p]))))};
 const emptyMarg={ABS:E.map(a=>a.length),TRINE:[0,1,2,3].map(t=>R.filter(z=>R.some(p=>p%4===t&&C[z][p]==="")).length)};
 let injectivity=0;for(const p of R){const a=R.map(z=>C[z][p]).filter(Boolean);if(new Set(a).size!==a.length)throw Error("nonempty collision");injectivity+=a.length;}
 const result={},all=[];
 for(const [stratum,rows] of Object.entries(g.packets)){
  const [mode,obs]=stratum.split("_"),m=mode==="ABS"?12:4,allow=v=>R.filter(x=>x%m===v);
  const stats={n:rows.length,reference:0,emptyMarginal:0,unconditionalWorst:0,conditional:0,parityRelativeMarginalUpper:0,matchedPairs:0,firstPair:null,exactDifficultyPairs:0,firstMarginalFailure:null};
  const buckets=new Map(),exact=new Map(),marginal=new Map();
  function add(map,k,r){if(!map.has(k))map.set(k,[]);map.get(k).push(r)}
  for(const r of rows){
   const [n,d,y,status,z,count,gold,best]=r,v=[n,d,y], ns=allow(n),ds=allow(d),ys=allow(y);
   const np=R.flatMap(a=>ns.filter(p=>obs!=="CONFLICT"&&(obs!=="EMPTY"||C[a][p]==="")).map(p=>[a,p]));
   const zz=R.filter(a=>np.some(x=>x[0]===a)),sc=[zz.length,...f.actions.map(([,k,o])=>score(k===1?np.map(([a,p])=>[a,mod(p+o)]):zz.flatMap(a=>allow(v[k-1]).map(p=>[a,mod(p+o)]))))];
   if(key(zz)!==key(z)||np.length*ds.length*ys.length!==count||key(sc)!==key(gold)||key(pick(sc))!==key(best))throw Error(stratum+key(v));
   stats.reference++;
   const p=v.map((a,i)=>mod(a+f.actions[i][2],m)),ms=p.map(x=>emptyMarg[mode][x]),u=p.map(x=>unconditional[mode][x]);
   const base=s=>zz.length<=1?"STOP":actions[1+s.indexOf(Math.min(...s))];
   const hit=best.includes(base(ms));stats.emptyMarginal+=Number(hit);stats.unconditionalWorst+=Number(best.includes(base(u)));
   if(!hit&&!stats.firstMarginalFailure)stats.firstMarginalFailure={row:r,marginal:ms,choice:base(ms)};
   let condition;
   if(mode==="ABS")condition=[zz.length,...p.map(x=>zz.length?Math.max(1,zz.filter(a=>E[x].includes(a)).length):0)];
   else {
    const nPairs=R.flatMap(a=>allow(n).filter(q=>obs!=="CONFLICT"&&(obs!=="EMPTY"||E[q].includes(a))).map(q=>[a,q]));
    const support=R.filter(a=>nPairs.some(x=>x[0]===a));
    condition=[support.length,score(nPairs.map(([a,q])=>[a,mod(q+2)])),...p.slice(1).map(t=>score(support.flatMap(a=>allow(t).map(q=>[a,q]))))];
   }
   if(key(condition)!==key(gold))throw Error("conditional "+stratum+key(v));
   stats.conditional+=Number(best.includes(pick(condition)[0]));
   add(buckets,key([n%2,d%2,y%2,mod(d-n,m),mod(y-n,m),zz.length,...ms,...u]),r);
   add(exact,key([zz.length,...gold]),r);add(marginal,key([zz.length,...ms,...u]),r);
   if(z.length)all.push({stratum,z,half:[...new Set(z.map(a=>a%6))].sort((a,b)=>a-b)});
  }
  const disjoint=(a,b)=>a[7].every(x=>!b[7].includes(x));
  const upper=map=>[...map.values()].reduce((s,arr)=>s+Math.max(...actions.map(a=>arr.filter(r=>r[7].includes(a)).length)),0);
  stats.parityRelativeMarginalUpper=upper(buckets);
  for(const arr of buckets.values()){
   const used=new Set();
   for(let i=0;i<arr.length;i++){let a=arr[i];if(used.has(i)||a[7].includes("STOP")||new Set(a.slice(0,3)).size!==3)continue;
    let j=arr.findIndex((b,j)=>j>i&&!used.has(j)&&!b[7].includes("STOP")&&new Set(b.slice(0,3)).size===3&&disjoint(a,b));
    if(j>=0){used.add(i);used.add(j);stats.matchedPairs++;if(!stats.firstPair)stats.firstPair=[a,arr[j]];}
   }
  }
  for(const arr of exact.values())if(arr.some(a=>arr.some(b=>disjoint(a,b))))stats.exactDifficultyPairs++;
  stats.marginalOnlyUpper=upper(marginal);stats.marginalOnlyBuckets=marginal.size;
  result[stratum]=stats;
 }
 function grouping(a){
  const counts=new Set(),half=new Set(),parent=R.slice(0,6);
  function root(x){while(parent[x]!==x)x=parent[x];return x}
  for(const r of a){counts.add(key(r.z));half.add(key(r.half));for(const x of r.half)parent[root(x)]=root(r.half[0]);}
  const components={};for(const r of a){let k=root(r.half[0]);components[k]=(components[k]||0)+1;}
  return {rows:a.length,exactCandidateGroups:counts.size,halfSupportEqualityGroups:half.size,halfSupportOverlapComponents:Object.values(components).sort((a,b)=>b-a),sourceGroups:a.length?1:0};
 }
 return {experiment:"E109",input_commit:"2d8d28465fe5e51f1bd6ae628991f8684357700d",emptySets:E,nonemptyInjectiveCells:injectivity,unconditional,emptyMarg,result,grouping:{all:grouping(all),empty:grouping(all.filter(r=>r.stratum.endsWith("_EMPTY"))),absEmpty:grouping(all.filter(r=>r.stratum==="ABS_EMPTY")),trineEmpty:grouping(all.filter(r=>r.stratum==="TRINE_EMPTY")),unknown:grouping(all.filter(r=>r.stratum.endsWith("_UNKNOWN")))}};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const r=run(read('./E108.json'),read('./E108_fixture.json'));
if(process.argv.includes('--check')){if(JSON.stringify(r)!==JSON.stringify(read('./E109.json')))throw Error('result mismatch');console.log('E109 OK')}else console.log(JSON.stringify(r,null,2));
