// E051 finite textbook mapping, not a production chart engine.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const gitBlob=s=>createHash("sha1").update("blob "+Buffer.byteLength(s)+"\0").update(s).digest("hex");
function run(f,prior){
 const B=[..."子丑寅卯辰巳午未申酉戌亥"],S=[...f.stems],K=f.kinds,req=(x,m)=>{if(!x)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),mod=x=>(x%12+12)%12;
 req(f.rows.length===10&&f.rows.every(a=>a.length===4&&new Set(a).size===4),"table invalid");
 const candidates=obs=>S.filter((g,i)=>obs.every(([k,s])=>f.rows[i][K.indexOf(k)]===s));
 // Separate manual transcription of the source mnemonic into compact tokens.
 const short={廉:"廉贞",破:"破军",武:"武曲",阳:"太阳",机:"天机",梁:"天梁",紫:"紫微",阴:"太阴",同:"天同",昌:"文昌",巨:"巨门",贪:"贪狼",曲:"文曲",府:"天府"};
 const oracle=["廉破武阳","机梁紫阴","同机昌廉","阴同机巨","贪阴阳机","武贪梁曲","阳武府同","巨阳曲昌","梁紫府武","破巨阴贪"].map(s=>[...s].map(x=>short[x]));
 let tableMatches=0;for(let i=0;i<10;i++)for(let j=0;j<4;j++){req(f.rows[i][j]===oracle[i][j],"table mismatch");tableMatches++;}
 const single=Object.fromEntries(K.map(k=>[k,{n:0,unique:0,ambiguous:0,miss:0,witnesses:[]}]));
 for(let i=0;i<10;i++)for(let j=0;j<4;j++){const s=f.rows[i][j],k=K[j],a=candidates([[k,s]]),t=single[k];t.n++;req(a.includes(S[i]),"miss");if(a.length===1)t.unique++;else{t.ambiguous++;t.witnesses.push({star:s,stems:a});}}
 const unlabeled={n:0,unique:0,ambiguous:0,max_exact:0};
 const pool=new Map();
 for(const row of f.rows)for(const s of row){if(!pool.has(s))pool.set(s,0);pool.set(s,pool.get(s)+1);unlabeled.n++;}
 for(const n of pool.values()){if(n===1)unlabeled.unique++;else unlabeled.ambiguous+=n;unlabeled.max_exact++;}
 let pairN=0,pairUnique=0,fullUnique=0;
 for(let i=0;i<10;i++){
  req(eq(candidates(K.map((k,j)=>[k,f.rows[i][j]])),[S[i]]),"full");fullUnique++;
  for(let j=0;j<4;j++)for(let k=j+1;k<4;k++){pairN++;if(eq(candidates([[K[j],f.rows[i][j]],[K[k],f.rows[i][k]]]),[S[i]]))pairUnique++;}
 }
 // All known carrier-kind queries plus an impossible one.
 const carriers=[...pool.keys()].sort(),legal={n:0,unique:0,ambiguous:0,conflict:0};
 for(const k of K)for(const s of carriers){const a=candidates([[k,s]]);legal.n++;if(!a.length)legal.conflict++;else if(a.length===1)legal.unique++;else legal.ambiguous++;}
 // Compose finite E047 placements with hour-dependent Chang/Qu; no dates or engine snapshots.
 req(prior.slots.length===144,"geometry input");
 const sites={};for(const z of B){sites[z]={};for(const a of prior.slots.filter(x=>x.z===z))for(const s of a.g?a.g.split("+"):[])sites[z][s]=a.p;req(Object.keys(sites[z]).length===14,"major coverage");}
 function emit(stem,layer,z,h){
  if(!["NATAL","DECADE","YEAR"].includes(layer))return {status:"UNKNOWN_LAYER",records:[]};
  if(stem==null)return {status:"UNKNOWN_STEM",records:[]};
  if(!S.includes(stem))return {status:"INVALID_STEM",records:[]};
  const map={...(z==null?{}:sites[z]),...(h==null?{}:{"文昌":B[mod(10-h)],"文曲":B[mod(4+h)]})};
  return {status:"KNOWN_MAPPING",records:f.rows[S.indexOf(stem)].map((star,j)=>({sourceLayer:layer,sourceStem:stem,kind:K[j],carrier:star,site:map[star]??null}))};
 }
 const loc={cases:0,marks:0,known:0,missingHour:{n:0,unknown:0,identityPreserved:0},missingAnchor:{n:0,unknown:0,identityPreserved:0},samePalaceCases:0,firstSamePalace:null,missingStem:0,missingLayer:0};
 for(const z of B)for(let h=0;h<12;h++)for(const g of S){
  const a=emit(g,"NATAL",z,h).records,hh=emit(g,"NATAL",z,null).records,zz=emit(g,"NATAL",null,h).records;loc.cases++;
  const stripped=x=>x.map(({site,...v})=>v);req(eq(stripped(a),stripped(hh))&&eq(stripped(a),stripped(zz)),"mask changed identity");loc.missingHour.identityPreserved++;loc.missingAnchor.identityPreserved++;
  loc.marks+=a.length;loc.known+=a.filter(x=>x.site!==null).length;
  for(let j=0;j<4;j++){const aux=["文昌","文曲"].includes(a[j].carrier);req(hh[j].site===(aux?null:a[j].site)&&zz[j].site===(aux?a[j].site:null),"mask site mismatch");loc.missingHour.n++;loc.missingAnchor.n++;if(hh[j].site===null)loc.missingHour.unknown++;if(zz[j].site===null)loc.missingAnchor.unknown++;}
  if(new Set(a.map(x=>x.site)).size<4){loc.samePalaceCases++;if(!loc.firstSamePalace)loc.firstSamePalace={z,hour:B[h],stem:g,records:a};}
  if(emit(null,"NATAL",z,h).status==="UNKNOWN_STEM")loc.missingStem++;
  if(emit(g,null,z,h).status==="UNKNOWN_LAYER")loc.missingLayer++;
 }
 const layers=["NATAL","DECADE","YEAR"],mult={n:0,total:0,unique_layer_records:0,pooled_duplicates_cases:0,pooled_removed:0,distinct_carrier_collisions:0,collision_examples:[],natal_unchanged:0,encoding:{}};
 const bins={typed:new Map(),pooled_pairs:new Map(),pooled_carriers:new Map()};
 for(const a of S)for(const b of S)for(const c of S){
   const stems=[a,b,c],rows=stems.flatMap((g,i)=>emit(g,layers[i],null,null).records);
   const typed=rows.map(x=>x.sourceLayer+"|"+x.kind+"|"+x.carrier).sort(),pooled=rows.map(x=>x.kind+"|"+x.carrier),unique=[...new Set(pooled)].sort(),names=[...new Set(rows.map(x=>x.carrier))].sort(),truth=stems.join("");
   req(new Set(typed).size===12,"layer identity collision");mult.n++;mult.total+=rows.length;mult.unique_layer_records+=new Set(typed).size;
   if(unique.length<12){mult.pooled_duplicates_cases++;mult.pooled_removed+=12-unique.length;if(mult.collision_examples.length<3)mult.collision_examples.push({stems,duplicate:pooled.filter((p,i)=>pooled.indexOf(p)!==i)});}
   if(names.length<unique.length)mult.distinct_carrier_collisions++;
   req(eq(rows.slice(0,4),emit(a,"NATAL",null,null).records),"natal changed");mult.natal_unchanged++;
   for(const [k,v] of Object.entries({typed,pooled_pairs:unique,pooled_carriers:names})){const key=v.join(";");if(!bins[k].has(key))bins[k].set(key,[]);bins[k].get(key).push(truth);}
 }
 for(const [k,b] of Object.entries(bins)){const a=[...b.values()];mult.encoding[k]={keys:b.size,unique_inputs:a.filter(v=>v.length===1).length,max_exact:b.size,max_candidates:Math.max(...a.map(v=>v.length)),first_ambiguous:a.find(v=>v.length>1)??null};}
 return {experiment:"E051",input_commit:"5568236fe481c471e01dc167772c33112bbaf3af",table_matches:tableMatches,carrier_count:carriers.length,carriers,single,unlabeled,pair:{n:pairN,unique:pairUnique},full:{n:10,unique:fullUnique},legal,locations:loc,synthetic_layers:mult,lean_status:"not_run"};
}
const prior=read("./E047.json");if(gitBlob(prior)!=="b94b27ab48dbee697d176c508e3445142670520a")throw Error("frozen input mismatch");
const out=run(JSON.parse(read("./E051_fixture.json")),JSON.parse(prior));
if(process.argv.includes("--check")){if(JSON.stringify(out)!==JSON.stringify(JSON.parse(read("./E051.json"))))throw Error("E051 mismatch");console.log("E051 OK")}else console.log(JSON.stringify(out,null,2));
