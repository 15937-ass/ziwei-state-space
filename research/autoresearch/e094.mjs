import fs from 'node:fs';
function experiment(){
 const mod=(x)=>((x%12)+12)%12, check=(x)=>{if(!x)throw Error("assertion failed")};
 const names=["天官","天福","天厨","截空正","截空傍","旬空正","旬空傍"];
 const table=[[7,9,5],[4,8,6],[5,0,0],[2,11,5],[3,3,6],[9,2,8],[11,6,2],[9,5,6],[10,6,9],[6,5,11]];
 const diagram=[[7,4,5,2,3,9,11,9,10,6],[9,8,0,11,3,2,6,5,6,5],[5,6,0,5,6,8,2,6,9,11]];
 const cutTable=[8,6,4,2,0,8,6,4,2,0];
 const typed=(a,s)=>s%2?[mod(a+1),a]:[a,mod(a+1)];
 const rows=Array.from({length:60},(_,i)=>{const s=i%10,b=i%12;return {i,s,b,p:[...table[s],...typed(8-2*(s%5),s),...typed(mod(b-s+10),s)]}});
 const hist=(arr)=>{const h={};for(const n of arr)h[n]=(h[n]||0)+1;return h};
 const groups=(fn)=>{const m=new Map();for(const r of rows){const k=JSON.stringify(fn(r));if(!m.has(k))m.set(k,[]);m.get(k).push(r.i)}const a=[...m.values()];return {classes:a.length,candidate_hist:hist(a.map(x=>x.length)),unique:a.filter(x=>x.length===1).length,collision:a.find(x=>x.length>1)||null}};
 const candidates=(obs,s=null,b=null)=>rows.filter(r=>(s===null||r.s===s)&&(b===null||r.b===b)&&obs.every(([j,p])=>r.p[j]===p));
 const controls={diagram:0,cut:0,xun:0,parity:0,illegal_pairs:0,masks:0,mask_candidate_hist:{},shift_single_conflict:0,shift_single_valid:0,shift_all_others_conflict:0,shift_all_others_valid:0,swap_type_conflict:0,coincidence:0};
 for(let s=0;s<10;s++){for(let j=0;j<3;j++){check(table[s][j]===diagram[j][s]);controls.diagram++}check(8-2*(s%5)===cutTable[s]);controls.cut++}
 for(let s=0;s<10;s++)for(let b=0;b<12;b++)if(s%2!==b%2){check(candidates([],s,b).length===0);controls.illegal_pairs++}
 for(const r of rows){let {i,s,b,p}=r;let last=b;for(let k=s;k<9;k++)last=mod(last+1);const a=mod(last+1);check(a===mod(b-s+10)&&a===mod((Math.floor(i/10)*10)+10));controls.xun++;check(p[3]%2===s%2&&p[5]%2===s%2&&p[4]%2!==s%2&&p[6]%2!==s%2);controls.parity++;if(p[3]===p[5])controls.coincidence++;
 for(let mask=0;mask<128;mask++){const obs=p.flatMap((v,j)=>mask>>j&1?[[j,v]]:[]);const c=candidates(obs);const alt=rows.filter(t=>p.every((v,j)=>!(mask>>j&1)||v===t.p[j]));check(c.map(t=>t.i).join()===alt.map(t=>t.i).join()&&c.some(t=>t.i===i));controls.masks++;const n=c.length;controls.mask_candidate_hist[n]=(controls.mask_candidate_hist[n]||0)+1}
 for(let j=0;j<7;j++){let obs=[[j,mod(p[j]+1)]];controls[candidates(obs).length?"shift_single_valid":"shift_single_conflict"]++;let all=p.map((v,k)=>[k,k===j?mod(v+1):v]);controls[candidates(all).length?"shift_all_others_valid":"shift_all_others_conflict"]++}
 for(const j of [3,5]){let obs=[[j,p[j+1]],[j+1,p[j]]]; // type swap alone can be legal for opposite parity; fix stem
 check(!candidates(obs,s).length);controls.swap_type_conflict++}
 }
 const partial={};for(const k of ["s","b"]){const vals=Array.from({length:k==="s"?10:12},(_,v)=>rows.filter(r=>r[k]===v));partial[k]={candidates:hist(vals.map(v=>v.length)),certain_fields: names.map((n,j)=>[n,vals.filter(v=>new Set(v.map(r=>r.p[j])).size===1).length]),untyped_cut:vals.filter(v=>new Set(v.map(r=>r.p.slice(3,5).sort((a,b)=>a-b).join())).size===1).length,untyped_xun:vals.filter(v=>new Set(v.map(r=>r.p.slice(5,7).sort((a,b)=>a-b).join())).size===1).length}}
 const g={};for(let j=0;j<7;j++)g[names[j]]=groups(r=>r.p[j]);g.stem_triple=groups(r=>r.p.slice(0,3));g.cut_untyped=groups(r=>r.p.slice(3,5).sort((a,b)=>a-b));g.cut_typed=groups(r=>r.p.slice(3,5));g.xun_untyped=groups(r=>r.p.slice(5,7).sort((a,b)=>a-b));g.xun_typed=groups(r=>r.p.slice(5,7));g.both_untyped=groups(r=>[r.p.slice(3,5).sort((a,b)=>a-b),r.p.slice(5,7).sort((a,b)=>a-b)]);g.both_typed=groups(r=>r.p.slice(3,7));g.all=groups(r=>r.p);
 return {experiment:"E094",input_commit:"834f3d3ab3bf414391f2b068331ecb83b5534b84",source:{book:"王亭之《中州派紫微斗数初级讲义》",pdf_pages:[21,22],printed:"41–44",sha256:"7ebafc8e3477430e2f8e69c6925ecc373d3c28966955f7035078c4949b7475a2",sections:[14,15,16,17],notes:["戊玉兔由图十二两表确认均卯；己食子猴房按图十三和己年示例取申，不将子当第二落点。","第17诀例戌午/末宫文字异常，按随后戊、己的明示步进和合法戊午理解，不静默改原文。","截空、旬空各为一星两位置，正傍为身份而非新增独立星曜；不与天空、地空或其他同名族合并。","全书卷二截路/旬中空亡表仅交叉核无序位置，未提供本段正傍定义；同源关系未知，不是独立语义证据。"]},names,table,rows,controls,groups:g,partial,limits:["60 abstract sexagenary pairs, not dates or actual charts","source table and formulas not independent evidence","no numerical strength, semantic or predictive validation","S6 model gate not run; S7 0/182; S8 blocked","Node CLI not independently run; JS function executed twice"]};
}
const r=experiment();
const path=new URL('./E094.json',import.meta.url);
if(process.argv.includes('--check')){if(JSON.stringify(JSON.parse(fs.readFileSync(path,'utf8')))!==JSON.stringify(r))throw Error('mismatch');console.log('E094 check OK');}else console.log(JSON.stringify(r,null,2));
