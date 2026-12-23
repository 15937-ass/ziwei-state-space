import fs from 'node:fs';
function experiment(){
 const mod=x=>(x%12+12)%12,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),assert=(x,msg)=>{if(!x)throw Error(msg||"assert")};
 const ming=["贪狼","巨门","禄存","文曲","廉贞","武曲","破军","武曲","廉贞","文曲","禄存","巨门"];
 const shen=["火星","天相","天梁","天同","文昌","天机","火星","天相","天梁","天同","文昌","天机"];
 const phases=["长生","沐浴","冠带","临官","帝旺","衰","病","死","墓","绝","胎","养"];
 const start={2:8,3:11,4:5,5:8,6:2};
 const rows=[];let forward=0,roundtrip=0,wrongDirection=0,shiftFull=0,shiftSingle=0,maskChecks=0,maskGroups=0;
 for(const k of [2,3,4,5,6])for(const d of [1,-1]){
  let p=phases.map((_,j)=>mod(start[k]+d*j)),q=[start[k]];for(let j=1;j<12;j++)q.push(mod(q[j-1]+d));
  assert(eq(p,q)&&new Set(p).size===12);forward+=12;
  for(let j=0;j<12;j++){assert(mod(d*(p[j]-start[k]))===j);roundtrip++;if(p[j]!==mod(start[k]-d*j))wrongDirection++}
  rows.push({k,d,p});
 }
 const hist=a=>{const h={};for(const n of a)h[n]=(h[n]||0)+1;return h};
 const groups=(rs,fn)=>{const g=new Map();for(const r of rs){let key=JSON.stringify(fn(r));if(!g.has(key))g.set(key,[]);g.get(key).push(r)}return g};
 const stat=(rs,fn)=>{let g=groups(rs,fn);return {classes:g.size,hist:hist([...g.values()].map(x=>x.length)),unique_inputs:[...g.values()].filter(x=>x.length===1).length}};
 const lrows=ming.map((v,b)=>({b,ming:v,shen:shen[b]}));
 const lordGroups={ming:stat(lrows,r=>r.ming),shen:stat(lrows,r=>r.shen),both:stat(lrows,r=>[r.ming,r.shen]),collisions:[...groups(lrows,r=>[r.ming,r.shen]).values()].filter(x=>x.length>1).map(a=>a.map(r=>r.b))};
 let schoolDiff=0,schoolSame=0;const first=[];
 for(let b=0;b<12;b++)for(let m=1;m<=12;m++)for(let h=0;h<12;h++){let M=mod(m+1-h);if(ming[b]!==ming[M]){schoolDiff++;if(first.length<3)first.push({b,m,h,M,year_branch_lord:ming[b],ming_palace_lord:ming[M]})}else schoolSame++}
 const maskHist={},fullMasks=[],minSingle=[],minPair=[];
 for(let mask=0;mask<4096;mask++){
  let fn=r=>r.p.filter((_,j)=>mask>>j&1),g=groups(rows,fn);
  maskGroups+=g.size;maskHist[g.size]=(maskHist[g.size]||0)+1;
  for(const r of rows){let c=g.get(JSON.stringify(fn(r))),ref=rows.filter(t=>r.p.every((v,j)=>!(mask>>j&1)||v===t.p[j]));assert(eq(c,ref)&&c.includes(r));maskChecks++}
  if(g.size===8)fullMasks.push(mask)
 }
 for(const m of fullMasks){let bits=phases.filter((_,j)=>m>>j&1);if(!fullMasks.some(n=>n!==m&&(n&m)===n)){if(bits.length===1)minSingle.push(bits);else if(bits.length===2)minPair.push(bits);else throw Error("unexpected higher minimal mask")}}
 for(const r of rows)for(let j=0;j<12;j++){let p=[...r.p];p[j]=mod(p[j]+1);if(rows.some(t=>t.p[j]===p[j]))shiftSingle++;assert(!rows.some(t=>eq(t.p,p)));shiftFull++}
 const single=phases.map((n,j)=>({name:n,...stat(rows,r=>r.p[j])}));
 const missingDirection=Object.keys(start).map(k=>({bureau:Number(k),certain:phases.filter((_,j)=>mod(start[k]+j)===mod(start[k]-j))}));
 const missingBureau=[1,-1].map(d=>({direction:d,certain:phases.filter((_,j)=>new Set(rows.filter(r=>r.d===d).map(r=>r.p[j])).size===1)}));
 let dirChecks=0,illegalPairs=0;const combined=[];
 for(let y=0;y<60;y++)for(let sex=0;sex<2;sex++){let g=y%10,b=y%12,d=g%2===sex?1:-1;assert((g%2===b%2));assert(d===(b%2===sex?1:-1));dirChecks++;for(const k of [2,3,4,5,6])combined.push({y,b,g,sex,k,d,ming:ming[b],shen:shen[b],p:rows.find(r=>r.k===k&&r.d===d).p})}
 for(let g=0;g<10;g++)for(let b=0;b<12;b++)if(g%2!==b%2)illegalPairs++;
 const cross=stat(combined,r=>[r.ming,r.shen,r.p]);
 assert(eq([lordGroups.ming.classes,lordGroups.shen.classes,lordGroups.both.classes,schoolDiff,cross.classes],[7,6,11,1464,88]));
 assert(eq(stat(rows,r=>r.p).hist,{"1":6,"2":2})&&shiftFull===120);
 return {experiment:"E098",input_commit:"434d7b05b604950be8bedda2e9061435b105cb08",source:{book:"王亭之《中州派紫微斗数初级讲义》",sha256:"7ebafc8e3477430e2f8e69c6925ecc373d3c28966955f7035078c4949b7475a2",pages:[27,28],printed:"54–55",sections:[36,37,38],figure:29,inspection:"local sha256sum recomputed, pdftoppm 160dpi rendered and both pages visually inspected",notes:["第36诀标题和表头均为出生年支，卯酉属文由表明示文曲；《全书》卷二安命主例以命宫取星，保留来源特定输入差异。","第37诀子午口诀铃火宿，表明确火星；按表执行，另存口诀歧义，未裁决为铃星或双星；《全书》子午火玲星亦不独立裁决。","命主身主为星曜身份指针，不是命身宫地支或新增星曜落点。","图29水二土五同起申，木三亥、金四巳、火六寅；局数沿用E056，实际五行局生成未联动。"]},lord_table:lrows,lord_groups:lordGroups,school_input_contrast:{n:1728,changed:schoolDiff,same:schoolSame,examples:first},phases,start,rows,controls:{forward,roundtrip,wrongDirection,shiftSingleValid:shiftSingle,shiftSingleConflict:120-shiftSingle,shiftFull,maskChecks,maskGroups,maskHist,dirChecks,illegalPairs},long_life:{full:stat(rows,r=>r.p),single,minimal_single:minSingle,minimal_pair:minPair,missing_direction:missingDirection,missing_bureau:missingBureau},combined:{domain:"60 abstract legal stem-branch tokens ×2 sex codes ×5 bureau tokens, not actual birth charts; sex 0 male 1 female",n:combined.length,classes:cross},limits:["source-specific table choice; no semantic or predictive inference","same-source arithmetic checks, not independent evidence","independent Python checked lord classes, source-input mismatch, long-life classes, single phase classes and full-shift counts; JavaScript twice; Node CLI not independently run","S6 model not run; S7 independent 0/182; S8 blocked"]};
}
const r=experiment();
if(process.argv.includes('--check')){if(JSON.stringify(JSON.parse(fs.readFileSync(new URL('./E098.json',import.meta.url),'utf8')))!==JSON.stringify(r))throw Error('mismatch');console.log('E098 check OK')}else console.log(JSON.stringify(r,null,2));
