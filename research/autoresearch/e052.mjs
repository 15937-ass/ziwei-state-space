// E052: abstract month/hour geometry; no production chart.
import fs from 'node:fs';
const fixture=JSON.parse(fs.readFileSync(new URL('./E052_fixture.json',import.meta.url),'utf8'));
const run=function(f){
const mod=x=>(x%12+12)%12, A=(m,h)=>({m,h,M:mod(m+1-h),S:mod(m+1+h)});
const walk=(start,n,d)=>{for(let i=0;i<n;i++)start=mod(start+d);return start};
const rows=Array.from({length:12},(_,m)=>Array.from({length:12},(_,h)=>A(m+1,h))).flat();
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b), assert=(v,msg)=>{if(!v)throw Error(msg)};
const select=o=>rows.filter(r=>Object.entries(o).every(([k,v])=>r[k]===v));
const classify=(obs,keys)=>{const c=select(obs), values=[...new Set(c.map(r=>JSON.stringify(keys.map(k=>r[k]))))].map(JSON.parse);return {status:!c.length?"conflict":values.length===1?"determined":"ambiguous",candidates:c.length,values}};
const enc=fn=>{let map=new Map();for(const r of rows){let k=JSON.stringify(fn(r));if(!map.has(k))map.set(k,[]);map.get(k).push(r)}let groups=[...map.values()], hist={};for(const g of groups)hist[g.length]=(hist[g.length]||0)+1;return {distinct:groups.length,unique_inputs:groups.filter(g=>g.length===1).length,max_exact:groups.length,group_size_hist:hist,first_collision:groups.find(g=>g.length>1)}};
const sample=A(f.source.example.month,f.source.example.hour);assert(sample.M===f.source.example.ming&&sample.S===f.source.example.shen,"source example");
let walkMatches=0,parity=0,pairCheck=0,invalid=0,roleRoundtrip=0,wrongSign=0,wrongShift=0,shift2=0,monthHourRecovery=0,missingM=0,missingH=0,missingBoth=0,relative={};
for(const r of rows){
const {m,h,M,S}=r, a=walk(2,m-1,1);
walkMatches+=Number(M===walk(a,h,-1)&&S===walk(a,h,1));
const role=mod(M-S);relative[f.roles[role]]=(relative[f.roles[role]]||0)+1;
for(let i=0;i<12;i++){const p=mod(M-i);roleRoundtrip+=Number(mod(M-p)===i)}
wrongSign+=Number(M!==S);wrongShift+=Number(classify({M,S:mod(S+1)},["m","h"]).status==="conflict");shift2+=Number(classify({M,S:mod(S+2)},["m","h"]).status==="ambiguous");
monthHourRecovery+=Number(["m","h"].every(k=>classify({M,S,[k]:r[k]},["m","h"]).status==="determined"));
missingM+=Number(classify({h},["M","S"]).status==="ambiguous"&&classify({h},["M","S"]).candidates===12);
missingH+=Number(classify({m},["M","S"]).status==="ambiguous"&&classify({m},["M","S"]).candidates===12);
missingBoth+=Number(classify({},["M","S"]).status==="ambiguous"&&classify({},["M","S"]).candidates===144);
}
for(let M=0;M<12;M++)for(let S=0;S<12;S++){
const c=select({M,S});const predicted=(M-S)%2===0;parity+=Number(Boolean(c.length)===predicted);
if(predicted){const r=c[0];pairCheck+=Number(c.length===2&&c[1].m===mod(r.m-1+6)+1&&c[1].h===mod(r.h+6))}else invalid+=Number(c.length===0)
}
const result={experiment:f.experiment,input_commit:f.input_commit,n:rows.length,walk_matches:walkMatches,source_example:sample,absolute_pairs:{n:144,parity_matches:parity,valid_two_candidates:pairCheck,invalid:invalid},encoding:{ming:enc(r=>[r.M]),shen:enc(r=>[r.S]),ordered:enc(r=>[r.M,r.S]),unordered:enc(r=>[r.M,r.S].sort((a,b)=>a-b)),relative:enc(r=>[mod(r.M-r.S)]),ordered_plus_month:enc(r=>[r.M,r.S,r.m]),ordered_plus_hour:enc(r=>[r.M,r.S,r.h])},role_hist:relative,role_roundtrip:{n:1728,pass:roleRoundtrip},negative:{n:144,direction_swap_changes:wrongSign,shift_one_conflict:wrongShift,shift_two_still_ambiguous:shift2},missing:{n:144,month_missing_ambiguous:missingM,hour_missing_ambiguous:missingH,both_missing_ambiguous:missingBoth,one_extra_input_resolves_pair:monthHourRecovery},coverage:f.coverage,lean_status:"not_run"};
assert(walkMatches===144&&parity===144&&pairCheck===72&&invalid===72&&roleRoundtrip===1728&&wrongSign===120&&wrongShift===144&&shift2===144&&monthHourRecovery===144&&missingM===144&&missingH===144&&missingBoth===144,"main checks");
assert(result.encoding.ordered.distinct===72&&result.encoding.unordered.distinct===42&&Object.values(relative).length===6&&Object.values(relative).every(v=>v===24),"encoding checks");
return result;
};
const result=run(fixture);
if(process.argv.includes('--check')){const saved=JSON.parse(fs.readFileSync(new URL('./E052.json',import.meta.url),'utf8'));if(JSON.stringify(saved)!==JSON.stringify(result))throw Error('E052 mismatch');console.log('E052 OK');}else console.log(JSON.stringify(result,null,2));
