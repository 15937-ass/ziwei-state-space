import fs from 'node:fs';
function experiment(){
 const mod=x=>(x%12+12)%12,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),assert=(x,msg)=>{if(!x)throw Error(msg||"assert")};
 const names=["三台","八座","恩光","天贵"],anchors=["左辅","右弼","文昌","文曲"];
 const walk=(a,n,s=1)=>{for(let i=0;i<n;i++)a=mod(a+s);return a};
 const rows=[];let forward=0,relations=0,reverse=0,wrongDay=0,wrongBack=0,wrongReverse=0,periodChecks=0;
 for(let m=1;m<=12;m++)for(let h=0;h<12;h++)for(let d=1;d<=30;d++){
   const a=[mod(m+3),mod(11-m),mod(10-h),mod(4+h)];
   const p=[mod(a[0]+d-1),mod(a[1]-d+1),mod(a[2]+d-2),mod(a[3]+d-2)];
   const q=[walk(a[0],d-1),walk(a[1],d-1,-1),walk(walk(a[2],d-1),1,-1),walk(walk(a[3],d-1),1,-1)];
   assert(eq(p,q));forward+=4;
   assert(mod(p[0]+p[1])===2&&mod(p[2]+p[3])===mod(10+2*d));relations+=2;
   for(let j=0;j<4;j++){let inferred=mod(j===1?a[j]-p[j]+1:p[j]-a[j]+(j<2?1:2));assert(inferred===d%12);reverse++}
   if(!eq(p,[mod(a[0]+d),mod(a[1]-d),mod(a[2]+d-1),mod(a[3]+d-1)]))wrongDay++;
   if(!eq(p,[p[0],p[1],mod(a[2]+d-1),mod(a[3]+d-1)]))wrongBack++;
   if(p[1]!==mod(a[1]+d-1))wrongReverse++;
   if(d<=18){const t=d+12;assert(eq(p,[mod(a[0]+t-1),mod(a[1]-t+1),mod(a[2]+t-2),mod(a[3]+t-2)]));periodChecks++}
   rows.push({m,h,d,a,p});
 }
 const hist=arr=>{let o={};for(let n of arr)o[n]=(o[n]||0)+1;return o};
 const group=(fn)=>{const map=new Map();for(const r of rows){let k=JSON.stringify(fn(r));if(!map.has(k))map.set(k,[]);map.get(k).push(r)}return map};
 const stats=fn=>{const a=[...group(fn).values()];return {classes:a.length,hist:hist(a.map(x=>x.length)),unique_inputs:a.filter(x=>x.length===1).length,example_collision:(a.find(x=>x.length>1)||[]).slice(0,6).map(r=>[r.m,r.h,r.d])}};
 const masks=[],maps=[];let maskChecks=0,maskGroups=0;const sizeHist={};
 for(let mask=0;mask<16;mask++){let fn=r=>r.p.filter((_,j)=>mask>>j&1),g=group(fn);maps.push(g);let ns=[];for(const [k,rs] of g){const obs=JSON.parse(k),alt=rows.filter(t=>eq(fn(t),obs));assert(rs.length===alt.length&&rs.every((v,i)=>v===alt[i]));maskGroups++;maskChecks+=rs.length;ns.push(rs.length);sizeHist[rs.length]=(sizeHist[rs.length]||0)+rs.length}masks.push({mask,fields:names.filter((_,j)=>mask>>j&1),classes:g.size,hist:hist(ns)})}
 let shiftSingle=0,shiftFull=0;
 for(const r of rows)for(let j=0;j<4;j++){let p=[...r.p];p[j]=mod(p[j]+1);assert(maps[1<<j].has(JSON.stringify([p[j]])));shiftSingle++;assert(!maps[15].has(JSON.stringify(p)));shiftFull++}
 const missing={};for(const f of ["m","h","d"]){const g=group(r=>["m","h","d"].filter(x=>x!==f).map(x=>r[x]));missing[f]={classes:g.size,candidate_hist:hist([...g.values()].map(x=>x.length)),certain_outputs:names.map((n,j)=>[n,[...g.values()].filter(a=>new Set(a.map(r=>r.p[j])).size===1).length])}}
 const g={};for(let j=0;j<4;j++)g[names[j]]=stats(r=>r.p[j]);
 Object.assign(g,{tai_zuo:stats(r=>r.p.slice(0,2)),en_gui:stats(r=>r.p.slice(2)),all:stats(r=>r.p),all_plus_month:stats(r=>[r.p,r.m]),all_plus_hour:stats(r=>[r.p,r.h]),all_plus_day:stats(r=>[r.p,r.d]),all_plus_day_residue:stats(r=>[r.p,r.d%12]),all_plus_anchors:stats(r=>[r.p,r.a]),anchors_only:stats(r=>r.a)});
 const inverseDay=Array.from({length:12},(_,r)=>({residue:r,days:Array.from({length:30},(_,i)=>i+1).filter(d=>d%12===r)}));
 let inverseAll=0;
 for(const [key,c] of maps[15]){const [T,B,E,G]=JSON.parse(key);const alt=[];for(let d=1;d<=30;d++){if(mod(10+2*d)!==mod(E+G))continue;const m=mod(T-d-3)+1,h=mod(G-d-2);const a=[mod(m+3),mod(11-m),mod(10-h),mod(4+h)];if(eq([mod(a[0]+d-1),mod(a[1]-d+1),mod(a[2]+d-2),mod(a[3]+d-2)],[T,B,E,G]))alt.push([m,h,d])}const sorted=x=>x.map(v=>v.join(",")).sort();assert(eq(sorted(alt),sorted(c.map(r=>[r.m,r.h,r.d]))),"inverse");inverseAll++}
 return {experiment:"E097",input_commit:"53a8267532543b24d82269d61e5664e0cbae0b70",source:{book:"王亭之《中州派紫微斗数初级讲义》",sha256:"7ebafc8e3477430e2f8e69c6925ecc373d3c28966955f7035078c4949b7475a2",pages:[27],printed:"53–54",sections:[34,35],inspection:"本地PDF SHA256已重算，150dpi渲染原页，右页两表明确初一、顺逆及退一步；沿用E050四锚点（E050第9诀）",notes:["恩光天贵表明示初一，排除将生日直接当步数；初一退一宫允许跨地支环。","仅抽象有效月份及1..30日，不联动闰月、月长、实际出生时间或紫微安星。","日余数碰撞并不代表完整命盘碰撞。"]},domain:{m:"1..12",h:"0..11",d:"1..30 abstract day",n:rows.length},names,anchors,formula:{a:["m+3","11-m","10-h","4+h"],p:["a0+d-1","a1-d+1","a2+d-2","a3+d-2"],modulus:12},controls:{forward,relations,reverse,wrongDay,wrongBack,wrongReverse,periodChecks,maskChecks,maskGroups,maskCandidateHist:sizeHist,shiftSingle,shiftFull,inverseAll},groups:g,masks,missing,day_residue:inverseDay,examples:[rows[0],rows[1],rows[12]],negative_development:"首次代数反查错误 m=mod(T-d-2)+1，把1基月份再次加1；断言失败，修正为mod(T-d-3)+1后重跑。首次失败不计通过。",limits:["same-source algorithmic controls; no semantic inference","JS twice and independent local Python class and fixed-other-shift calculations; Node CLI wrapper not independently run","S6 independent model unrun; S7 independent 0/182; S8 blocked"]};
}
const r=experiment();
if(process.argv.includes('--check')){if(JSON.stringify(JSON.parse(fs.readFileSync(new URL('./E097.json',import.meta.url),'utf8')))!==JSON.stringify(r))throw Error('mismatch');console.log('E097 check OK')}else console.log(JSON.stringify(r,null,2));
