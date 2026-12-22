// Run from research/autoresearch: node e029.cjs > E029.replay.json
const fs=require("node:fs");
const anchors={
  "CA02-170": {
    "page": 136,
    "pdf": 68,
    "roles": [
      [
        "天机",
        "化忌",
        "吉曜",
        "同会"
      ]
    ],
    "scope": "明确承接；太阳化科是新增限定"
  },
  "CA02-171": {
    "page": 136,
    "pdf": 68,
    "roles": [
      [
        "前格",
        "命宫",
        "太阳",
        "化科"
      ]
    ],
    "scope": "暂按审计所连的紧邻子句作为文档锚点；唯字修饰范围未独立裁决，不计确定真值"
  },
  "CA05-473": {
    "page": 144,
    "pdf": 72,
    "roles": [
      [
        "廉贞",
        "紫微",
        "吉曜",
        "百官朝拱"
      ],
      [
        "廉贞",
        "紫微七杀",
        "武曲七杀",
        "廉贞七杀"
      ]
    ],
    "scope": "文武分支为替代关系，末句共同限定；未裁决具体星类谓词"
  }
};
function experiment(g,anchors){
 const pool=new Map();for(const x of g)for(const p of x.parent_records){if(pool.has(p.source_rule_id)&&JSON.stringify(pool.get(p.source_rule_id))!==JSON.stringify(p))throw Error("inconsistent parent registry");pool.set(p.source_rule_id,p)}
 const index=new Map(g.map(x=>[x.source_rule_id,x]));
 const clone=x=>JSON.parse(JSON.stringify(x));
 const known=new Set(["LOCAL_STRUCTURE_READY","MULTI_CLASS_BLOCKED","SOURCE_UNDERDETERMINED","NOT_IN_CONTEXTUAL_ACTIVATION_CLOSURE"]);
 function structural(x,override,trail=[]){
   if(trail.includes(x.source_rule_id))return false;
   if(x.antecedent_rule_ids.length!==x.parent_records.length||new Set(x.antecedent_rule_ids).size!==x.antecedent_rule_ids.length||new Set(x.parent_records.map(p=>p.source_rule_id)).size!==x.parent_records.length)return false;
   if(!((x.parent_composition==="SINGLE_PARENT"&&x.antecedent_rule_ids.length===1)||(x.parent_composition==="SOURCE_BRANCH_UNION_SHARED_QUALIFIER"&&x.antecedent_rule_ids.length===2)))return false;
   return x.antecedent_rule_ids.every(id=>{const p=x.parent_records.find(p=>p.source_rule_id===id);
     if(!p||typeof p.in_contextual_activation_closure!=="boolean"||typeof p.explicit_reference_node!=="boolean"||!known.has(p.current_readiness_class)||!Array.isArray(p.current_blockers)||p.current_blockers.some(b=>typeof b!=="string"))return false;
     if(p.in_contextual_activation_closure===(p.current_readiness_class==="NOT_IN_CONTEXTUAL_ACTIVATION_CLOSURE")||(p.current_readiness_class==="LOCAL_STRUCTURE_READY"&&p.current_blockers.length)||(p.in_contextual_activation_closure&&p.current_readiness_class!=="LOCAL_STRUCTURE_READY"&&!p.current_blockers.length)||p.explicit_reference_node!==index.has(id))return false;
     return !p.explicit_reference_node||structural(id===override.source_rule_id?override:index.get(id),override,[...trail,x.source_rule_id]);});
 }
 // Source anchor is textual, not a parent ID lookup. Roles must match distinct parent records.
 function source(x){const roles=anchors[x.source_rule_id].roles;
   function match(i,used){return i===roles.length||x.parent_records.some((p,j)=>!used.includes(j)&&roles[i].every(t=>p.source_condition_text.includes(t))&&match(i+1,[...used,j]))}
   return roles.length===x.parent_records.length&&match(0,[]);
 }
 const original=[],mutations=[];
 for(const id of Object.keys(anchors)){const x=index.get(id);
   original.push({id,structural:structural(x,x),anchor:source(x),scope:anchors[id].scope});
   for(let i=0;i<x.antecedent_rule_ids.length;i++)for(const [alt,p] of pool){
     if(x.antecedent_rule_ids.includes(alt))continue;
     const y=clone(x);y.antecedent_rule_ids[i]=alt;const j=y.parent_records.findIndex(p=>p.source_rule_id===x.antecedent_rule_ids[i]);y.parent_records[j]=clone(p);
     mutations.push({id,old:x.antecedent_rule_ids[i],replacement:alt,structural_pass:structural(y,y),anchor_pass:source(y)});
   }
 }
 const summary=Object.fromEntries(Object.keys(anchors).map(id=>{const m=mutations.filter(x=>x.id===id);return [id,{mutations:m.length,structural_accept:m.filter(x=>x.structural_pass).length,anchor_accept:m.filter(x=>x.anchor_pass).length,both_accept:m.filter(x=>x.structural_pass&&x.anchor_pass).length,anchor_collision_ids:m.filter(x=>x.anchor_pass).map(x=>[x.old,x.replacement])}]}));
 return {parent_pool:pool.size,original,summary,mutations,limitations:["Document anchors manually defined from two inspected pages after seeing graph, not blind and not independent annotation.","CA02-171 exact qualifier scope unresolved; anchor compatibility is not semantic ground truth.","All replacements are synthetic record corruption, not valid counterfactual charts; structural pass is not condition readiness.","Token conjunction is a diagnostic only; semantically similar records can pass. Not a new canonical source index."]};
}
const g=JSON.parse(fs.readFileSync(process.argv[2]||"../../knowledge/wp08/CAREER_ANTECEDENT_DEPENDENCY_GRAPH_65_v0.1.json","utf8")).records;
console.log(JSON.stringify(experiment(g,anchors),null,2));
