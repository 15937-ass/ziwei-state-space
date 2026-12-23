// E088 closure audit and bounded adaptive query probe; no model or training.
import fs from 'node:fs';
import crypto from 'node:crypto';
function run(inventory,audit,contract,query,source,gate,aux,hua,grade,milestones){
 const req=(v,m)=>{if(!v)throw Error(m)},B=grade.branches,mod=x=>(x%12+12)%12, sum=(a)=>a.reduce((x,y)=>x+y,0);
 const s=inventory.summary, selected=contract.exclusion.filter(x=>x.disposition!=="defer_outside_pilot");
 req(inventory.matrix.length===14&&sum(inventory.matrix.map(x=>x.claims))===250&&sum(inventory.matrix.map(x=>x.candidates))===182&&sum(inventory.matrix.map(x=>x.reviews))===241&&sum(inventory.matrix.map(x=>x.career.n))===842,"inventory");
 req(audit.audit_rows.length===182&&new Set(audit.audit_rows.map(x=>x.key)).size===182&&contract.exclusion.length===182&&selected.length===5,"card audit");
 req(audit.summary.independent_eligible===0&&contract.summary.semantic_eligible===0&&source.summary.independent_semantic_accepted===0&&gate.summary.actual_semantic_eligible===0,"gate");
 req(selected.every(x=>source.matrix.some(y=>y.key===x.key))&&gate.sources.every(x=>selected.some(y=>y.key===x.key)),"candidate continuity");
 const known=new Set(aux.rules.map(x=>x.star));
 const coverage=["sun","moon"].map(k=>({scope:k,listed:source.source[k].emitters,covered:source.source[k].emitters.filter(x=>known.has(x)),uncovered:source.source[k].emitters.filter(x=>!known.has(x))}));
 const missing=[...new Set(coverage.flatMap(x=>x.uncovered))];
 req(missing.length===6&&coverage[0].covered.length===3&&coverage[1].covered.length===2,"missing coverage");
 // Novel, bounded feasibility probe: exact adaptive minimax on the three E085 star-only observations.
 const fields=contract.contract.input_fields.slice(1),rows={"太阳":new Map(),"太阴":new Map()};
 for(let z=0;z<12;z++)for(let star of Object.keys(rows)){
  let i=grade.stars.indexOf(star),p=mod(i<6?z+grade.geometry.zi_offsets[i]:grade.geometry.fu_anchor_constant-z+grade.geometry.fu_offsets[i-6]);
  for(let t=0;t<12;t++)for(let y=0;y<60;y++){
   let g=y%10,b=y%12,slot=hua.rows[g].indexOf(star);
   let v=[B[p],grade.raw_primary[i][p],slot<0?"none":hua.kinds[slot],B[[2,11,8,5][b%4]],B[mod([2,3,1,9][b%4]+t)],B[mod([10,10,3,10][b%4]+t)]];
   let key=JSON.stringify(v);if(!rows[star].has(key))rows[star].set(key,{v,w:0});rows[star].get(key).w++;
  }
 }
 const tests=[["太阳","temple_horse_fire_or_bell",3],["太阴","temple_and_lu",2],["太阴","temple_lu_horse_or_fire",4]];
 const probes=tests.map(([star,target,fixed])=>{
  const r=[...rows[star].values()],inFour=(p,q)=>[0,4,6,8].includes(mod(B.indexOf(q)-B.indexOf(p)));
  const label=r.map(({v})=>v[1]==="庙"&&(target==="temple_horse_fire_or_bell"?(inFour(v[0],v[3])||inFour(v[0],v[4])||inFour(v[0],v[5])):v[2]==="禄"&&(target==="temple_and_lu"||inFour(v[0],v[3])||inFour(v[0],v[4]))));
  const weight=sum(r.map(x=>x.w)),pos=sum(r.map((x,i)=>label[i]?x.w:0));req(r.length===1728&&weight===8640&&pos===contract.counts[star][target].true,"probe marginal");
  const memo=new Map();
  function solve(ids,mask){
   if(ids.every(i=>label[i]===label[ids[0]]))return {depth:0,total:0,first:[]};
   const key=mask+":"+ids.join(",");if(memo.has(key))return memo.get(key);
   let best={depth:Infinity,total:Infinity,first:[]};
   for(let k=0;k<6;k++)if(!(mask>>k&1)){
    const g=new Map();for(let i of ids){let v=r[i].v[k];if(!g.has(v))g.set(v,[]);g.get(v).push(i)}
    if(g.size===1)continue;
    let child=[...g.values()].map(a=>solve(a,mask|1<<k));
    let depth=1+Math.max(...child.map(x=>x.depth)),total=sum(ids.map(i=>r[i].w))+sum(child.map(x=>x.total));
    if(depth<best.depth||depth===best.depth&&total<best.total)best={depth,total,first:[fields[k]]};
    else if(depth===best.depth&&total===best.total)best.first.push(fields[k]);
   }
   req(Number.isFinite(best.depth),"unresolved full observation");memo.set(key,best);return best;
  }
  const best=solve(r.map((_,i)=>i),0);
  // Verify E085 nonadaptive minimum from scratch via all fixed subsets of raw fields.
  let min=7;for(let mask=0;mask<64;mask++){
   const size=fields.filter((_,i)=>mask>>i&1).length;if(size>=min)continue;const m=new Map();let ok=true;
   for(let i=0;i<r.length;i++){let k=JSON.stringify(r[i].v.filter((_,j)=>mask>>j&1));if(m.has(k)&&m.get(k)!==label[i]){ok=false;break}m.set(k,label[i]);}
   if(ok)min=size;
  }
  req(min===fixed&&best.depth<=min,"fixed baseline");
  return {star,target,views:weight,unique:r.length,positive:pos,fixed_minimax:min,adaptive_minimax:best.depth,adaptive_policy_weighted_queries:best.total,weighted_mean:best.total/weight,first_fields:best.first,memo_states:memo.size,scope:"unit-cost raw field queries; chosen recursively minimax then lower weighted total among child-minimax policies; no claim globally optimal mean at fixed root depth"};
 });
 return {experiment:"E088",scope:"S7 closure and dependency routing; limited adaptive structure probe",milestones:milestones.map(([n,sha])=>({experiment:"E"+String(n).padStart(3,"0"),sha})),coverage:{stars:s.stars,claims:s.claims,candidates:s.candidates,reviews:s.reviews,career_rows:s.career_rows,trace_cards:audit.summary.cards,source_linked_cards:s.candidate_linked_reviews,condition_missing:audit.summary.missing_condition_cards,raw_span_missing:audit.summary.raw_card_span_absent,trace_span_missing:audit.summary.trace_span_absent,prior_numeric_references:audit.summary.prior_ref_cards,prior_flags:audit.summary.flags,detailed_cards:audit.summary.cards,source_lookup:2,structural_only:3,deferred:177,semantic_eligible:0,semantic_accepted:0},emitter_coverage:coverage,uncovered_named_stars:missing,adaptive_probe:probes,decision:{S7_material:"covered declared range; stop repeated card/proxy/audit expansion unless new evidence or source-specific structural gap",S7_semantic:"blocked independent criteria and adjudication",S6:"pending private isolated model gate, no authorization to run",S8:"blocked; no fit or training",next:"E089 S4/S7 upstream structural gap: source-audit natal placement of six named auxiliary stars, verify source-specific dependencies and offsets, then finite abstract enumeration only where formulas verified; no unsupported formula, birth engine or semantic label",alternative:"adaptive query policy exact full 4048 ambiguous classes only if later needed; not model skill; S9 process source audit as separate approved route; Lean E046 compiler gap and #981 calendar/engine remain open"},PI_decisions:[{id:"D1",need:"Approve independent S6 protocol, evaluator, private isolated environment, model/tool version and thresholds before reveal",status:"pending; do not run"},{id:"D2",need:"Approve S7 independent claim-level review, qualified independent annotation/provenance, disjoint groups and private seal; if infeasible stop semantic training",status:"pending; no actual labels"},{id:"D3",need:"Choose whether to pursue source-specific six-star structural extension; within existing research authorization this is next nondependent test, no formal rule changes",status:"research only"}],limits:["no new independent evidence; source audit still same author","listed stars coverage not exhaustive; formula source availability not yet verified","three star-only adaptive probes not full E085 4048 ambiguous classes; mean weights are synthetic enumerated views not real population","S7 not accepted; no model or training; no real birth feasibility","historical #981, calendar, engine, misc/flow stars, E046 Lean and source ambiguities retained"]};
}
const refs={"E078.json":"999bf4f6bf57515344af79fd5d6dccc2be405183","E083.json":"943c855c85569fb348fb5b76814b66264c78e9f5","E084.json":"ad1b69c17f748c507aee11a491c2f3e8447e7644","E085.json":"7f1374118d2c83e631dabd3e9ca87a92fb3d71df","E086.json":"b7a0f978360ba80a74f9acc308ba4372b8bdbee6","E087.json":"90448224bf8a386b8dd9d11fb5a2f3be0e3a1705","E050.json":"cb36ebc39595476d86d310cc4289162fc43cbe98","E051_fixture.json":"88154189cc2348e49ffdb7bce38751695e0957d7","E053_fixture.json":"3a92c45935eeb1593de708238cc4b2b3277b4ede"},milestones=[[64,"fc3eb0b89b20f28705259d51edc1b5a943fd6fe0"],[65,"539a83a5b5d186ddcbaaa471f1263d97ee627d6d"],[66,"6648ecdd9054243688892b98d5b8be6569ec9a18"],[67,"14336bfa0f82e1ef220b7935d5323d9ee6258aa2"],[68,"062e1e0f75681838431959eed5c9c9a58f7ee810"],[69,"1c444a09fbdae5658cff790e2878a6ec9fbce027"],[70,"6eb513b244d102bbf56cc5e1dd60bb2907316dad"],[71,"4b449bb1683cf6c3a6b25c1112609ba00120b1aa"],[72,"94343a3f1706939a21bb9cbe1903c857021daf64"],[73,"273460fc376c09f66c4f8af69a2c2bbb62f5a97b"],[74,"d1189bd323c7977aa47a48fbfcfa2544edcf2b1b"],[75,"c8c4ffed385ed5f8cbfcc8cf840b8818378a8409"],[76,"1f75a127467a4499d147c0b95b6c580f8dc530be"],[77,"5379d98085dc452d5640a2ae323a89c8277f96ff"],[78,"999bf4f6bf57515344af79fd5d6dccc2be405183"],[79,"8e7c16b1475bc5339f290780af25583cce3dffc1"],[80,"452b94f8f28476dc9d89a836d625c9ffa98589b5"],[81,"773226e3d315e72f94300ede74a8fd345428b869"],[82,"9368919289d89fed92dc099716a1d1b5fe00390f"],[83,"943c855c85569fb348fb5b76814b66264c78e9f5"],[84,"ad1b69c17f748c507aee11a491c2f3e8447e7644"],[85,"7f1374118d2c83e631dabd3e9ca87a92fb3d71df"],[86,"b7a0f978360ba80a74f9acc308ba4372b8bdbee6"],[87,"90448224bf8a386b8dd9d11fb5a2f3be0e3a1705"]];
const input=Object.entries(refs).map(([p,h])=>{const b=fs.readFileSync(new URL(p,import.meta.url));if(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==h)throw Error('input mismatch '+p);return JSON.parse(b.toString('utf8'))});
for(const [n,h] of milestones){const p='E'+String(n).padStart(3,'0')+'.json';const b=fs.readFileSync(new URL(p,import.meta.url));if(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==h)throw Error('history mismatch '+p)}
const r=run(...input,milestones);r.input_commit="3b924947679d77cd7f6d9107d9baa6a36088d6b6";r.input_blobs=refs;
const out=JSON.stringify(r,null,2)+'\n';if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E088.json',import.meta.url),'utf8'))throw Error('result mismatch');console.log('E088 OK')}else console.log(out);
