// E028, Node.js, no dependencies. Run from research/autoresearch: node e028.cjs > E028.replay.json
const fs=require("node:fs"),path=require("node:path");
function experiment(g,c,old){
 const sort=a=>[...new Set(a)].sort(), eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const known=new Set(["LOCAL_STRUCTURE_READY","MULTI_CLASS_BLOCKED","SOURCE_UNDERDETERMINED","NOT_IN_CONTEXTUAL_ACTIVATION_CLOSURE"]);
 const inputs=g.map(x=>({id:x.source_rule_id,ids:[...x.antecedent_rule_ids],local:[...x.local_non_dependency_blockers],composition:x.parent_composition,parents:x.parent_records.map(p=>({id:p.source_rule_id,scope:p.in_contextual_activation_closure,reference:p.explicit_reference_node,status:p.current_readiness_class,blockers:p.current_blockers}))}));
 const map=new Map(inputs.map(x=>[x.id,x]));
 if(map.size!==65||inputs.reduce((n,x)=>n+x.ids.length,0)!==66)throw Error("Unexpected input size");
 function assess(id,override=null,trail=[]){
   if(trail.includes(id))return {complete:false,valid:false,blockers:[],issues:["cycle:"+id]};
   const x=override&&override.id===id?override:map.get(id);
   if(!x)return {complete:false,valid:false,blockers:[],issues:["missing_node:"+id]};
   let issues=[],blockers=[...x.local],complete=true;
   const count=new Map(); for(const p of x.parents)count.set(p.id,(count.get(p.id)||0)+1);
   if(x.parents.length!==x.ids.length||!eq(sort(x.ids),sort(x.parents.map(p=>p.id)))||[...count.values()].some(n=>n!==1))issues.push("id_coverage:"+id);
   if(!((x.composition==="SINGLE_PARENT"&&x.ids.length===1)||(x.composition==="SOURCE_BRANCH_UNION_SHARED_QUALIFIER"&&x.ids.length===2)))issues.push("composition:"+id);
   for(const pid of x.ids){
     const p=x.parents.find(p=>p.id===pid);if(!p){complete=false;continue}
     if(typeof p.scope!=="boolean"||typeof p.reference!=="boolean"||!known.has(p.status)||!Array.isArray(p.blockers)||p.blockers.some(b=>typeof b!=="string")){issues.push("unknown_status:"+pid);complete=false;continue}
     if(p.scope===(p.status==="NOT_IN_CONTEXTUAL_ACTIVATION_CLOSURE")||(p.status==="LOCAL_STRUCTURE_READY"&&p.blockers.length)||(p.scope&&p.status!=="LOCAL_STRUCTURE_READY"&&!p.blockers.length)||p.reference!==map.has(pid)){issues.push("inconsistent_status:"+pid);complete=false;continue}
     if(!p.scope)complete=false;
     blockers.push(...p.blockers);
     if(p.reference){const a=assess(pid,override,[...trail,id]);complete=complete&&a.complete;blockers.push(...a.blockers);issues.push(...a.issues)}
   }
   const valid=!issues.length;complete=complete&&valid;
   return {complete,valid,blockers:sort(blockers),issues:sort(issues),ready:complete&&blockers.length===0};
 }
 const full=inputs.map(x=>({id:x.id,...assess(x.id)}));
 const idx=new Map(g.map(x=>[x.source_rule_id,x]));
 const differences=full.filter(a=>{const x=idx.get(a.id);return a.complete!==x.parent_assessment_complete||!eq(a.blockers,sort(x.effective_dependency_blockers))});
 const ready=full.filter(a=>a.ready).map(a=>a.id).sort();
 const overlap=c.filter(x=>idx.has(x.source_rule_id));const overlapDiff=overlap.filter(x=>ready.includes(x.source_rule_id)!==x.knowledge_condition_ir_ready).map(x=>x.source_rule_id);
 const direct=inputs.filter(x=>!x.local.length&&x.parents.every(p=>p.scope&&p.blockers.length===0)).map(x=>x.id).sort();
 const local=inputs.filter(x=>!x.local.length).map(x=>x.id).sort();
 const mutations=[];
 const clone=x=>JSON.parse(JSON.stringify(x));
 for(const x of inputs)for(const pid of x.ids){
   const impacted=inputs.filter(y=>y.id===x.id||y.ids.includes(x.id));
   for(const mode of ["delete","hide_status","wrong_id"]){
     const altered=clone(x),p=altered.parents.find(p=>p.id===pid);
     if(mode==="delete")altered.parents=altered.parents.filter(p=>p.id!==pid);
     if(mode==="hide_status")delete p.status;
     if(mode==="wrong_id"){const replacement=inputs.flatMap(z=>z.parents).find(q=>!x.ids.includes(q.id));Object.assign(p,clone(replacement))}
     for(const y of impacted){
       const a=assess(y.id,altered);const z=y.id===x.id?altered:y;
       const naive=!z.local.length&&z.parents.length===z.ids.length&&z.parents.every(p=>p.scope&&Array.isArray(p.blockers)&&!p.blockers.length);
       mutations.push({mode,target:x.id,parent:pid,affected:y.id,detected:!a.valid,unsafe_release:!!a.ready,naive_release:naive,was_ready:ready.includes(y.id),issues:a.issues});
     }
   }
 }
 const stats={};for(const mode of ["delete","hide_status","wrong_id"]){const m=mutations.filter(x=>x.mode===mode);stats[mode]={perturbed_edges:66,affected_checks:m.length,undetected:m.filter(x=>!x.detected).length,unsafe_release:m.filter(x=>x.unsafe_release).length,naive_release:m.filter(x=>x.naive_release).length,originally_ready_checks:m.filter(x=>x.was_ready).length}}
 const order=inputs.map(x=>{const y=clone(x);y.ids.reverse();y.parents.reverse();y.local.reverse();y.parents.forEach(p=>p.blockers.reverse());return eq(assess(x.id),assess(x.id,y))});
 const vals=["T","F","U"],and=(a,b)=>a==="F"||b==="F"?"F":a==="T"&&b==="T"?"T":"U",or=(a,b)=>a==="T"||b==="T"?"T":a==="F"&&b==="F"?"F":"U";const truth=[];for(const a of vals)for(const b of vals)for(const q of vals)truth.push({a,b,q,source_form:and(or(a,b),q),conjunction_control:and(and(a,b),q)});
 const chain=sort([...map.get("CA02-171").local,...map.get("CA02-171").parents[0].blockers,...map.get("CA02-170").local,...map.get("CA02-170").parents[0].blockers]);
 if(!eq(chain,assess("CA02-171").blockers))throw Error("chain cross-check failed");
 return {input_counts:{rules:g.length,edges:66,unique_parent_ids:sort(inputs.flatMap(x=>x.ids)).length,census_overlap:overlap.length},allowed_fields:["source_rule_id","antecedent_rule_ids","local_non_dependency_blockers","parent_composition","parent_records.source_rule_id","parent_records.in_contextual_activation_closure","parent_records.explicit_reference_node","parent_records.current_readiness_class","parent_records.current_blockers"],full:{complete:full.filter(a=>a.complete).length,blocked_or_unknown:full.filter(a=>!a.ready).length,ready,local_only:local,immediate_only:direct,reference_differences:differences,overlap_differences:overlapDiff,e027_equal:eq(ready,old.with_dependencies),per_id:full},perturbation:{stats,per_check:mutations,order_invariant:order.filter(Boolean).length,order_total:order.length},special:{chain,CA05_473:assess("CA05-473"),truth_table:truth,truth_disagreements:truth.filter(x=>x.source_form!==x.conjunction_control).length}};
}
const base=process.argv[2]||"../../knowledge/wp08";
const read=n=>JSON.parse(fs.readFileSync(path.join(base,"CAREER_"+n+"_v0.1.json"),"utf8")).records;
const result=experiment(read("ANTECEDENT_DEPENDENCY_GRAPH_65"),read("COMPILER_READINESS_CENSUS_26"),JSON.parse(fs.readFileSync("E027.json","utf8")));
console.log(JSON.stringify(result,null,2));
