function run(){
 const R=Array.from({length:12},(_,i)=>i),B=[..."子丑寅卯辰巳午未申酉戌亥"],mod=x=>(x%12+12)%12, names=["天哭","天虚","红鸾","天喜","龙池","凤阁"],pairs=[[0,1],[2,3],[4,5]],pairNames=["哭虚","鸾喜","池阁"],req=(x,m)=>{if(!x)throw Error(m)};
 const starts=[6,6,3,9,4,10],slopes=[-1,1,-1,-1,1,-1];
 const pos=b=>b===null?Array(6).fill(null):starts.map((v,i)=>mod(v+slopes[i]*b));
 const oracle=(b,i)=>{let a=B[starts[i]];for(let t=0;t<b;t++){let j=B.indexOf(a);a=slopes[i]===1?B.concat(B)[j+1]:B.concat(B)[j+11]}return B.indexOf(a)};
 const rows=R.map(b=>({b,positions:pos(b)}));let formula=0,examples=0,knownMissing=0,unknownMissing=0,invalid=0;
 function query(b){if(b===null)return {status:"UNKNOWN",positions:pos(null)};if(!Number.isInteger(b)||b<0||b>=12)return {status:"INVALID",positions:[]};return {status:"OK",positions:pos(b)}}
 for(const {b,positions:v} of rows){v.forEach((x,i)=>{req(x===oracle(b,i),"walk");formula++});req(mod(v[0]+v[1])===0&&mod(v[3]-v[2])===6&&mod(v[4]+v[5])===2,"pair identities");req(mod(v[0]-v[2])===3&&mod(v[5]-v[0])===4&&mod(v[4]-v[1])===10,"cross identities");}
 req(pos(2)[0]===4&&pos(2)[1]===8,"source cry example");examples++;
 req(pos(5)[2]===10&&pos(5)[3]===4,"source red example");examples++;
 for(const v of [-1,12,1.5,"0",undefined]){req(query(v).status==="INVALID","invalid");invalid++}
 req(query(null).positions.every(v=>v===null),"unknown");unknownMissing=6;
 // Missing other raw fields does not change placement given b.
 for(const b of R)for(const f of ["stem","month","day","hour","sex","ming"]){req(query(b).positions.join()===rows[b].positions.join(),"irrelevant field");knownMissing+=6}
 const enc=(v,idx,mode)=>{let x=idx.map(i=>v[i]);if(mode==="unordered")x=x.sort((a,b)=>a-b);if(mode==="relative")x=[mod(x[1]-x[0])];if(mode==="distance"){let d=mod(x[1]-x[0]);x=[Math.min(d,12-d)]}return x.join(",")};
 function group(fn){const g=new Map();for(const r of rows){let k=fn(r.positions);if(!g.has(k))g.set(k,[]);g.get(k).push(r.b)}const hist={};let unique=0;for(const a of g.values()){hist[a.length]=(hist[a.length]??0)+1;if(a.length===1)unique++}return {classes:g.size,unique_inputs:unique,hist,max_exact:g.size,first_collision:[...g.values()].find(a=>a.length>1)??null}}
 const singles=Object.fromEntries(names.map((n,i)=>[n,group(v=>enc(v,[i],"ordered"))]));
 const pairStats={};let roundtrip=0,shiftReject=0,allCoherent=0,singleShiftStillValid=0,unorderedSwap=0;
 for(let k=0;k<3;k++){const ij=pairs[k],stats={};for(const mode of ["ordered","unordered","relative","distance"])stats[mode]=group(v=>enc(v,ij,mode));
 const diff={},relations={same:0,opposite:0,trine:0,other:0};for(const r of rows){let a=r.positions[ij[0]],b=r.positions[ij[1]],d=mod(b-a);diff[d]=(diff[d]??0)+1;relations[d===0?"same":d===6?"opposite":[4,8].includes(d)?"trine":"other"]++;
 for(const i of ij){const p=r.positions[i];const candidates=rows.filter(x=>x.positions[i]===p);req(candidates.length===1&&candidates[0].b===r.b,"single inversion");roundtrip++;
 const bad=mod(p+1),other=ij.find(j=>j!==i);req(rows.filter(x=>x.positions[i]===bad&&x.positions[other]===r.positions[other]).length===0,"shift pair");shiftReject++;
 req(rows.filter(x=>x.positions[i]===bad).length===1,"shift singleton");singleShiftStillValid++}
 const shifted=ij.map(i=>mod(r.positions[i]+slopes[i]));req(rows.some(x=>ij.every((i,j)=>x.positions[i]===shifted[j])&&x.b===mod(r.b+1)),"coherent shift");allCoherent++;
 let sw=rows.filter(x=>x.positions[ij[0]]===b&&x.positions[ij[1]]===a);req(sw.length===1,"swap");unorderedSwap++;
 }
 pairStats[pairNames[k]]={...stats,directed_offset_hist:diff,relations};
 }
 const combined={all_named:group(v=>v.join(",")),all_unordered:group(v=>enc(v,[0,1,2,3,4,5],"unordered")),pair_unordered:group(v=>pairs.map(ij=>enc(v,ij,"unordered")).join("|")),all_relative_to_cry:group(v=>v.map(x=>mod(x-v[0])).join(","))};
 // All 64 masks of named position observations, not generator inputs.
 let full=0,partial=0,missingAll=0;const maskStats={};
 for(let mask=0;mask<64;mask++){let counts={};for(const r of rows){let a=rows.filter(q=>q.positions.every((x,i)=>!(mask>>i&1)||x===r.positions[i]));req(a.length===(mask?1:12),"mask");counts[a.length]=(counts[a.length]??0)+1;if(mask)full++;else missingAll++;if(mask&&mask!==63)partial++}maskStats[mask]=counts}
 // Independent counting on pairs: relative-only difference is even for cry/void and pool/phoenix.
 let complement=0;for(const {positions:v} of rows){req(mod(v[1]-v[0]+v[5]-v[4])===6,"complement");complement++}
 return {names,encoding:{branches:B,starts,slopes},rows,controls:{formula,examples,invalid,unknownMissing,knownMissing,roundtrip,shiftReject,singleShiftStillValid,allCoherent,unorderedSwap,nonempty_named_mask:full,partial_named_mask:partial,empty_mask:missingAll,complement},singles,pairs:pairStats,combined,maskStats};
}
import fs from 'node:fs';
import crypto from 'node:crypto';
const refs={"E052.json":"89a039dc838a403d8b22321af6d97093be284c5f","E089.json":"123e379c538f931168cff3cf8c8b1e8afe7c56d0","E091.json":"98ec8fe62dadec9e72c5c676fdc0f630fcd0e072"};
for(const [p,h] of Object.entries(refs)){const b=fs.readFileSync(new URL(p,import.meta.url));if(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==h)throw Error('input mismatch '+p);}
const actual=run(),expected=JSON.parse(fs.readFileSync(new URL('E092.json',import.meta.url),'utf8'));
if(process.argv.includes('--check')){for(const [k,v] of Object.entries(actual))if(JSON.stringify(v)!==JSON.stringify(expected[k]))throw Error('E092 mismatch '+k);console.log('E092 OK');}else console.log(JSON.stringify(actual,null,2));
