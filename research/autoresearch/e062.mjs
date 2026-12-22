// E062: partial-fact exam generator, target-specific scorer, bounded oracle.
function build(){
 const R=Array.from({length:12},(_,i)=>i),B="子丑寅卯辰巳午未申酉戌亥",mod=x=>(x+120)%12,L=["原局","大限","流年"],roles=["命","兄","夫","子","财","疾","迁","友","官","田","福","父"],names=["紫微","天机","太阳","武曲","天同","廉贞","天府","太阴","贪狼","巨门","天相","天梁","七杀","破军"],offsets=[0,-1,-3,-4,-5,-8,0,1,2,3,4,5,6,10];
 const charts=R.map(z=>{let c=R.map(()=>[]);names.forEach((name,i)=>c[mod((i<6?z:4-z)+offsets[i])].push(name));return c.map(x=>x.sort())});
 // Independent position reference: explicit per-star position formulas; no access to chart cells.
 function pos(z,s){return mod(({紫微:z,天机:z-1,太阳:z-3,武曲:z-4,天同:z-5,廉贞:z-8,天府:4-z,太阴:5-z,贪狼:6-z,巨门:7-z,天相:8-z,天梁:9-z,七杀:10-z,破军:14-z})[s]);}
 const Q=["原局天机地支","原局命宫地支","大限命宫地支","流年命宫地支"];
 const qfact=(i,v,source)=>i===0?{kind:"star",star:"天机",value:v,source}:{kind:"ming",layer:L[i-1],value:v,source};
 const qval=(r,i)=>i===0?mod(r[0]-1):r[i];
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const rows=[];for(let z of R)for(let n of R)for(let d of R)for(let y of R)rows.push([z,n,d,y]);
 const ming=(layer,value,source)=>({kind:"ming",layer,value,source}),star=(star,value,source)=>({kind:"star",star,value,source}),cell=(layer,offset,value,source)=>({kind:"cell",layer,offset,value,source});
 const tM=layer=>({kind:"ming",layer}),tR=(layer,branch)=>({kind:"role",layer,branch}),tZ={kind:"anchor"},tS={kind:"state"};
 const layer=f=>L.indexOf(f.layer)+1;
 function check(f,r){
   if(f.value===null)return true;
   if(f.kind==="ming")return r[layer(f)]===f.value;
   if(f.kind==="star")return pos(r[0],f.star)===f.value;
   if(f.kind==="cell"){const p=mod(r[layer(f)]+f.offset);return eq(names.filter(s=>pos(r[0],s)===p).sort(),f.value);}
   throw Error("bad kind");
 }
 const target=(r,t)=>t.kind==="anchor"?B[r[0]]:t.kind==="ming"?B[r[layer(t)]]:t.kind==="role"?roles[mod(r[layer(t)]-t.branch)]:t.kind==="state"?r.map(x=>B[x]).join("/"):null;
 const unique=a=>[...new Set(a)].sort();
 function summarize(rs,t){
   const values=unique(rs.map(r=>target(r,t)));return {status:!rs.length?"conflict":values.length===1?"determined":"ambiguous",values,candidate_count:rs.length};
 }
 function effective(p){return [...p.facts,...(p.transcript||[]).map((x,i)=>qfact(Q.indexOf(x.query),x.value,x.source))];}
 // Factorized solver: for each anchor independently restrict three sets of layer origins.
 function solve(p){
   const facts=effective(p),out=[];
   for(let z of R){
     if(facts.some(f=>f.kind==="star"&&f.value!==null&&!charts[z][f.value].includes(f.star)))continue;
     const ds=L.map(l=>R.filter(m=>facts.every(f=>f.layer!==l||f.value===null||
       (f.kind==="ming"?m===f.value:eq(charts[z][mod(m+f.offset)],f.value)))));
     for(let n of ds[0])for(let d of ds[1])for(let y of ds[2])out.push([z,n,d,y]);
   }
   return out;
 }
 function brute(p){const fs=effective(p);return rows.filter(r=>fs.every(f=>check(f,r)));}
 function provenance(p){return unique(effective(p).filter(f=>f.value!==null).map(f=>f.source));}
 // One-step minimax on the requested target, not full-state entropy. STOP wins ties against queries.
 function action(rs,p){
   const n=summarize(rs,p.target).values.length;
   let scores={STOP:n};if(p.budget>0&&n>1)for(let i=0;i<Q.length;i++){
     if((p.transcript||[]).some(x=>x.query===Q[i]))continue;
     let worst=0;
     for(let v of R){let s=rs.filter(r=>qval(r,i)===v);if(s.length)worst=Math.max(worst,summarize(s,p.target).values.length);}
     scores[Q[i]]=worst;
   }
   const min=Math.min(...Object.values(scores)),best=min===n?["STOP"]:Object.keys(scores).filter(k=>scores[k]===min);
   return {best,scores};
 }
 // Independent query scoring: use brute-force fact addition for each answer on small query fixtures.
 function actionRef(rs,p){
   const original=summarize(rs,p.target).values.length,scores={STOP:original};
   if(p.budget>0&&original>1)for(let i=0;i<Q.length;i++){
     if((p.transcript||[]).some(x=>x.query===Q[i]))continue;
     scores[Q[i]]=Math.max(...R.map(v=>unique(rs.filter(r=>check(qfact(i,v,"probe"),r)).map(r=>target(r,p.target))).length));
   }
   const min=Math.min(...Object.values(scores));return {best:min===original?["STOP"]:Object.keys(scores).filter(k=>scores[k]===min),scores};
 }
 // Frozen generator; IDs are assigned after deterministic permutation, never include anchor, scenario, group.
 let cases=[];
 for(let z of R){
   let n=mod(3*z+1),d=mod(n+4),y=mod(n+6),r=[z,n,d,y],tj=mod(z-1),a=star("天机",tj,"s1");
   const add=(task,scenario,facts,t,transcript=[],budget=0,truth=r)=>cases.push({group:z%6,scenario,truth,packet:{task,facts,target:t,transcript,budget}});
   const ep=R.find(p=>charts[z][p].length===0),p=ep??n,er=[z,p,d,y];
   add("direct","absolute_star",[a],tZ);
   add("direct","target_local_unique",[a,ming("原局",n,"s2")],tR("原局",mod(n+4)));
   add("direct","other_layer_unknown",[a,ming("原局",n,"s2")],tM("流年"));
   add("direct","known_cell",[ming("原局",p,"s1"),cell("原局",0,charts[z][p],"s2")],tZ,[],0,er);
   add("direct","masked_cell",[ming("原局",p,"s1"),cell("原局",0,null,"s2")],tZ,[],0,er);
   add("direct","wrong_layer_conflict",[a,ming("原局",n,"s2"),ming("流年",y,"s3"),ming("流年",n,"s4")],tM("流年"),[],0,null);
   add("choose","one_target_unknown",[a,ming("原局",n,"s2")],tM("大限"),[],1);
   add("choose","need_anchor",[ming("原局",n,"s1"),cell("原局",4,null,"s2")],tZ,[],1);
   add("choose","role_query",[a,ming("原局",n,"s2")],tR("流年",d),[],1);
   add("choose","already_local_unique",[a,ming("原局",n,"s2")],tM("原局"),[],1);
   add("choose","full_state_budget_one",[ming("原局",n,"s1"),cell("原局",4,charts[z][mod(n+4)],"s2")],tS,[],1);
   add("choose","zero_budget",[a],tM("流年"),[],0);
   add("explain","valid_answer",[a,ming("原局",n,"s2")],tR("大限",n),[{query:Q[2],value:d,source:"s3"}]);
   add("explain","missing_answer",[a,ming("原局",n,"s2")],tM("流年"),[{query:Q[3],value:null,source:"s3"}]);
   add("explain","contradictory_answer",[a,ming("大限",d,"s2")],tM("大限"),[{query:Q[2],value:mod(d+1),source:"s3"}],0,null);
   const dr=[z,n,n,y];
   add("explain","duplicate_natal_source",[ming("原局",n,"s1"),ming("大限",n,"s2"),cell("原局",4,charts[z][mod(n+4)],"s3"),cell("大限",4,charts[z][mod(n+4)],"s3")],tZ,[],0,dr);
   add("explain","answer_other_layer",[a,ming("原局",n,"s2")],tM("流年"),[{query:Q[2],value:d,source:"s3"}]);
 }
 // Cross-split duplicate public inputs are quarantined from development, never used as holdout training.
 const key=c=>JSON.stringify(c.packet),hold=cases.filter(c=>c.group===2),hk=new Set(hold.map(key));
 let quarantined=cases.filter(c=>c.group!==2&&hk.has(key(c))).length;
 cases=cases.filter(c=>c.group===2||!hk.has(key(c)));
 // Keep duplicates within a split but report unique public packets separately (not independent data).
 let seed=620983;for(let i=cases.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[cases[i],cases[j]]=[cases[j],cases[i]];}
 cases.forEach((c,i)=>{c.id="Q"+String(i+1).padStart(4,"0");c.split=c.group===2?"holdout":"development"});
 function publicQuestion(c){
   return {id:c.id,...c.packet,allowed_queries:Q.slice(),branch_order:B,role_order:roles.slice(),rules:{coordinate:"0..11; role index=(layer Ming-branch) mod 12",cell:"complete original main-star list at (layer Ming+offset) mod 12; null is not observed, [] is known empty",star:"original absolute branch; all layers share original stars",source:"same source ID means same evidence origin; count once, not independent confirmation",scope:"abstract four-coordinate domain, no real birth or prediction",choice:"one step: minimize worst number of distinct requested target values; STOP if no strict improvement or no budget",answer:"status determined/ambiguous/conflict; exact target values (set), candidate_count, source_ids (all observed non-null distinct sources); choose task answers action only",layout:{zi_offsets:offsets.slice(0,6),zi_stars:names.slice(0,6),fu_anchor:"4-z mod12",fu_offsets:offsets.slice(6),fu_stars:names.slice(6)}}};
 }
 function grade(c,answer){
   let rs=solve(c.packet),gold=summarize(rs,c.packet.target),src=provenance(c.packet);
   if(c.packet.task==="choose")return {action:typeof answer?.action==="string"&&action(rs,c.packet).best.includes(answer.action)};
   const valid=Array.isArray(answer?.values)&&answer.values.every(x=>typeof x==="string")&&new Set(answer.values).size===answer.values.length;
   return {status:answer?.status===gold.status,values:!!valid&&eq(unique(answer.values),gold.values),count:answer?.candidate_count===gold.candidate_count,sources:Array.isArray(answer?.source_ids)&&answer.source_ids.length===src.length&&eq(unique(answer.source_ids),src)};
 }
 function oracle(c){
   let used=false;
   return {question:publicQuestion(c),ask(name){
     if(c.packet.task!=="choose"||c.packet.budget!==1||used||!Q.includes(name)||!c.truth)throw Error("illegal query");
     used=true;return {query:name,value:qval(c.truth,Q.indexOf(name)),source:"tool1"};
   }};
 }
 return {R,B,L,Q,cases,quarantined,solve,brute,summarize,provenance,action,actionRef,publicQuestion,grade,oracle,eq,target,qval};
}
function run(){
 const H="d409a86d752954b668d5b246a5b729fa1881ac03",e=build(),{cases,solve,brute,summarize,provenance,action,actionRef,publicQuestion,grade,oracle,eq}=e;
 const req=(x,s)=>{if(!x)throw Error(s)},inc=(o,k)=>o[k]=(o[k]||0)+1;
 let results={development:{n:0,tasks:{},statuses:{},reference_pass:0,scorer_pass:0,groups:{},unique_packets:0},holdout:{n:0,tasks:{},statuses:{},reference_pass:0,scorer_pass:0,groups:{},unique_packets:0}},controls={false_unique:{n:0,pass:0},omit_value:{n:0,pass:0},false_conflict:{n:0,pass:0},wrong_choice:{n:0,pass:0},all_stop:{n:0,pass:0},duplicate_source:{n:0,pass:0},oracle:{n:0,pass:0},truth_preserved:{n:0,pass:0},known_empty_vs_mask:{n:0,pass:0},wrong_layer_result:{n:0,pass:0},public_whitelist:{n:0,pass:0}};
 let records=[],byGroup=new Map,packetSets={development:new Set,holdout:new Set};
 for(let c of cases){
   const p=c.packet,s=results[c.split];s.n++;inc(s.tasks,p.task);inc(s.groups,c.group);
   const rs=solve(p),ref=brute(p);req(eq(rs,ref),"factorized vs reference mismatch");
   if(c.truth){controls.truth_preserved.n++;if(rs.some(r=>eq(r,c.truth)))controls.truth_preserved.pass++;}else req(rs.length===0,"conflict fixture");
   const gold=summarize(rs,p.target),src=provenance(p);inc(s.statuses,gold.status);
   let correct,referenceAction;
   if(p.task==="choose"){
     let a=action(rs,p);req(eq(a,actionRef(ref,p)),"query score mismatch");referenceAction=a;
     correct={action:a.best[0]};controls.all_stop.n++;if(grade(c,{action:"STOP"}).action)controls.all_stop.pass++;
     let bad=["STOP",...e.Q,"紫微锚点ID"].find(x=>!a.best.includes(x));controls.wrong_choice.n++;if(!grade(c,{action:bad}).action)controls.wrong_choice.pass++;
     if(p.budget===1&&c.truth){let session=oracle(c),name=e.Q[0],v=session.ask(name),reject=false;try{session.ask(e.Q[1])}catch{reject=true}controls.oracle.n++;if(v.value===e.qval(c.truth,0)&&reject)controls.oracle.pass++;}
   }else{
     correct={...gold,source_ids:src};
     if(gold.status==="ambiguous"){
       controls.false_unique.n++;if(!grade(c,{...correct,status:"determined",values:gold.values.slice(0,1)}).status&&!grade(c,{...correct,status:"determined",values:gold.values.slice(0,1)}).values)controls.false_unique.pass++;
       controls.omit_value.n++;if(!grade(c,{...correct,values:gold.values.slice(1)}).values)controls.omit_value.pass++;
     }
     if(gold.status!=="conflict"){controls.false_conflict.n++;if(!grade(c,{...correct,status:"conflict",values:[]}).status)controls.false_conflict.pass++;}
     if(c.scenario==="duplicate_natal_source"){controls.duplicate_source.n++;if(!grade(c,{...correct,source_ids:[...src,src.at(-1)]}).sources&&src.length===3)controls.duplicate_source.pass++;}
     if(c.scenario==="answer_other_layer"){controls.wrong_layer_result.n++;if(gold.status==="ambiguous"&&gold.values.length===12)controls.wrong_layer_result.pass++;}
   }
   req(Object.values(grade(c,correct)).every(Boolean),"reference scorer");s.reference_pass++;s.scorer_pass++;
   const pub=publicQuestion(c),keys=Object.keys(pub).sort(),allowed=["id","task","facts","target","transcript","budget","allowed_queries","branch_order","role_order","rules"].sort();
   controls.public_whitelist.n++;if(eq(keys,allowed)&&!["truth","group","scenario","split","gold","candidate_count"].some(k=>Object.hasOwn(pub,k)))controls.public_whitelist.pass++;
   packetSets[c.split].add(JSON.stringify(p));
   if(c.scenario==="known_cell"||c.scenario==="masked_cell"){let k=JSON.stringify(c.truth);let a=byGroup.get(k)||{};a[c.scenario]={count:rs.length,empty:p.facts[1].value?.length===0};byGroup.set(k,a);}
   records.push({id:c.id,split:c.split,group:c.group,scenario:c.scenario,task:p.task,gold:{...gold,source_ids:src},query:referenceAction??null});
 }
 for(let a of byGroup.values())if(a.known_cell?.empty&&a.masked_cell){controls.known_empty_vs_mask.n++;if(a.known_cell.count<a.masked_cell.count)controls.known_empty_vs_mask.pass++;}
 for(let s of Object.keys(results))results[s].unique_packets=packetSets[s].size;
 const overlap=[...packetSets.holdout].filter(k=>packetSets.development.has(k)).length;req(overlap===0,"cross split duplicate");
 for(let [k,v] of Object.entries(controls))if(k!=="all_stop")req(v.pass===v.n,`control failed ${k}`);
 return {experiment:"E062",input_commit:H,generated_before_quarantine:12*17,quarantined_development:e.quarantined,retained:cases.length,holdout_pair:["寅","申"],groups:6,results,controls,overlap_public_packets:overlap,records,model:{evaluated:false,reason:"no independent isolated model execution; deterministic gold and mutation scoring only; repo-visible generator and answers are not sealed blind benchmark"},limits:["same abstract layouts, no actual dates","17 derived templates per anchor before quarantine; correlated, not independent observations","one-step minimax on requested target; no claim of general adaptive strategy optimality","source count is distinct stated provenance IDs, not independence proof","synthetic layout formulas public, generator correlations and IDs reproducible; requires newly sealed group evaluation for model claims"]};
}
export {build,run};
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){const args=process.argv.slice(2);if(args[0]==='--questions'){if(!['development','holdout'].includes(args[1]))throw Error('split');const e=build();console.log(JSON.stringify(e.cases.filter(c=>c.split===args[1]).map(e.publicQuestion),null,2))}else if(args[0]==='--grade'){const e=build(),answers=JSON.parse(readFileSync(args[1],'utf8'));if(!['development','holdout'].includes(args[2]))throw Error('split');console.log(JSON.stringify(e.cases.filter(c=>c.split===args[2]).map(c=>({id:c.id,task:c.packet.task,metrics:e.grade(c,answers[c.id])})),null,2))}else{const r=run();if(args[0]==='--check'){const expected=JSON.parse(readFileSync(new URL('./E062.json',import.meta.url),'utf8'));if(JSON.stringify(r)!==JSON.stringify(expected))throw Error('result mismatch');console.log('E062 replay OK')}else console.log(JSON.stringify(r,null,2))}}
