function run(old){
 const R=Array.from({length:12},(_,i)=>i),B=[..."子丑寅卯辰巳午未申酉戌亥"],mod=x=>(x%12+12)%12,names=["劫杀","大耗","华盖","咸池","龙德","月德","天德","年解"],req=(x,m)=>{if(!x)throw Error(m)};
 const pos=b=>b===null?Array(8).fill(null):[mod(5-3*(b%4)),mod(b+6+(b%2?-1:1)),mod(4-3*(b%4)),mod(9-3*(b%4)),mod(7+b),mod(5+b),mod(9+b),mod(10-b)];
 // Explicit lookup transcription from sections 22–25 and diagrams 19–21; section 25 walks.
 const lookup=[[5,2,11,8,5,2,11,8,5,2,11,8],[7,6,9,8,11,10,1,0,3,2,5,4],[4,1,10,7,4,1,10,7,4,1,10,7],[9,6,3,0,9,6,3,0,9,6,3,0],[7,8,9,10,11,0,1,2,3,4,5,6],[5,6,7,8,9,10,11,0,1,2,3,4],[9,10,11,0,1,2,3,4,5,6,7,8],[10,9,8,7,6,5,4,3,2,1,0,11]];
 const rows=R.map(b=>({b,positions:pos(b)})),controls={formula:0,relation:0,missing_unknown:0,irrelevant_fields:0,invalid:0,shift_single_conflict:0,shift_single_still_valid:0,shift_with_all_others_conflict:0,coherent_next_year:0,mask_checks:0,mask_candidate_checks:0};
 function query(b){if(b===null)return {status:"UNKNOWN",positions:pos(null)};if(!Number.isInteger(b)||b<0||b>=12)return {status:"INVALID",positions:[]};return {status:"OK",positions:pos(b)}}
 for(const {b,positions:v} of rows){for(let i=0;i<8;i++){req(v[i]===lookup[i][b],"table");controls.formula++}req(mod(v[0]-v[2])===1&&mod(v[3]-v[2])===5&&mod(v[4]-v[5])===2&&mod(v[6]-v[4])===2&&mod(v[7]+v[4])===5&&v[1]%2!==b%2,"relations");controls.relation++;
 for(const f of ["stem","month","day","hour","sex","ming"]){req(query(b).positions.join()===v.join(),"irrelevant");controls.irrelevant_fields+=8}
 for(let i=0;i<8;i++){const bad=mod(v[i]+1),a=rows.filter(r=>r.positions[i]===bad);if(a.length===0)controls.shift_single_conflict++;else controls.shift_single_still_valid++;req(a.length===(i===0||i===2||i===3?0:1),"shift single");
 req(rows.filter(r=>r.positions.every((q,j)=>q===(j===i?bad:v[j]))).length===0,"shift all");controls.shift_with_all_others_conflict++}
 const next=pos(mod(b+1));req(rows.some(r=>r.b===mod(b+1)&&r.positions.join()===next.join()),"next");controls.coherent_next_year++;
 }
 for(const x of [-1,12,1.5,"0",undefined]){req(query(x).status==="INVALID","invalid");controls.invalid++}
 req(query(null).positions.every(x=>x===null),"missing");controls.missing_unknown=8;
 function group(fn){const m=new Map();for(const r of rows){const k=String(fn(r));if(!m.has(k))m.set(k,[]);m.get(k).push(r.b)}const hist={};let unique=0;for(const x of m.values()){hist[x.length]=(hist[x.length]??0)+1;if(x.length===1)unique++}return {classes:m.size,unique_inputs:unique,max_exact:m.size,hist,first_collision:[...m.values()].find(x=>x.length>1)??null}}
 const singles=Object.fromEntries(names.map((n,i)=>[n,group(r=>r.positions[i])]));
 const trine=[0,2,3],absolute=[1,4,5,6,7];
 const groups={trine_named:group(r=>trine.map(i=>r.positions[i]).join(",")),trine_relative:group(r=>trine.map(i=>mod(r.positions[i]-r.positions[0])).join(",")),absolute_named:group(r=>absolute.map(i=>r.positions[i]).join(",")),all_named:group(r=>r.positions.join(",")),all_unordered:group(r=>[...r.positions].sort((a,b)=>a-b).join(",")),year_parity:group(r=>r.b%2),year_trine:group(r=>r.b%4),year_mod3:group(r=>r.b%3),year_direction:group(r=>Math.floor(mod(r.b+1)/3)),trine_plus_prior_broken:group(r=>[r.positions[2],old.stats.year_lookup[r.b].positions[3]].join(",")),trine_plus_prior_lonely:group(r=>[r.positions[2],old.stats.year_lookup[r.b].positions[0]].join(",")),trine_plus_parity:group(r=>[r.positions[2],r.b%2].join(","))};
 const partial={};for(const [key,fn] of Object.entries({parity:b=>b%2,trine:b=>b%4,mod3:b=>b%3,direction:b=>Math.floor(mod(b+1)/3)})){const keys=[...new Set(R.map(fn))];const known=Object.fromEntries(names.map(n=>[n,0]));const cases=[];for(const k of keys){const cand=rows.filter(r=>fn(r.b)===k);const v=names.map((n,i)=>{const a=[...new Set(cand.map(r=>r.positions[i]))].sort((a,b)=>a-b);if(a.length===1)known[n]++;return a});cases.push({value:k,branches:cand.map(r=>r.b),possible_positions:v})}partial[key]={classes:keys.length,known,cases}}
 const maskStats={};const minPair=[];
 for(let mask=0;mask<256;mask++){let hist={};for(const r of rows){let a=rows.filter(q=>q.positions.every((x,i)=>!(mask>>i&1)||x===r.positions[i]));const expected=mask===0?12:absolute.some(i=>mask>>i&1)?1:3;req(a.length===expected,"mask candidate");controls.mask_checks++;controls.mask_candidate_checks+=a.length;hist[a.length]=(hist[a.length]??0)+1}maskStats[mask]=hist}
 for(let i of trine)for(let j of [0,1,2,3]){let g=group(r=>[r.positions[i],old.stats.year_lookup[r.b].positions[j]].join(","));minPair.push({new:names[i],prior:["孤辰","寡宿","蜚廉","破碎"][j],...g})}
 return {names,encoding:{branches:B,year_branch:"0..11 子..亥"},rows,controls,singles,groups,partial,maskStats,cross_batch:minPair};
}
import fs from 'node:fs';
import crypto from 'node:crypto';
const refs={"E052.json":"89a039dc838a403d8b22321af6d97093be284c5f","E089.json":"123e379c538f931168cff3cf8c8b1e8afe7c56d0","E092.json":"91dff88d31f48a23b371a01e2edbf9108ecc01a1"};
const input={};for(const [p,h] of Object.entries(refs)){const b=fs.readFileSync(new URL(p,import.meta.url));if(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==h)throw Error('input mismatch '+p);input[p]=JSON.parse(b.toString('utf8'));}
const actual=run(input['E089.json']),expected=JSON.parse(fs.readFileSync(new URL('E093.json',import.meta.url),'utf8'));
if(process.argv.includes('--check')){for(const [k,v] of Object.entries(actual))if(JSON.stringify(v)!==JSON.stringify(expected[k]))throw Error('E093 mismatch '+k);console.log('E093 OK');}else console.log(JSON.stringify(actual,null,2));
