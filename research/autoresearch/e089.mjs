function run(){
const mod=x=>(x%12+12)%12,R=Array.from({length:12},(_,i)=>i),names=["天伤","天使","孤辰","寡宿","蜚廉","破碎"],gu=[2,2,5,5,5,8,8,8,11,11,11,2],gua=[10,10,1,1,1,4,4,4,7,7,7,10],fei=[8,9,10,5,6,7,2,3,4,11,0,1],po=[5,1,9,5,1,9,5,1,9,5,1,9];
function pos(b,m,sex){const c=b==null?null:3*Math.floor(mod(b+1)/3),forward=b!=null&&sex!=null?b%2===sex:null;return [m==null||forward==null?null:mod(m-(forward?7:5)),m==null||forward==null?null:mod(m-(forward?5:7)),c==null?null:mod(c+2),c==null?null:mod(c-2),b==null?null:mod(8-3*Math.floor(b/3)+b%3),b==null?null:mod(5-4*(b%3))]}
const rows=[],counts={same:Array(7).fill(0),four:Array(7).fill(0),four_no_hit:0,classic_label_diff:0,classic_union_diff:0},distinct=names.map(()=>new Set()),groups=new Map();
let oracle=0,swap=0,flank=0,classicDiff=0,negativeReject=0,missingKnown=0,missingUnknown=0;
for(const b of R)for(const m of R)for(const sex of [0,1]){
const v=pos(b,m,sex),forward=b%2===sex,roles=R.map(p=>mod(m-p)),friend=roles.indexOf(7),illness=roles.indexOf(5),o=[forward?friend:illness,forward?illness:friend,gu[b],gua[b],fei[b],po[b]];
if(v.some((x,i)=>x!==o[i]))throw Error("oracle");oracle++;
const w=pos(b,m,1-sex);if(v[0]!==w[1]||v[1]!==w[0]||v.slice(2).join()!==w.slice(2).join())throw Error("swap");swap++;
if(![mod(m+5),mod(m-5)].every(p=>v.slice(0,2).includes(p)))throw Error("flank");flank++;
if(!forward)classicDiff++;
for(let i=0;i<6;i++){distinct[i].add(v[i]);if(mod(v[i]+1)===o[i])throw Error("bad");negativeReject++}
for(let mask=0;mask<8;mask++){const partial=pos(mask&1?null:b,mask&2?null:m,mask&4?null:sex);for(let i=0;i<6;i++){const missing=i<2?mask!==0:!!(mask&1);if(missing){if(partial[i]!==null)throw Error("missing");missingUnknown++}else{if(partial[i]!==v[i])throw Error("known");missingKnown++}}}
const k=v.join(",");groups.set(k,(groups.get(k)||0)+1);rows.push({b,m,sex,positions:v});
for(const p of R){const local=[p,mod(p+4),mod(p+8),mod(p+6)],a=v.filter(x=>x===p).length,z=v.filter(x=>local.includes(x)).length;counts.same[a]++;counts.four[z]++;if(!z)counts.four_no_hit++;
const classic=[friend,illness,...v.slice(2)];if(v.some((x,i)=>local.includes(x)!==local.includes(classic[i])))counts.classic_label_diff++;if(z!==classic.filter(x=>local.includes(x)).length)counts.classic_union_diff++;}
}
return {rows:rows.length,oracle,swap,flank,classicDiff,negativeReject,missing_masks:rows.length*8,missingKnown,missingUnknown,distinct_positions:Object.fromEntries(names.map((n,i)=>[n,distinct[i].size])),distinct_vectors:groups.size,vector_multiplicity:Object.fromEntries([...new Set(groups.values())].sort((a,b)=>a-b).map(n=>[n,[...groups.values()].filter(x=>x===n).length])),local_views:rows.length*12,counts,witness:{yang_male:rows.find(x=>x.b===0&&x.m===0&&x.sex===0),yang_female:rows.find(x=>x.b===0&&x.m===0&&x.sex===1)},year_lookup:R.map(b=>({b,positions:pos(b,null,null).slice(2)}))};
}
import {readFileSync} from 'node:fs';
const expected=JSON.parse(readFileSync(new URL('./E089.json',import.meta.url),'utf8')).stats;
const actual=run();
if(process.argv.includes('--check')&&JSON.stringify(actual)!==JSON.stringify(expected))throw Error('E089 mismatch');
console.log(JSON.stringify(actual,null,2));
