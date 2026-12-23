import fs from 'node:fs';
function experiment(){
 const mod=x=>(x%12+12)%12,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),assert=x=>{if(!x)throw Error("assert")};
 const walk=(a,n,d=1)=>{while(n--)a=mod(a+d);return a};
 const names=["天才","天寿","台辅","封诰"];
 const rows=[];let forward=0,classic=0,relative=0,alternativeDiff=0;
 for(let b=0;b<12;b++)for(let m=1;m<=12;m++)for(let h=0;h<12;h++){
 const M=mod(m+1-h),S=mod(m+1+h),W=mod(4+h);
 const p=[mod(M+b),mod(S+b),mod(W+2),mod(W-2)];
 assert(eq(p,[walk(walk(walk(2,m-1),h,-1),b),walk(walk(walk(2,m-1),h),b),walk(walk(4,h),2),walk(walk(4,h),2,-1)]));forward+=4;
 assert(p[2]===walk(6,h)&&p[3]===walk(2,h));classic+=2;
 assert(mod(p[1]-p[0])===mod(2*h)&&mod(p[2]-p[3])===4&&mod(p[2]-W)===2);relative++;
 const alt=[p[0],mod(S-b),p[2],p[3]];if(!eq(p,alt))alternativeDiff++;
 rows.push({b,m,h,M,S,W,p,alt});
 }
 const hist=a=>{let r={};for(const v of a)r[v]=(r[v]||0)+1;return r};
 const groups=fn=>{const mp=new Map();for(const r of rows){const k=JSON.stringify(fn(r));if(!mp.has(k))mp.set(k,[]);mp.get(k).push([r.b,r.m,r.h])}return {classes:mp.size,hist:hist([...mp.values()].map(x=>x.length)),first_collision:[...mp.values()].find(x=>x.length>1)||null}};
 const sets=Array.from({length:16},(_,mask)=>{const mp=new Map();for(const r of rows){let key=r.p.filter((_,j)=>mask>>j&1).join();if(!mp.has(key))mp.set(key,[]);mp.get(key).push(r)}return mp});
 let masks=0,shiftSingle=0,shiftFixed=0;
 const mask_hist={};
 for(const r of rows){
 for(let mask=0;mask<16;mask++){const key=r.p.filter((_,j)=>mask>>j&1).join();const c=sets[mask].get(key);assert(c.includes(r));const expected=rows.filter(t=>r.p.every((p,j)=>!(mask>>j&1)||t.p[j]===p));assert(c.length===expected.length&&c.every((x,i)=>x===expected[i]));masks++;mask_hist[c.length]=(mask_hist[c.length]||0)+1}
 for(let j=0;j<4;j++){const p=[...r.p];p[j]=mod(p[j]+1);assert(sets[1<<j].has(String(p[j])));shiftSingle++;assert(!sets[15].has(p.join()));shiftFixed++}
 }
 const groupsOut={};for(let j=0;j<4;j++)groupsOut[names[j]]=groups(r=>r.p[j]);
 Object.assign(groupsOut,{talent_longevity:groups(r=>r.p.slice(0,2)),assistant_seal:groups(r=>r.p.slice(2)),all:groups(r=>r.p),all_plus_b:groups(r=>[...r.p,r.b]),all_plus_m:groups(r=>[...r.p,r.m]),all_plus_h:groups(r=>[...r.p,r.h]),all_plus_M:groups(r=>[...r.p,r.M]),all_reverse_longevity:groups(r=>r.alt),relative_only:groups(r=>[mod(r.p[1]-r.p[0]),mod(r.p[2]-r.p[3])])});
 const missing={};for(const f of ["b","m","h"]){const mp=new Map();for(const r of rows){const k=["b","m","h"].filter(x=>x!==f).map(x=>r[x]).join();if(!mp.has(k))mp.set(k,[]);mp.get(k).push(r)}missing[f]={classes:mp.size,candidate_hist:hist([...mp.values()].map(x=>x.length)),certain_fields:names.map((n,j)=>[n,[...mp.values()].filter(v=>new Set(v.map(r=>r.p[j])).size===1).length])}}
 // Typed dependencies: unknown anchors cannot be assumed; known output plus anchor inverts b, W alone inverts h.
 let inverse=0,anchorMismatch=0;
 for(const r of rows){assert(mod(r.p[0]-r.M)===r.b&&mod(r.p[1]-r.S)===r.b&&mod(r.p[2]-6)===r.h&&mod(r.p[3]-2)===r.h);inverse+=4;assert(mod(r.S-r.M)===mod(2*r.h));assert(mod(mod(r.S+1)-r.M)!==mod(2*r.h));anchorMismatch++}
 return {experiment:"E095",input_commit:"cf0ff7ae461cf1a44661967c2955e33cd34bb70b",source:{book:"王亭之《中州派紫微斗数初级讲义》",sha256:"7ebafc8e3477430e2f8e69c6925ecc373d3c28966955f7035078c4949b7475a2",pages:[16,19,25],printed:"31–32,37–38,49–50",sections:[1,9,26,28],notes:["第26诀命宫起子天才顺、身宫起子天寿堂，天寿顺行是平行句释读，不是单独明示方向；逆行为敏感性对照而非另一已证流派。","第28诀图24文曲未、台辅酉、封诰巳；第9诀文曲辰起子顺行。","全书卷二项目TXT约946–950行午起子顺安台辅、寅起子顺安封诰，同源关系未判。"]},names,domain:{b:"0..11",m:"1..12 effective abstract month",h:"0..11",n:rows.length},formula:{M:"m+1-h",S:"m+1+h",W:"4+h",T:"M+b",L:"S+b (parallel reading)",A:"W+2",F:"W-2",modulus:12},controls:{forward,classic,relative,alternativeDiff,masks,mask_hist,shiftSingle,shiftFixed,inverse,anchorMismatch},groups:groupsOut,missing,examples:[rows[0],rows[1],rows[144]],limits:["no real calendar or formal chart engine","same-source and structural redundancy; no independent semantic evidence","S6 independent model unrun; S7 independent 0/182; S8 blocked","JS execution twice; independent Python group and fixed shift checks; Node CLI not independently run"]};
}
const r=experiment();
if(process.argv.includes('--check')){if(JSON.stringify(JSON.parse(fs.readFileSync(new URL('./E095.json',import.meta.url),'utf8')))!==JSON.stringify(r))throw Error('mismatch');console.log('E095 check OK')}else console.log(JSON.stringify(r,null,2));
