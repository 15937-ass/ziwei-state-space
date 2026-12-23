import fs from 'node:fs';
function run(g,f){
 const R=Array.from({length:12},(_,i)=>i),mod=x=>(x%12+12)%12,key=JSON.stringify;
 const C=R.map(z=>R.map(p=>f.offsets.flatMap((o,i)=>mod((i<6?z:4-z)+o)===p?[i]:[]).join(",")));
 const explicit=(z,p)=>[z,z-1,z-3,z-4,z-5,z-8,4-z,5-z,6-z,7-z,8-z,9-z,10-z,14-z].flatMap((q,i)=>mod(q)===p?[i]:[]).join(",");
 for(let z of R)for(let p of R)if(C[z][p]!==explicit(z,p))throw Error("layout");
 const pop=m=>[0,1,2].filter(i=>m&(1<<i)).length,unique=rs=>new Set(rs.map(r=>r.z)).size;
 function groups(rs,m){const out=new Map();for(const r of rs){let k=key(r.a.filter((_,i)=>m&(1<<i)));if(!out.has(k))out.set(k,[]);out.get(k).push(r)}return [...out.values()]}
 function worst(rs,m){return Math.max(0,...groups(rs,m).map(unique))}
 function depth(rs,m){if(unique(rs)<=1)return 0;if(!m)return 4;let best=4;for(let i=0;i<3;i++)if(m&(1<<i)){let b=groups(rs,1<<i);if(b.length<2)continue;best=Math.min(best,1+Math.max(...b.map(x=>depth(x,m^(1<<i)))))}return best}
 function pairs(rs){const masks=new Set(),samePair=[];for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++)if(rs[i].z!==rs[j].z){let diff=0;for(let k=0;k<3;k++)if(rs[i].a[k]!==rs[j].a[k])diff|=1<<k;masks.add(diff);if(!diff&&!samePair.length)samePair.push(rs[i],rs[j])}return {masks:[...masks],samePair}}
 const separates=(ms,m)=>ms.every(x=>(x&m)!==0);
 const summary={},witness={},results={},gain=[];
 for(const [s,rows] of Object.entries(g.packets)){
  const [mode,obs]=s.split("_"),allow=v=>mode==="ABS"?[v]:R.filter(x=>x%4===v);
  const counts={packets:rows.length,states:0,conflict:0,unique:0,guaranteedOne:0,budgetOnlyTwo:0,budgetOnlyThree:0,impossibleAll:0,adaptiveBetter:0,oneActionAgreement:0,allSubsetPairAgreement:0,depthAgreement:0,fullAnswerBuckets:0,ambiguousFullBuckets:0,ambiguousFullStates:0,absTianjiResolves:0};
  const examples={},detail=[];
  for(const row of rows){
   const [n,d,y,status,z,num,scores,best]=row,rs=[];
   if(obs!=="CONFLICT")for(const a of R)for(const b of allow(n))if(obs!=="EMPTY"||C[a][b]==="")for(const c of allow(d))for(const e of allow(y)){
    const state=[a,b,c,e];rs.push({z:a,state,a:f.actions.map(([,i,o])=>C[a][mod(state[i]+o)])});
   }
   if(rs.length!==num||key([...new Set(rs.map(x=>x.z))])!==key(z))throw Error("candidate");
   counts.states+=rs.length;
   const w=Array.from({length:8},(_,i)=>worst(rs,i));if(key([w[0],w[1],w[2],w[4]])!==key(scores))throw Error("score");
   counts.oneActionAgreement++;
   if(!rs.length){counts.conflict++;continue}
   const {masks,samePair}=pairs(rs);
   for(let m=0;m<8;m++)if((w[m]<=1)!==separates(masks,m))throw Error("pair cross-check");
   counts.allSubsetPairAgreement+=8;
   const feasible=w.map((x,m)=>x<=1?pop(m):4),fixed=Math.min(...feasible),adaptive=depth(rs,7);
   if(adaptive>fixed||((adaptive===4)!==(fixed===4)))throw Error("depth");
   // Independent depth criterion: pair separation, with response-specific second query.
   const possibleFirst=[];
   for(let i=0;i<3;i++){const children=groups(rs,1<<i),choices=[];let ok=true;
    for(const child of children){const ms=pairs(child).masks;
     const next=ms.length?[0,1,2].filter(j=>i!==j&&separates(ms,1<<j)):[-1];
     if(!next.length){ok=false;break}
     choices.push({reply:child[0].a[i],anchors:[...new Set(child.map(x=>x.z))],next});
    }
    if(ok)possibleFirst.push({first:i,choices});
   }
   const depthRef=!masks.length?0:[1,2,4].some(m=>separates(masks,m))?1:possibleFirst.length?2:separates(masks,7)?3:4;
   if(depthRef!==adaptive)throw Error("depth reference");counts.depthAgreement++;
   let label=adaptive===0?"unique":adaptive===1?"guaranteedOne":adaptive===2?"budgetOnlyTwo":adaptive===3?"budgetOnlyThree":"impossibleAll";
   counts[label]++;counts.adaptiveBetter+=Number(adaptive<fixed);
   for(const b of groups(rs,7)){counts.fullAnswerBuckets++;if(unique(b)>1){counts.ambiguousFullBuckets++;counts.ambiguousFullStates+=b.length}}
   if(new Set(rs.map(x=>mod(x.z-1))).size!==unique(rs))throw Error("inverse");
   counts.absTianjiResolves++;
   const exemplar={v:[n,d,y],anchors:z,num,w,fixed,adaptive,samePair,oneFail:f.actions.map((_,i)=>groups(rs,1<<i).find(b=>unique(b)>1)?.[0]?.a[i]??null)};
   if(!examples[label])examples[label]=exemplar;
   if(adaptive<fixed)gain.push({stratum:s,...exemplar,possibleFirst});
   detail.push([[n,d,y],w,fixed,adaptive]);
  }
  summary[s]=counts;witness[s]=examples;results[s]=detail;
 }
 return {experiment:"E110",input_commit:"bbce3100becf6f56fbd438627f1fb8f569d0e2e6",maskOrder:[0,1,2,3,4,5,6,7],actionOrder:f.actions.map(a=>a[0]),depthSentinel:4,summary,witness,gain,results};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const r=run(read('./E108.json'),read('./E108_fixture.json'));
if(process.argv.includes('--check')){if(JSON.stringify(r)!==JSON.stringify(read('./E110.json')))throw Error('result mismatch');console.log('E110 OK')}else console.log(JSON.stringify(r,null,2));
