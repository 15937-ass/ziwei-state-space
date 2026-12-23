// E101: audited frozen inputs only. Run node e101.mjs --check.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const blob=s=>createHash("sha1").update("blob "+Buffer.byteLength(s)+"\0").update(s).digest("hex");
const cfg=JSON.parse(read("E101_fixture.json"));
const checked=(p,sha)=>{const s=read(p);if(blob(s)!==sha)throw Error("input mismatch "+p);return s};
const hits={};for(const [p,sha] of Object.entries(cfg.manifest)){const s=checked(p,sha);if(/^E\d{3}\.json$/.test(p))JSON.parse(s);const kind=/^e\d+\.mjs$/.test(p)?"code":p.startsWith("reports/")?"report":"other";if(new RegExp(cfg.search[kind],kind==="code"?"i":"").test(s))hits[p]=true}
if(JSON.stringify(Object.keys(hits).sort())!==JSON.stringify(Object.keys(cfg.hitRecords).sort()))throw Error("scan mismatch");
function run(source,f,old,c){
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),req=(x,m)=>{if(!x)throw Error(m)};
 const start=source.indexOf("function run(f)"),end=source.indexOf("const result=run(fixture);");req(start>=0&&end>start,"source boundary");
 const body=source.slice(start,end),make=x=>new Function(x+"\nreturn run;")();
 const fn=make(body),baseline=fn(f);req(eq(baseline,old),"historical mismatch");
 const patched={...f,chang:c.table[0],qu:c.table[1]};
 let error=null;try{fn(patched)}catch(e){error=String(e)}req(error==="Error: regression","old validator must fail");
 const rewrite=body.replace("walk(5,s,1)","walk(5,[0,1,2,3,2,3,4,5,6,7][s],1)").replace("walk(9,s,-1)","walk(9,[0,1,2,3,2,3,4,5,6,7][s],-1)");req(rewrite!==body&&!rewrite.includes("walk(5,s,1)")&&!rewrite.includes("walk(9,s,-1)"),"rewrite");
 const corrected=make(rewrite)(patched);req(eq(corrected,old),"summary changed");
 const keys=Object.keys(old),metrics=keys.filter(k=>!["experiment","input_commit","limitations"].includes(k));let changedStems=[],changedCells=0;
 for(let g=0;g<10;g++){let n=Number(f.chang[g]!==patched.chang[g])+Number(f.qu[g]!==patched.qu[g]);if(n)changedStems.push(g);changedCells+=n}
 const mod=x=>(x+12)%12,vec=(x,g)=>[...x.noble[g],x.lu[g],mod(x.lu[g]+1),mod(x.lu[g]-1),x.chang[g],x.qu[g]],same=(a,b)=>a.filter((x,i)=>x===b[i]).length;
 let groupChanges=0,oldRemoved=0,newRemoved=0,changedRecords=0;const pairRows=[];
 for(let g=0;g<10;g++)for(let h=0;h<10;h++){const a=vec(f,g),b=vec(f,h),p=vec(patched,g),q=vec(patched,h),before=same(a,b),after=same(p,q);oldRemoved+=before*10;newRemoved+=after*10;groupChanges+=Number(before!==after)*10;changedRecords+=Number(!eq(a,p)||!eq(b,q))*10;if(before!==after)pairRows.push({g,h,old:before,new:after});}
 req(changedCells===12&&oldRemoved===1140&&newRemoved===1140&&groupChanges===80&&changedRecords===840,"pair recompute");
 return {historical_exact:true,table_only_error:error,corrected_summary_identical:true,top_level_keys:keys.length,metric_keys:metrics,unchanged_metric_count:metrics.length,changed_stems:changedStems,changed_cells:changedCells,old_table_vs_source:{n:20,pass:20-changedCells},old_combined_row_test_vs_source:{n:10,pass:10-changedStems.length},corrected_table_vs_source:{n:20,pass:20},pair:{n:1000,oldRemoved,newRemoved,changedPairRemoved:groupChanges,changedPairRecords:changedRecords,changed_ordered_stem_pairs:pairRows},source_support_withdrawn:["E058_fixture.json.chang/qu","E058 flowCheck 10/10 as independent source fidelity","reports/040.md seven-flow source validation as applied to Chang/Qu"],retained_with_scope:["other E058 metrics unchanged under isolated correction","overlay.pooled_flow_name_site 12860 aggregate only","wrong-stem seven-flow distinction 450/500 unchanged, does not verify sites","natal Chang/Qu, four-transform carriers, nobles, Lu neighbors, horse and layer gates not changed by this correction"],corrected_summary:corrected};
}
const input=Object.entries(cfg.core_blobs).map(([p,sha])=>checked(p,sha));
const replay=run(input[0],...input.slice(1).map(JSON.parse));
if(process.argv.includes("--check")){const saved=JSON.parse(read("E101.json"));if(JSON.stringify(replay)!==JSON.stringify(saved.replay))throw Error("E101 replay mismatch");console.log("E101 OK (130 frozen file scan + numeric replay)")}else console.log(JSON.stringify({hits,replay},null,2));
