import fs from 'node:fs';
function experiment(){
 const mod=x=>(x%12+12)%12,assert=(x,msg)=>{if(!x)throw Error(msg||"assert")},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const names=["天刑","天姚","月解","天巫","天月","阴煞"];
 const transcribed=[[9,10,11,0,1,2,3,4,5,6,7,8],[1,2,3,4,5,6,7,8,9,10,11,0],[8,8,10,10,0,0,2,2,4,4,6,6],[5,8,2,11,5,8,2,11,5,8,2,11],[10,5,4,2,7,3,11,7,2,6,10,2],[2,0,10,8,6,4,2,0,10,8,6,4]];
 const moon=[10,5,4,2,7,3,11,7,2,6,10,2];
 const rows=Array.from({length:12},(_,i)=>({m:i+1,p:[mod(9+i),mod(1+i),mod(8+2*Math.floor(i/2)),[5,8,2,11][i%4],moon[i],mod(2-2*i)]}));
 const hist=a=>{let h={};for(const n of a)h[n]=(h[n]||0)+1;return h};
 const groups=(rows,fn)=>{const mp=new Map();for(const r of rows){const k=JSON.stringify(fn(r));if(!mp.has(k))mp.set(k,[]);mp.get(k).push(r.m)}const a=[...mp.values()];return {classes:a.length,hist:hist(a.map(x=>x.length)),collisions:a.filter(x=>x.length>1)}};
 const period=(j)=>Array.from({length:12},(_,i)=>i+1).find(k=>rows.every((r,i)=>r.p[j]===rows[(i+k)%12].p[j]));
 let table=0,relative=0,shiftValid=0,shiftConflict=0,shiftAll=0,maskChecks=0;const maskSizes=[],masks=[],recover=new Array(6).fill(0);
 for(const r of rows){for(let j=0;j<6;j++){assert(r.p[j]===transcribed[j][r.m-1]);table++;const shifted=mod(r.p[j]+1);if(rows.some(t=>t.p[j]===shifted))shiftValid++;else shiftConflict++;assert(!rows.some(t=>t.p.every((v,k)=>v===(k===j?shifted:r.p[k]))));shiftAll++}assert(mod(r.p[0]-r.p[1])===8);relative++}
 for(let mask=0;mask<64;mask++){const obs=r=>r.p.filter((_,j)=>mask>>j&1);const g=groups(rows,obs);masks.push({mask,fields:names.filter((_,j)=>mask>>j&1),...g});for(const r of rows){const c=rows.filter(t=>eq(obs(r),obs(t)));const ref=rows.filter(t=>t.p.every((v,j)=>!(mask>>j&1)||v===r.p[j]));assert(eq(c,ref)&&c.includes(r));maskChecks++;maskSizes.push(c.length);for(let j=0;j<6;j++)if(!(mask>>j&1)&&new Set(c.map(t=>t.p[j])).size===1)recover[j]++}}
 const min=masks.filter(a=>a.classes===12&&!masks.some(b=>b.mask!==a.mask&&(a.mask&b.mask)===b.mask&&b.classes===12));
 const all=Array.from({length:1728},(_,i)=>{const b=Math.floor(i/144),m=Math.floor(i/12)%12+1,h=i%12;return {b,m,h,p:[mod(m+1-h+b),mod(m+1+h+b),mod(6+h),mod(2+h)],month:rows[m-1].p}});
 const cross={baseline:new Set(all.map(r=>r.p.join())).size,by_field:names.map((n,j)=>[n,new Set(all.map(r=>[...r.p,r.month[j]].join())).size]),by_minimal_masks:min.map(a=>[a.fields,new Set(all.map(r=>[...r.p,...r.month.filter((_,j)=>a.mask>>j&1)].join())).size])};
 assert(cross.baseline===144&&cross.by_minimal_masks.every(a=>a[1]===1728));
 const g=Object.fromEntries(names.map((n,j)=>[n,{...groups(rows,r=>r.p[j]),period:period(j)}]));
 const pairs=masks.filter(a=>a.fields.length===2);
 return {experiment:"E096",input_commit:"77d19f665da53cb33913f88c88f8d05843c674b2",source:{book:"王亭之《中州派紫微斗数初级讲义》",sha256:"7ebafc8e3477430e2f8e69c6925ecc373d3c28966955f7035078c4949b7475a2",pages:[25,26,27],printed:"50–53",sections:[29,30,31,32],figures:[25,26,27,28],notes:["原计划PDF25–26，图26天巫及图27、28在PDF27，实际扩大至25–27；天巫以正文巳申寅亥及图26为准，口诀连排辰字不作第五位。","解神即月解，原文明确区分按年支安的年解（E093）。","天月为不规则查表，不补造简单周期；天巫4期，阴煞6期，月解按双月组而非6个月重复。","闰月有效月、真实历法、正式引擎仍未核。"]},names,domain:"m=1..12 abstract effective month; branch 0..11 子至亥",table:transcribed,rows,controls:{table,relative,shiftValid,shiftConflict,shiftAll,maskChecks,maskCandidateHist:hist(maskSizes),recoveredHiddenCounts:Object.fromEntries(names.map((n,j)=>[n,recover[j]]))},groups:g,pairs,minimal_full_masks:min.map(a=>a.fields),masks,cross_E095:cross,limits:["同源文本、图表与派生枚举不能作为独立语义或现实证据","JS运行两次，独立本地Python已核单星/两星分组、错移与掩码计数；Node CLI未独立运行","S6独立模型未执行；S7独立0/182；S8阻塞"]};
}
const r=experiment();
if(process.argv.includes('--check')){if(JSON.stringify(JSON.parse(fs.readFileSync(new URL('./E096.json',import.meta.url),'utf8')))!==JSON.stringify(r))throw Error('mismatch');console.log('E096 check OK')}else console.log(JSON.stringify(r,null,2));
