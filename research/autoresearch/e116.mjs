import fs from 'node:fs';
function run(f,e,fx){
 const R=Array.from({length:12},(_,i)=>i),B="子丑寅卯辰巳午未申酉戌亥",mod=x=>(x%12+12)%12,key=JSON.stringify,eq=(a,b)=>key(a)===key(b),U=a=>[...new Set(a)].sort((a,b)=>a-b),sort=a=>[...a].sort();
 const C=R.map(z=>R.map(p=>f.offsets.flatMap((o,i)=>mod((i<6?z:4-z)+o)===p?[f.stars[i]]:[]).sort()));
 const T=R.map(z=>R.map(p=>[]));for(const l of f.csv.split("\n")){const [id,name]=l.split(",");for(const s of f.idx[id])T[B.indexOf(s[0])][B.indexOf(s[1])]=name.replace("独坐","").match(/../gu).sort()}
 if(!eq(C,T))throw Error("tables");
 const S=R.flatMap(z=>R.flatMap(n=>R.flatMap(d=>R.map(y=>[z,n,d,y]))));
 const match=(z,m,a,table)=>{let p=mod(m-a.role);return (a.p===null||p===a.p)&&(a.stars===null||eq(sort(a.stars),table[z][p]))};
 function solve(a){return R.flatMap(z=>{let g=[1,2,3].map(l=>R.filter(m=>a.filter(v=>v.layer===l).every(v=>match(z,m,v,C))));return g[0].flatMap(n=>g[1].flatMap(d=>g[2].map(y=>[z,n,d,y])))})}
 let tests=0;function check(a){let s=solve(a),ref=S.filter(x=>a.every(v=>match(x[0],x[v.layer],v,T)));tests++;if(!eq(s,ref))throw Error("candidate");return s}
 const describe=s=>({n:s.length,roots:[0,1,2,3].map(i=>U(s.map(x=>x[i]))),orbits:U(s.map(x=>x[0]%6)),example:s[0]??null});
 const A=fx.observations.filter(x=>x.id.startsWith("A-")),D=fx.observations.filter(x=>x.id.startsWith("B-")),rows=[],full={};
 for(const [id,a] of [["A",A],["B",D]]){
  let s=check(a);full[id]=s;let variants=[];
  for(const v of a){let h=check(a.filter(x=>x.id!==v.id));variants.push({id:"omit-"+v.id,...describe(h)});let dup=check([...a,v]);if(!eq(dup,s))throw Error("copy");variants.push({id:"copy-"+v.id,...describe(dup)})}
  for(const l of [1,2,3]){let v=check(a.filter(x=>x.layer!==l));variants.push({id:"omit-layer-"+l,...describe(v)})}
  const swap=a.map(x=>x.layer===2?{...x,layer:3}:x.layer===3?{...x,layer:2}:x);const v=check(swap),anchor=check([...a,...swap.filter(x=>x.layer!==1)]);variants.push({id:"swap-free",...describe(v)},{id:"swap-anchored",...describe(anchor)});
  rows.push({id,full:describe(s),variants})
 }
 const prior=[];for(const c of e.cases){for(const l of c.scope==="D_or_Y"?[2,3]:[3]){let a=[{...c.n,layer:1,role:0},...(c.d?[{...c.d,layer:2,role:0}]:[]),{...c.t,layer:l,role:0}];prior.push({id:c.id+":"+l,summary:describe(check(a))});}}
 const literal=e.cases.find(x=>x.id==="II-A-literal"),masked=check([{...literal.n,layer:1,role:0}]);
 const maskset=new Set(masked.map(key));const overlap=Object.entries(full).map(([id,s])=>{const hits=s.filter(x=>maskset.has(key(x)));return {id,with:"E115 II-A-literal n-only (existing omission/subset)",count:hits.length,example:hits[0]??null}});
 const sameGraph=[{a:"E115",b:"A",kind:"candidate-overlap",witness:overlap[0].example},{a:"E115",b:"B",kind:"candidate-overlap",witness:overlap[1].example}];
 if(overlap.some(x=>!x.count))throw Error("expected concrete bridge missing");
 return {experiment:"E116",input_commit:fx.input_commit,tests,rows,prior,masked:describe(masked),overlap,grouping:{fullAnchorOrbits:{E115:U(prior.flatMap(x=>x.summary.orbits)),A:describe(full.A).orbits,B:describe(full.B).orbits},samePageAndFigures:"E115 one source page; A figures 1–3 one chart; B figure 6 one chart",crossSourceDirectQuoteForThisTask:"not established",sharedAuthorAndTable:true,edges:sameGraph,conservativeComponents:[["E115","A","B"]],eligibleIsolatedGroups:0,independentGold:0,independentPreferences:0},controls:{A_natalToDecade:rows[0].full.example,sourceAnchoredWrongLayerRejected:rows.every(r=>r.variants.find(v=>v.id==="swap-anchored").n===0),freeSwapLegal:rows.every(r=>r.variants.find(v=>v.id==="swap-free").n>0),B_missingNatalPreserved:rows[1].full.roots[1].length===12}};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const r=run(read('./E112_fixture.json'),read('./E115_fixture.json'),read('./E116_fixture.json'));
if(process.argv.includes('--check')){if(JSON.stringify(r)!==JSON.stringify(read('./E116.json')))throw Error('result mismatch');console.log('E116 OK')}else console.log(JSON.stringify(r,null,2));
