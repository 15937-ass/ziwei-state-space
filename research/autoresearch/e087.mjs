// E087 public review-shape rejection tests only; no authorization or real labels.
import fs from 'node:fs';
import crypto from 'node:crypto';
function run(trace,audit,old,prev,spec){
 const req=(v,m)=>{if(!v)throw Error(m)},ids=Object.keys(spec),str=x=>typeof x==="string"&&x.trim().length>0,uniq=x=>[...new Set(x)],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 req(prev.summary.independent_semantic_accepted===0&&prev.counts["太阴"].bell_only_difference===36,"prior");
 const sources=ids.map(key=>{
 const t=trace.trace.find(x=>x.key===key),a=audit.audit_rows.find(x=>x.key===key),m=prev.matrix.find(x=>x.key===key);
 req(t&&a&&m&&same(t.claims.map(x=>x.key),m.source_claims),"source linkage");
 req(same(t.claims.map(x=>x.span),a.spans),"span linkage");
 return {key,star:t.star,claims:m.source_claims,spans:a.spans,pages:a.pages,rule_ids:t.source_rule_ids,proxy:m.structural,prior_proxy:a.proxy_reference,prior_proxy_use:a.proxy_use,source_family:"SRC-ZZ-002/Wang",minimum_review_fields:spec[key],unresolved:spec[key].filter(x=>x!=="temple"),eligible:false};
 });
 const sourceGroups=uniq(sources.flatMap(x=>x.spans)),pages=uniq(sources.flatMap(x=>x.pages)),rules=uniq(sources.flatMap(x=>x.rule_ids));
 const checks={
  candidate_scope:(r,s)=>r.key===s.key&&same(r.claims,s.claims)&&same(r.spans,s.spans),
  evidence_kind:r=>r.evidence_kind==="independent_semantic_review",
  complete_conditions:(r,s)=>r.conditions&&same(Object.keys(r.conditions).sort(),[...s.minimum_review_fields].sort())&&s.minimum_review_fields.every(k=>r.conditions[k]?.status==="resolved"&&str(r.conditions[k]?.evidence_ref)),
  label:r=>["supports","contradicts"].includes(r.label)&&str(r.label_reason),
  comparable_context:r=>r.context_status==="comparable"&&str(r.context_ref),
  independent_provenance:(r,s)=>Array.isArray(r.derivation_families)&&r.derivation_families.length>0&&r.derivation_families.every(str)&&!r.derivation_families.includes(s.source_family)&&r.derivation_status==="independent_reviewed"&&str(r.derivation_ref),
  reviewers:r=>Array.isArray(r.reviewers)&&r.reviewers.length>=2&&r.reviewers.every(x=>str(x.id)&&str(x.record_ref)&&str(x.affiliation_group)&&x.blinded===true)&&uniq(r.reviewers.map(x=>x.id)).length===r.reviewers.length&&uniq(r.reviewers.map(x=>x.affiliation_group)).length>=2&&r.agreement==="agreed",
  group_isolation:r=>r.group_status==="disjoint_reviewed"&&str(r.group_manifest_ref),
  protocol:r=>str(r.protocol_ref)&&str(r.rubric_ref)&&r.protocol_frozen===true,
  evidence_ref:r=>str(r.semantic_evidence_ref)&&r.proxy_as_label===false
 };
 const gate=(r,s)=>{
 if(!r||typeof r!=="object")return {schema_pass:false,failed:["record_missing"],semantic_eligible:false,authority:"none"};
 let failed=Object.entries(checks).filter(([k,fn])=>!fn(r,s)).map(([k])=>k);
 return {schema_pass:failed.length===0,failed,semantic_eligible:false,authority:"none; only external PI-approved verified evidence can authorize; this gate cannot establish truth or independence"};
 };
 const template=s=>({key:s.key,claims:s.claims,spans:s.spans,evidence_kind:null,conditions:Object.fromEntries(s.minimum_review_fields.map(k=>[k,{status:"unknown",evidence_ref:null}])),label:null,label_reason:null,context_status:null,context_ref:null,derivation_families:[],derivation_status:null,derivation_ref:null,reviewers:[],agreement:null,group_status:null,group_manifest_ref:null,protocol_ref:null,rubric_ref:null,protocol_frozen:false,semantic_evidence_ref:null,proxy_as_label:null});
 // Purely artificial passing shape; no real evidence or actual reviewer identifiers.
 const synthetic=s=>({...template(s),evidence_kind:"independent_semantic_review",conditions:Object.fromEntries(s.minimum_review_fields.map(k=>[k,{status:"resolved",evidence_ref:"SYNTHETIC:"+k}])),label:"supports",label_reason:"SYNTHETIC",context_status:"comparable",context_ref:"SYNTHETIC",derivation_families:["SYNTHETIC:other"],derivation_status:"independent_reviewed",derivation_ref:"SYNTHETIC",reviewers:[{id:"SYN-A",record_ref:"SYNTHETIC",affiliation_group:"SYN-1",blinded:true},{id:"SYN-B",record_ref:"SYNTHETIC",affiliation_group:"SYN-2",blinded:true}],agreement:"agreed",group_status:"disjoint_reviewed",group_manifest_ref:"SYNTHETIC",protocol_ref:"SYNTHETIC",rubric_ref:"SYNTHETIC",protocol_frozen:true,semantic_evidence_ref:"SYNTHETIC",proxy_as_label:false});
 const mutate=[
 ["wrong_claim",r=>({...r,claims:["wrong"]}),"candidate_scope"],
 ["same_page_wrong_span",r=>({...r,spans:["wrong"]}),"candidate_scope"],
 ["wrong_candidate",r=>({...r,key:"PILOT-TYI-01"}),"candidate_scope"],
 ["structural_proxy",r=>({...r,evidence_kind:"structural_proxy"}),"evidence_kind"],
 ["proxy_as_label",r=>({...r,proxy_as_label:true}),"evidence_ref"],
 ["no_outcome_evidence",r=>({...r,semantic_evidence_ref:" "}),"evidence_ref"],
 ["null_label",r=>({...r,label:null}),"label"],
 ["unknown_label",r=>({...r,label:"unknown"}),"label"],
 ["empty_reason",r=>({...r,label_reason:" "}),"label"],
 ["missing_condition",r=>{let c={...r.conditions};delete c[Object.keys(c)[0]];return {...r,conditions:c}},"complete_conditions"],
 ["unknown_condition",r=>({...r,conditions:{...r.conditions,temple:{status:"unknown",evidence_ref:"SYNTHETIC"}}}),"complete_conditions"],
 ["condition_no_evidence",r=>({...r,conditions:{...r.conditions,temple:{status:"resolved",evidence_ref:null}}}),"complete_conditions"],
 ["same_source_family",r=>({...r,derivation_families:["SRC-ZZ-002/Wang","SYNTHETIC:other"]}),"independent_provenance"],
 ["unverified_lineage",r=>({...r,derivation_status:"unknown"}),"independent_provenance"],
 ["empty_lineage",r=>({...r,derivation_families:[]}),"independent_provenance"],
 ["duplicate_reviewer",r=>({...r,reviewers:[r.reviewers[0],{...r.reviewers[1],id:r.reviewers[0].id}]}),"reviewers"],
 ["same_affiliation",r=>({...r,reviewers:[r.reviewers[0],{...r.reviewers[1],affiliation_group:r.reviewers[0].affiliation_group}]}),"reviewers"],
 ["unblinded",r=>({...r,reviewers:[r.reviewers[0],{...r.reviewers[1],blinded:false}]}),"reviewers"],
 ["disagreement",r=>({...r,agreement:"disagreed"}),"reviewers"],
 ["overlap",r=>({...r,group_status:"overlap"}),"group_isolation"],
 ["group_manifest_missing",r=>({...r,group_manifest_ref:null}),"group_isolation"],
 ["context_unknown",r=>({...r,context_status:"unknown"}),"comparable_context"],
 ["unfrozen_protocol",r=>({...r,protocol_frozen:false}),"protocol"],
 ["rubric_missing",r=>({...r,rubric_ref:null}),"protocol"]
 ];
 const actual=[],tests=[],factorial=[];
 for(const s of sources){
  let b=synthetic(s),g=gate(b,s);req(g.schema_pass&&!g.semantic_eligible,"synthetic shape");
  const row=template(s),a=gate(row,s);req(!a.schema_pass&&!a.semantic_eligible,"blank blocked");
  actual.push({key:s.key,gate:a,reason:"No independent records, approved protocol, sealed manifest or closed semantic conditions available"});
  for(const [name,fn,reason] of mutate){
    const t=gate(fn(b),s);req(!t.schema_pass&&t.failed.includes(reason)&&!t.semantic_eligible,name);
    tests.push({key:s.key,case:name,expected:reason,failed:t.failed});
  }
  // ten independently corrupted fields, all 1024 combinations. Compare to declared exact expected failed set.
  const chosen=["wrong_claim","structural_proxy","missing_condition","null_label","context_unknown","same_source_family","duplicate_reviewer","overlap","unfrozen_protocol","proxy_as_label"].map(k=>mutate.find(x=>x[0]===k));
  let n=0,rejected=0,passed=0;
  for(let mask=0;mask<(1<<chosen.length);mask++){
    let r=b,expected=[];chosen.forEach((q,i)=>{if(mask>>i&1){r=q[1](r);expected.push(q[2])}});
    let t=gate(r,s);req(same([...t.failed].sort(),expected.sort()),"factorial failure");
    req(!t.semantic_eligible,"authority");n++;if(t.schema_pass)passed++;else rejected++;
  }
  factorial.push({key:s.key,n,rejected,passed_shape_only:passed,authorized:0});
 }
 // Same raw source family cannot be treated as independent merely by repeating rules/pages.
 req(rules.length===4&&sourceGroups.length===3&&pages.length===2,"source grouping");
 return {experiment:"E087",scope:"public rejection-gate draft; synthetic shape tests only",summary:{candidates:3,rule_ids:rules.length,unique_spans:sourceGroups.length,unique_pages:pages.length,source_families:1,independent_source_groups:0,blank_records_blocked:actual.length,negative_mutations:tests.length,factorial_cases:factorial.reduce((n,x)=>n+x.n,0),factorial_rejected:factorial.reduce((n,x)=>n+x.rejected,0),synthetic_shape_pass:factorial.reduce((n,x)=>n+x.passed_shape_only,0),actual_semantic_eligible:0,actual_semantic_accepted:0},sources,template: sources.map(template),actual,tests,factorial,gate_names:Object.keys(checks),protocol_status:"not approved, not sealed, no independent review",limits:["local gate verifies record structure and explicit rejection reasons only, cannot authenticate references, reviewer identity, lineage or actual independence","two reviewers and distinct affiliation groups are conservative draft policy not PI-approved; different affiliations do not prove independence","unknown and disagreement are legitimate review outcomes retained outside supervised accepted labels; not counted as failures of experts","same-author/source repetition is not independent evidence; new independent evidence must be checked against full derivation/group manifest externally","no real answers, training, fitting, independent model or S8"]};
}
const refs={"E079.json":"8e7c16b1475bc5339f290780af25583cce3dffc1","E083.json":"943c855c85569fb348fb5b76814b66264c78e9f5","E084.json":"ad1b69c17f748c507aee11a491c2f3e8447e7644","E086.json":"b7a0f978360ba80a74f9acc308ba4372b8bdbee6"};
const spec={"PILOT-TY-02":["temple","emitter_coverage","meeting_scope","excess_rubric","outcome_rubric"],"PILOT-TYI-02":["temple","auspicious_scope","moderation_rubric","outcome_rubric"],"PILOT-TYI-03":["temple","auspicious_scope","emitter_coverage","encounter_quantifier","outcome_rubric"]};
const input=Object.entries(refs).map(([p,h])=>{const b=fs.readFileSync(new URL(p,import.meta.url));if(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==h)throw Error('input mismatch '+p);return JSON.parse(b.toString('utf8'))});
const r=run(...input,spec);r.input_commit="a86d51819270860b24ee6f9479361df7ffeebe5b";r.input_blobs=refs;
const out=JSON.stringify(r,null,2)+'\n';if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E087.json',import.meta.url),'utf8'))throw Error('result mismatch');console.log('E087 OK')}else console.log(out);
