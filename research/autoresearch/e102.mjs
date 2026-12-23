// E102 source-specific discrete table audit. Research only.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const f=JSON.parse(read("E102_fixture.json"));
const checked=p=>{const s=read(p);if(createHash("sha1").update("blob "+Buffer.byteLength(s)+"\0").update(s).digest("hex")!==f.source_blobs[p])throw Error("input changed "+p);return p.endsWith(".json")?JSON.parse(s):s};
function run(f,prior,code,a89,a92,a93,a94,a96){
 const req=(x,m)=>{if(!x)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),B=prior.branches,N=Array.from({length:12},(_,i)=>i),mod=x=>(x%12+12)%12,valid="庙旺平闲陷地",maps={basic:{},upper:{}},summary=[];
 for(const t of f.tables){req(t.rows.length===12&&t.rows.every(r=>r.length===t.names.length&&[...r].every(c=>valid.includes(c)||"/·".includes(c))),"row");let counts={};for(const c of t.rows.join(""))counts[c]=(counts[c]||0)+1;t.names.forEach((n,i)=>{req(!maps[t.source][n],"duplicate column");maps[t.source][n]=t.rows.map(r=>r[i])});summary.push({source:t.source,page:t.page,heading:t.heading,columns:t.names.length,cells:12*t.names.length,known:t.rows.join("").replace(/[\/·]/g,"").length,missing:(counts["/"]||0)+(counts["·"]||0),counts})}
 const raw=(s,n,b)=>maps[s]?.[n]?.[b]??null,grade=c=>c&&valid.includes(c)?c:null;
 const lookup=(s,n,b)=>{if(!Object.hasOwn(maps,s)||!maps[s][n])return {status:"UNSUPPORTED_SOURCE_OR_NAME",grade:null};if(b==null)return {status:"UNKNOWN_SITE",grade:null};if(!N.includes(b))return {status:"INVALID_SITE",grade:null};let x=raw(s,n,b);return {status:grade(x)?"KNOWN":"UNSPECIFIED_CELL",grade:grade(x),raw:x}};
 const overlap=Object.keys(maps.basic).filter(n=>maps.upper[n]),compare={columns:overlap,n:0,sameKnown:0,bothMissing:0,differentKnown:[],oneMissing:[]};let direct=0,unknown=0,masked=0,invalid=0,offsite={n:0,changed:0,unchanged:0,oneMissing:0,bothMissing:0};
 for(const s of Object.keys(maps))for(const n of Object.keys(maps[s])){req(lookup(s,n,null).status==="UNKNOWN_SITE"&&lookup(s,n,null).grade===null,"mask");masked++;for(const b of [-1,12,1.5,"0"]){req(lookup(s,n,b).status==="INVALID_SITE","invalid");invalid++}
 for(const b of N){let r=lookup(s,n,b),g=grade(raw(s,n,b));req(r.grade===g,"lookup");if(g)direct++;else unknown++;const q=grade(raw(s,n,mod(b+1)));offsite.n++;if(g&&q){offsite[g===q?"unchanged":"changed"]++}else offsite[g||q?"oneMissing":"bothMissing"]++}}
 for(const n of overlap)for(const b of N){const x=grade(raw("basic",n,b)),y=grade(raw("upper",n,b));compare.n++;if(x&&y){if(x===y)compare.sameKnown++;else compare.differentKnown.push({name:n,b,branch:B[b],basic:x,upper:y})}else if(!x&&!y)compare.bothMissing++;else compare.oneMissing.push({name:n,b,basic:x,upper:y})}
 const union=[...new Set([...Object.keys(maps.basic),...Object.keys(maps.upper)])];
 const combined={known:0,conflicts:0,unspecified:0};for(const n of union)for(const b of N){const x=grade(raw("basic",n,b)),y=grade(raw("upper",n,b));if(x&&y&&x!==y)combined.conflicts++;else if(x||y)combined.known++;else combined.unspecified++}
 // Recover E050 finite formula function, without modifying old script or importing CLI.
 const cut=code.slice(code.indexOf(" const B="),code.indexOf(" const range="));
 const rules=new Function(cut+"\nreturn rules;")();
 const reachable={};function add(n,p){(reachable[n]??=new Set()).add(p)}
 for(let i=0;i<60;i++)for(const m of N)for(const h of N){const x={g:i%10,b:i%12,m,h};for(const [n,_,func] of rules)add(n,func(x))}
 for(const row of a89.stats.year_lookup)for(const [i,n] of ["孤辰","寡宿","蜚廉","破碎"].entries())add(n,row.positions[i]);
 for(const a of [a92,a93])for(const row of a.rows)for(const [i,n] of a.names.entries())add(n,row.positions[i]);
 for(const row of a94.rows)for(const [i,n] of a94.names.entries())add(n,row.p[i]);
 for(const row of a96.rows)for(const [i,n] of a96.names.entries())add(n,row.p[i]);
 const legal=[];let notJoined=[];
 const alias={"解神":"月解","截空":"截空正/截空傍"};
 for(const s of Object.keys(maps))for(const n of Object.keys(maps[s])){if(n.startsWith("化")){notJoined.push({source:s,name:n,reason:"mutagen separate"});continue}
 let set=reachable[n],mode="same_name_position_candidate";
 if(n==="解神"){set=reachable["月解"];mode="E096 source alias conditional"}
 if(n==="截空"){set=new Set([...reachable["截空正"],...reachable["截空傍"]]);mode="generic position union only, not role grade"}
 if(!set){notJoined.push({source:s,name:n,reason:"no exact reviewed placement link; do not alias 劫煞/劫杀 or 红惊/红鸾"});continue}
 const positions=[...set].sort((a,b)=>a-b),knownSites=N.filter(b=>grade(raw(s,n,b))),missingReachable=positions.filter(b=>!knownSites.includes(b)),unreachableKnown=knownSites.filter(b=>!positions.includes(b));legal.push({source:s,name:n,mode,reachable:positions,known:knownSites,missingReachable,unreachableKnown})
 }
 const legalCounts={columns:legal.length,reachable:legal.reduce((s,x)=>s+x.reachable.length,0),missingReachable:legal.reduce((s,x)=>s+x.missingReachable.length,0),unreachableKnown:legal.reduce((s,x)=>s+x.unreachableKnown.length,0)};
 const rejectNames=["红鸾","劫杀","流昌","流曲","博士","旬空","天寿","天刑"];let nameNeg=0;for(const s of Object.keys(maps))for(const n of rejectNames){req(lookup(s,n,0).status==="UNSUPPORTED_SOURCE_OR_NAME","unknown name");nameNeg++}
 req(direct===462&&unknown===126&&compare.n===144&&compare.sameKnown===109&&compare.bothMissing===34&&compare.differentKnown.length===1&&combined.conflicts===1&&union.length===37,"counts");
 req(compare.differentKnown[0].name==="化禄"&&compare.differentKnown[0].b===3,"conflict");
 return {experiment:f.experiment,input_commit:f.input_commit,summary,sourceColumns:{basic:Object.keys(maps.basic).length,upper:Object.keys(maps.upper).length,union:union.length,ordinaryRawHeadings:union.filter(n=>!n.startsWith("化")).length,mutagenHeadings:4},combined,compare,controls:{known:direct,missing:unknown,missingSite:masked,invalidSite:invalid,unknownName:nameNeg,offsite},legalCounts,legal,notJoined,limits:["Transcription/source alignment exploratory; no independent second transcription. Raw heading 红惊 is not automatically canonical 红鸾. No claim that all non-major stars are covered.","Lookup on raw source headings only; blanks not grades, no numeric strength, no event semantics, source disagreement preserved; same-name position joins are conditional coverage only, not independent identity adjudication.","E050/E089/E092/E093/E094/E096 finite resolved inputs only, no actual calendar or official engine; no training, independent model/semantic or Lean validation.","JS run function twice; Node wrapper not independently executed; no Python cross-check in this round."]};
}
const result=run(f,...["E053_fixture.json","e050.mjs","E089.json","E092.json","E093.json","E094.json","E096.json"].map(checked));
if(process.argv.includes("--check")){if(JSON.stringify(result)!==JSON.stringify(JSON.parse(read("E102.json"))))throw Error("E102 mismatch");console.log("E102 OK")}else console.log(JSON.stringify(result,null,2));
