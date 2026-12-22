// E047: exact finite geometry, using the E045 source table and results.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const gitBlob=s=>createHash("sha1").update("blob "+Buffer.byteLength(s)+"\0").update(s).digest("hex");
function run(csv,prior){
 const B=[..."子丑寅卯辰巳午未申酉戌亥"], S=["紫微","天机","太阳","武曲","天同","廉贞","天府","太阴","贪狼","巨门","天相","天梁","七杀","破军"], off=[0,-1,-3,-4,-5,-8,0,1,2,3,4,5,6,10];
 const m=(x,n=12)=>(x%n+n)%n, key=a=>a.slice().sort().join("+"), eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b), req=(x,msg)=>{if(!x)throw Error(msg)};
 const rows=csv.trim().split(/\r?\n/).slice(1).map(line=>{
   const [no,name,pair]=line.split(","); const n=Number(no),stars=name.replace(/独坐$/,"").match(/.{2}/gu);
   req(stars&&stars.every(s=>S.includes(s))&&stars.length<=2&&pair.length===2&&m(B.indexOf(pair[0])+6)===B.indexOf(pair[1]),"malformed CSV row "+no);
   return {n,g:key(stars),pair:pair[0]+pair[1],p:B.indexOf(pair[0])%6};
 });
 req(rows.length===60&&new Set(rows.map(r=>r.n)).size===60&&rows.every((r,i)=>r.n===i+1),"CSV index");
 const slots=[];
 for(let z=0;z<12;z++)for(let p=0;p<12;p++){
   const g=key(S.filter((s,i)=>m((i<6?z:4-z)+off[i])===p));
   const hit=rows.filter(r=>r.g===g&&r.p===p%6);
   req(hit.length===(g?1:0),"geometry vs CSV mismatch");
   slots.push({z:B[z],p:B[p],g,n:hit[0]?.n??null,pair:B[p%6]+B[p%6+6]});
 }
 const non=slots.filter(x=>x.n!==null), empty=slots.filter(x=>x.n===null);
 for(const r of rows)req(eq(non.filter(x=>x.n===r.n).map(x=>x.z+x.p),prior.indexed.zi_and_site[String(r.n)]),"prior index mismatch "+r.n);
 const enc={group:x=>x.g,group_branch:x=>x.g+"|"+x.p,group_pair:x=>x.g+"|"+x.pair,number:x=>String(x.n),number_branch:x=>x.n+"|"+x.p,group_anchor:x=>x.g+"|"+x.z};
 const buckets=(data,fn)=>{const b=new Map();for(const x of data){const k=fn(x);if(!b.has(k))b.set(k,[]);b.get(k).push(x)}return b};
 function metrics(data,fn){
   const b=buckets(data,fn);
   const target={number:x=>x.n,anchor:x=>x.z,absolute_slot:x=>x.z+x.p};
   const scores={};
   for(const [t,f] of Object.entries(target)){
     let unique=0,uniqueRows=0,cap=0;
     for(const a of b.values()){
       const c=new Map();for(const x of a){const k=f(x);c.set(k,(c.get(k)||0)+1)}
       if(c.size===1){unique++;uniqueRows+=a.length}
       cap+=Math.max(...c.values());
     }
     scores[t]={unique_keys:unique,unique_rows:uniqueRows,max_exact:cap};
   }
   const sizes={};for(const a of b.values())sizes[a.length]=(sizes[a.length]||0)+1;
   return {keys:b.size,candidate_size_histogram:sizes,scores};
 }
 const encodings=Object.fromEntries(Object.entries(enc).map(([n,f])=>[n,metrics(non,f)]));
 const sameName=[...buckets(rows,x=>x.g)].filter(([g,a])=>a.length>1).map(([g,a])=>({group:g,systems:a.map(r=>r.n),pairs:a.map(r=>r.pair)}));
 // Exhaustive exact-group queries for all possible unordered one-/two-star sets.
 const all=S.map(s=>key([s]));for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++)all.push(key([S[i],S[j]]));
 const neg={n:0,unique:0,conflict:0,ambiguous:0,mismatch:0};
 for(const g of all)for(const p of B){
   const byTable=rows.filter(r=>r.g===g&&r.p===B.indexOf(p)%6).map(r=>r.n);
   const byGeometry=non.filter(x=>x.g===g&&x.p===p).map(x=>x.n);
   neg.n++;if(!eq(byTable,byGeometry))neg.mismatch++;
   if(byGeometry.length===0)neg.conflict++;else if(byGeometry.length===1)neg.unique++;else neg.ambiguous++;
 }
 req(neg.mismatch===0&&neg.ambiguous===0,"inverse crosscheck");
 // Min supplementary field: pair determines number; branch determines absolute slot;
 // half-turn orientation is enough after pair given. Check each candidate.
 let supplements=0;
 for(const x of non){
   req(non.filter(y=>y.g===x.g&&y.pair===x.pair).every(y=>y.n===x.n),"pair failed");
   req(non.filter(y=>y.g===x.g&&y.pair===x.pair&&Math.floor(B.indexOf(y.p)/6)===Math.floor(B.indexOf(x.p)/6)).length===1,"orientation failed");
   supplements++;
 }
 const emptyByBranch=metrics(empty,x=>x.p);
 const emptyWitness=empty.filter(x=>x.p===empty[0].p);
 const out={experiment:"E047",input_commit:"342dc1305d22e2332e6fec8a441f5889eaecac59",csv_blob:"ff908718fde7a1fd8c7ec8f224c06f95ff11929e",E045_blob:"a78c99a5822e19e93f7e7a28a6e03d5a4fced1ad",layouts:12,half_turn_groups:6,nonempty_slots:non.length,empty_slots:empty.length,excluded:0,encodings,same_name_groups:sameName,exhaustive_exact_queries:neg,supplement_checks:supplements,empty_by_branch:emptyByBranch,empty_witness:emptyWitness,slots};
 return out;
}
const csv=read("../../knowledge/sixty_system_modes_canonical_v0.1.csv"), prior=read("./E045.json");
if(gitBlob(csv)!=="ff908718fde7a1fd8c7ec8f224c06f95ff11929e"||gitBlob(prior)!=="a78c99a5822e19e93f7e7a28a6e03d5a4fced1ad")throw Error("frozen input mismatch");
const output=run(csv,JSON.parse(prior));
if(process.argv.includes("--check")){if(JSON.stringify(output)!==JSON.stringify(JSON.parse(read("./E047.json"))))throw Error("E047 mismatch");console.log("E047 OK")}else console.log(JSON.stringify(output,null,2));
