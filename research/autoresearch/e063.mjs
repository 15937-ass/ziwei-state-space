// E063: audit public E062 structure benchmark and legal main-star cooccurrence.
function audit(e,prior){
 const req=(a,s)=>{if(!a)throw Error(s)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),R=e.R,B=e.B,mod=x=>(x+120)%12;
 const goldMap=new Map(prior.records.map(x=>[x.id,x])),rows=e.cases.map(c=>{let rs=e.solve(c.packet),g=e.summarize(rs,c.packet.target),src=e.provenance(c.packet),a=c.packet.task==="choose"?e.action(rs,c.packet):null,old=goldMap.get(c.id);req(old&&old.group===c.group&&old.scenario===c.scenario&&old.split===c.split&&eq(old.gold,{...g,source_ids:src})&&eq(old.query,a),"E062 identity "+c.id);return {c,rs,g,src,a}});
 const dev=rows.filter(r=>r.c.split==="development"),hold=rows.filter(r=>r.c.split==="holdout");
 const unique=xs=>[...new Set(xs)],sorted=xs=>unique(xs).sort();
 function semantic(r,includeTarget=true){const p=r.c.packet;return JSON.stringify([r.rs.map(x=>x.join(",")).join(";"),...(includeTarget?[p.task,p.target,p.budget,e.Q.filter(q=>!p.transcript.some(x=>x.query===q))]:[])]);}
 function shape(r){const p=r.c.packet;return JSON.stringify([p.task,p.budget,p.target.kind,p.target.layer??null,p.facts.map(f=>[f.kind,f.layer??null,f.star??null,f.offset??null,f.value===null?"missing":Array.isArray(f.value)?f.value.length===0?"empty":"nonempty":"present"]),p.transcript.map(t=>[t.query,t.value===null?"missing":"present"])]);}
 function overlap(key){const m=new Map;for(let r of dev){let k=key(r);if(!m.has(k))m.set(k,r)}let hits=hold.filter(r=>m.has(key(r)));return {holdout_rows:hold.length,matched:hits.length,distinct_holdout_keys:new Set(hold.map(key)).size,witness:hits.length?{development:m.get(key(hits[0])).c.id,holdout:hits[0].c.id,candidates:hits[0].rs.length}:null};}
 const overlaps={exact_packet:overlap(r=>JSON.stringify(r.c.packet)),candidate_set:overlap(r=>semantic(r,false)),target_semantic:overlap(r=>semantic(r,true)),template_shape:overlap(shape)};
 // Fit a deliberately weak most-frequent answer using development shape only.
 const modes=xs=>{let m=new Map;for(let x of xs){let k=JSON.stringify(x);m.set(k,(m.get(k)||0)+1)}return JSON.parse([...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0][0]);};
 const buckets=new Map;for(let r of dev){let k=shape(r);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(r);}
 const shortcut={direct_explain:{n:0,covered:0,status:0,values:0,count:0,sources:0,all:0},choose:{n:0,covered:0,action:0}};
 for(let r of hold){let p=r.c.packet,k=shape(r),ds=buckets.get(k),s=p.task==="choose"?shortcut.choose:shortcut.direct_explain;s.n++;if(!ds)continue;s.covered++;let pred=p.task==="choose"?{action:modes(ds.map(x=>x.a.best[0]))}:{status:modes(ds.map(x=>x.g.status)),values:modes(ds.map(x=>x.g.values)),candidate_count:modes(ds.map(x=>x.g.candidate_count)),source_ids:modes(ds.map(x=>x.src))};let g=e.grade(r.c,pred);for(let [k,v] of Object.entries(g))if(v)s[k]++;if(p.task!=="choose"&&Object.values(g).every(Boolean))s.all++;}
 // Projection: explicit singleton target with a non-singleton full state.
 const projection={n:rows.length,unique_target:0,unique_state:0,local_unique_global_multi:0,conflict:0,by_task:{},witness:null};
 for(let r of rows){const t=r.c.packet.task;let s=projection.by_task[t]??={n:0,unique_target:0,unique_state:0,local_unique_global_multi:0,conflict:0};for(let a of [projection,s]){if(a===s)a.n++;if(!r.rs.length)a.conflict++;if(r.g.status==="determined")a.unique_target++;if(r.rs.length===1)a.unique_state++;if(r.g.status==="determined"&&r.rs.length>1)a.local_unique_global_multi++;}if(!projection.witness&&r.g.status==="determined"&&r.rs.length>1)projection.witness={id:r.c.id,target:r.c.packet.target,values:r.g.values,candidates:r.rs.length};}
 // Generator shortcut: infer a hidden year from the generator relationship even when observations do not determine it.
 let hiddenYear={n:0,matches_hidden:0,logically_unique:0,incorrect_if_asserted:0,holdout_n:0,holdout_matches:0,witness:null};
 for(let r of rows){let p=r.c.packet,truth=r.c.truth;if(!truth||p.target.kind!=="ming"||p.target.layer!=="流年"||r.g.status!=="ambiguous")continue;let f=p.facts.find(f=>f.kind==="ming"&&f.layer==="原局"&&f.value!==null);if(!f)continue;let guess=mod(f.value+6);hiddenYear.n++;if(guess===truth[3])hiddenYear.matches_hidden++;if(r.g.values.length===1)hiddenYear.logically_unique++;if(r.g.values.length>1)hiddenYear.incorrect_if_asserted++;if(r.c.split==="holdout"){hiddenYear.holdout_n++;if(guess===truth[3])hiddenYear.holdout_matches++;}if(!hiddenYear.witness)hiddenYear.witness={id:r.c.id,guess:B[guess],actual_hidden:B[truth[3]],possible_values:r.g.values};}
 // All 144 center observations, actual legal main-star layouts. Conditional 2x2 support within each half-turn group.
 const names=["紫微","天机","太阳","武曲","天同","廉贞","天府","太阴","贪狼","巨门","天相","天梁","七杀","破军"],pos=(z,i)=>mod((i<6?z:4-z)+[0,-1,-3,-4,-5,-8,0,1,2,3,4,5,6,10][i]);
 const centers=[];for(let z of R)for(let p of R)centers.push({z,p,g:z%6,at:names.map((_,i)=>pos(z,i))});
 const features={same:[0],trine:[0,4,8],four:[0,4,8,6]};
 const cooccurrence={};
 for(let [key,offs] of Object.entries(features)){let pairs=[],n=0,full=0,atLeastOneGroup=0,equal=0,complement=0,mutualExclusion=0,implication=0;
 for(let i=0;i<14;i++)for(let j=i+1;j<14;j++){let cells=[0,0,0,0],groups=R.slice(0,6).map(()=>[0,0,0,0]);for(let c of centers){let a=offs.includes(mod(c.at[i]-c.p)),b=offs.includes(mod(c.at[j]-c.p)),k=Number(a)*2+Number(b);cells[k]++;groups[c.g][k]++;}n++;let fullGroups=groups.filter(g=>g.every(Boolean)).length;if(cells.every(Boolean))full++;if(fullGroups)atLeastOneGroup++;if(!cells[1]&&!cells[2])equal++;if(!cells[0]&&!cells[3])complement++;if(!cells[3])mutualExclusion++;if(!cells[1]||!cells[2])implication++;pairs.push({stars:[names[i],names[j]],cells_00_01_10_11:cells,full_groups:fullGroups,group_cells:groups});}
 cooccurrence[key]={centers:centers.length,pairs:n,full_factorial_pairs:full,at_least_one_full_half_pair_group:atLeastOneGroup,equal,complement,mutualExclusion,implication,pair_table:pairs};}
 // Check fixed modular offsets for star pairs across the twelve legal anchors.
 let relations=[];for(let i=0;i<14;i++)for(let j=i+1;j<14;j++){let ds=sorted(R.map(z=>mod(pos(z,j)-pos(z,i))));relations.push({stars:[names[i],names[j]],offsets:ds,fixed:ds.length===1});}
 // Paired mutations on existing public inputs; distinguish provenance IDs from logical constraints.
 const changes={exact_duplicate:{n:0,pass:0},duplicate_new_source:{n:0,pass:0},wrong_layer_still_consistent:{n:0,consistent:0,target_changed:0,witness:null},wrong_layer_conflict:{n:0,conflict:0},order_invariance:{n:0,pass:0}};
 for(let r of rows){let p=r.c.packet,f=p.facts.find(f=>f.value!==null);if(f){for(let [kind,copy] of [["exact_duplicate",{...f}],["duplicate_new_source",{...f,source:"new-source"}]]){let m={...p,facts:[...p.facts,copy]},rs=e.solve(m),src=e.provenance(m);changes[kind].n++;if(eq(rs,r.rs)&&src.length===r.src.length+(kind==="duplicate_new_source"?1:0))changes[kind].pass++;}}
 let rev={...p,facts:p.facts.slice().reverse(),transcript:p.transcript.slice().reverse()};changes.order_invariance.n++;if(eq(e.solve(rev),r.rs)&&eq(e.provenance(rev),r.src))changes.order_invariance.pass++;
 if(!r.rs.length)continue;
 for(let i=0;i<p.facts.length;i++){let f=p.facts[i];if(!f.layer||f.value===null)continue;for(let l of e.L){if(l===f.layer)continue;let m={...p,facts:p.facts.map((v,j)=>i===j?{...v,layer:l}:v)},rs=e.solve(m),g=e.summarize(rs,p.target);changes.wrong_layer_still_consistent.n++;changes.wrong_layer_conflict.n++;if(!rs.length){changes.wrong_layer_conflict.conflict++;continue;}changes.wrong_layer_still_consistent.consistent++;if(!eq(g.values,r.g.values)){changes.wrong_layer_still_consistent.target_changed++;if(!changes.wrong_layer_still_consistent.witness)changes.wrong_layer_still_consistent.witness={id:r.c.id,original:f.layer,relabel:l,before:r.g,after:g};}}}
 }
 req(overlaps.exact_packet.matched===0&&rows.length===prior.retained&&projection.unique_target===63&&projection.conflict===24,"prior counts");
 for(let k of ["exact_duplicate","duplicate_new_source","order_invariance"])req(changes[k].pass===changes[k].n,k);
 return {experiment:"E063",input_commit:"34b25ec9a0db2e1d77930c7adc21b3240c3150a1",e062_identity:{n:rows.length,pass:rows.length},overlaps,shape_only_holdout:shortcut,projection,generator_hidden_shortcut:hiddenYear,cooccurrence,offset_relations:{pairs:relations.length,fixed:relations.filter(x=>x.fixed).length,variable:relations.filter(x=>!x.fixed).length,table:relations},mutations:changes,model_gate:{status:"pending",independent_model_run:false,sealed_new_items:false,reason:"no isolated model execution or external private evaluator available; E062 public answers and generator remain regression only"},stage_gate:{S6_algorithm:"bounded abstract structure passed; new cooccurrence constraints retained",S6_model:"not passed; pending isolated run",S7_allowed:"source coverage and legal contrast inventory only; no property model fit, no training or reality claims",S7_blocked:"semantic claims that require missing structural/model validation; no transition to S8"},limits:["144 equally weighted center views from 12 layouts, 6 half-turn groups; not people or independent cases","2x2 presence support is necessary only, not causal identifiability; no property target","shape-only baseline is fitted on public development and scored on already public designated slice","candidate equivalence ignores source labels by design; exact source scoring separate","relabeling is a synthetic error, not real counterfactual"]};
}
function build062(){
 const R=Array.from({length:12},(_,i)=>i),B="子丑寅卯辰巳午未申酉戌亥",mod=x=>(x+120)%12,L=["原局","大限","流年"],roles=["命","兄","夫","子","财","疾","迁","友","官","田","福","父"],names=["紫微","天机","太阳","武曲","天同","廉贞","天府","太阴","贪狼","巨门","天相","天梁","七杀","破军"],off=[0,-1,-3,-4,-5,-8,0,1,2,3,4,5,6,10];
 const charts=R.map(z=>{let c=R.map(()=>[]);names.forEach((s,i)=>c[mod((i<6?z:4-z)+off[i])].push(s));return c.map(x=>x.sort())});
 const Q=["原局天机地支","原局命宫地支","大限命宫地支","流年命宫地支"],layer=f=>L.indexOf(f.layer)+1,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),unique=a=>[...new Set(a)].sort();
 const ming=(layer,value,source)=>({kind:"ming",layer,value,source}),star=(star,value,source)=>({kind:"star",star,value,source}),cell=(layer,offset,value,source)=>({kind:"cell",layer,offset,value,source});
 const tM=layer=>({kind:"ming",layer}),tR=(layer,branch)=>({kind:"role",layer,branch}),tZ={kind:"anchor"},tS={kind:"state"};
 const effective=p=>[...p.facts,...p.transcript.map(t=>{let i=Q.indexOf(t.query);return i===0?star("天机",t.value,t.source):ming(L[i-1],t.value,t.source)})];
 function solve(p){let fs=effective(p),out=[];for(let z of R){if(fs.some(f=>f.kind==="star"&&f.value!==null&&!charts[z][f.value].includes(f.star)))continue;let ds=L.map(l=>R.filter(m=>fs.every(f=>f.layer!==l||f.value===null||(f.kind==="ming"?m===f.value:eq(charts[z][mod(m+f.offset)],f.value)))));for(let n of ds[0])for(let d of ds[1])for(let y of ds[2])out.push([z,n,d,y]);}return out;}
 const target=(r,t)=>t.kind==="anchor"?B[r[0]]:t.kind==="ming"?B[r[layer(t)]]:t.kind==="role"?roles[mod(r[layer(t)]-t.branch)]:r.map(x=>B[x]).join("/");
 function summarize(rs,t){let values=unique(rs.map(r=>target(r,t)));return {status:!rs.length?"conflict":values.length===1?"determined":"ambiguous",values,candidate_count:rs.length}}
 const provenance=p=>unique(effective(p).filter(f=>f.value!==null).map(f=>f.source));
 function action(rs,p){let n=summarize(rs,p.target).values.length,scores={STOP:n};if(p.budget>0&&n>1)for(let i=0;i<4;i++){if(p.transcript.some(x=>x.query===Q[i]))continue;scores[Q[i]]=Math.max(...R.map(v=>summarize(rs.filter(r=>(i===0?mod(r[0]-1):r[i])===v),p.target).values.length));}let min=Math.min(...Object.values(scores));return {best:min===n?["STOP"]:Object.keys(scores).filter(k=>scores[k]===min),scores};}
 function grade(c,a){let rs=solve(c.packet),g=summarize(rs,c.packet.target),src=provenance(c.packet);if(c.packet.task==="choose")return {action:action(rs,c.packet).best.includes(a.action)};return {status:a.status===g.status,values:eq(unique(a.values),g.values),count:a.candidate_count===g.candidate_count,sources:eq(unique(a.source_ids),src)}}
 let cases=[];
 for(let z of R){
   let n=mod(3*z+1),d=mod(n+4),y=mod(n+6),r=[z,n,d,y],a=star("天机",mod(z-1),"s1");
   const add=(task,scenario,facts,t,transcript=[],budget=0,truth=r)=>cases.push({group:z%6,scenario,truth,packet:{task,facts,target:t,transcript,budget}});
   const p=R.find(p=>charts[z][p].length===0)??n,er=[z,p,d,y];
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
   add("explain","duplicate_natal_source",[ming("原局",n,"s1"),ming("大限",n,"s2"),cell("原局",4,charts[z][mod(n+4)],"s3"),cell("大限",4,charts[z][mod(n+4)],"s3")],tZ,[],0,[z,n,n,y]);
   add("explain","answer_other_layer",[a,ming("原局",n,"s2")],tM("流年"),[{query:Q[2],value:d,source:"s3"}]);
 }
 const hk=new Set(cases.filter(c=>c.group===2).map(c=>JSON.stringify(c.packet)));cases=cases.filter(c=>c.group===2||!hk.has(JSON.stringify(c.packet)));
 let seed=620983;for(let i=cases.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;let j=seed%(i+1);[cases[i],cases[j]]=[cases[j],cases[i]];}
 cases.forEach((c,i)=>{c.id="Q"+String(i+1).padStart(4,"0");c.split=c.group===2?"holdout":"development"});
 return {R,B,L,Q,cases,solve,summarize,provenance,action,grade};
}
export {audit,build062};
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){const prior=JSON.parse(readFileSync(new URL('./E062.json',import.meta.url),'utf8'));const r=audit(build062(),prior);if(process.argv.includes('--check')){const expected=JSON.parse(readFileSync(new URL('./E063.json',import.meta.url),'utf8'));if(JSON.stringify(r)!==JSON.stringify(expected))throw Error('result mismatch');console.log('E063 replay OK')}else console.log(JSON.stringify(r,null,2))}
