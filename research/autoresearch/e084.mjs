// E084 public development only; no semantic labels or model run.
import fs from 'node:fs';
import crypto from 'node:crypto';
function run(trace,audit,hua,grade,old){
 const req=(v,m)=>{if(!v)throw Error(m)}, mod=x=>(x%12+12)%12,B=grade.branches;
 const AND=(...v)=>v.includes(false)?false:v.every(x=>x===true)?true:null;
 const OR=(...v)=>v.includes(true)?true:v.every(x=>x===false)?false:null;
 const keys=["star","branch","grade","hua","horse","fire","bell"];
 const values={star:["太阳","太阴"],branch:B,grade:["庙","旺","平","闲","陷","地"],hua:[...hua.kinds,"none"],horse:B,fire:B,bell:B};
 function validate(x){return x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k)&&(x[k]===null&&k!=="star"||values[k].includes(x[k])))}
 const four=(a,b)=>a===null||b===null?null:[0,4,6,8].includes(mod(B.indexOf(b)-B.indexOf(a)));
 const eq=(a,b)=>a===null?null:a===b;
 function evaluate(x){
  req(validate(x),"invalid observation");
  const temple=eq(x.grade,"庙"),lu=eq(x.hua,"禄"),hf=OR(four(x.branch,x.horse),four(x.branch,x.fire)),bell=four(x.branch,x.bell);
  return {temple,lu,horse_or_fire_in_four:hf,bell_in_four:bell,temple_and_lu:AND(temple,lu),temple_lu_horse_or_fire:AND(temple,lu,hf),temple_horse_fire_or_bell:AND(temple,OR(hf,bell))};
 }
 const counts={},witness={},unique=new Set(),groups=new Map();let n=0,masked=0,oracle=0;
 const bump=(obj,k)=>obj[k]=(obj[k]??0)+1;
 for(let z=0;z<12;z++)for(const star of ["太阳","太阴"]){
  const i=grade.stars.indexOf(star),p=mod(i<6?z+grade.geometry.zi_offsets[i]:grade.geometry.fu_anchor_constant-z+grade.geometry.fu_offsets[i-6]);
  const gd=grade.raw_primary[i][p];
  for(let t=0;t<12;t++)for(let y=0;y<60;y++){
   const m=mod(p+8-2+t),g=y%10,b=y%12;
   req(mod(m+2-t)===mod(p+8),"career constraint");
   const slot=hua.rows[g].indexOf(star);
   const x={star,branch:B[p],grade:gd,hua:slot===-1?"none":hua.kinds[slot],horse:B[[2,11,8,5][b%4]],fire:B[mod([2,3,1,9][b%4]+t)],bell:B[mod([10,10,3,10][b%4]+t)]};
   const r=evaluate(x);n++;
   const c=counts[star]??={};for(const [k,v] of Object.entries(r)){bump(c[k]??={},String(v));witness[star+"/"+k+"/"+v]??=x}
   // Direct arithmetic cross-check of corrected narrow predicate, independent of evaluate.
   const q=[0,4,6,8].map(d=>mod(p+d));
   const direct=gd==="庙"&&slot===0&&(q.includes(B.indexOf(x.horse))||q.includes(B.indexOf(x.fire)));
   req(direct===r.temple_lu_horse_or_fire,"direct mismatch");oracle++;
   // Mask both known emitters. Known false must not be manufactured; with other necessary gate false, AND can still be false.
   const u=evaluate({...x,horse:null,fire:null});
   req(u.horse_or_fire_in_four===null&&u.temple_lu_horse_or_fire===(r.temple_and_lu?null:false),"mask invariant");masked++;
   unique.add(JSON.stringify(x));const k=star+"/"+(z%6);groups.set(k,(groups.get(k)??0)+1);
  }
 }
 req(n===17280,"n");
 req(JSON.stringify(counts["太阴"].temple_and_lu)===JSON.stringify(old.totals["太阴"].gates.moon_temple_and_lu),"moon marginal");
 req(counts["太阳"].temple_horse_fire_or_bell.true===old.totals["太阳"].gates.sun_temple_and_known_emitter.true,"sun marginal");
 const test=[true,false,null];let truthCases=0;
 for(const a of test)for(const b of test)for(const c of test){
  const expand=v=>v===null?[true,false]:[v];const completions=expand(a).flatMap(x=>expand(b).flatMap(y=>expand(c).map(z=>x&&y&&z)));const expected=completions.every(Boolean)?true:completions.every(x=>!x)?false:null;req(AND(a,b,c)===expected,"three-state AND");const dis=expand(a).flatMap(x=>expand(b).map(y=>x||y));req(OR(a,b)===(dis.every(Boolean)?true:dis.every(x=>!x)?false:null),"OR");truthCases++;
 }
 const fixture=witness["太阴/temple_lu_horse_or_fire/true"];
 req(!!fixture,"positive missing");
 const invalid=[{...fixture,claim_id:"PILOT-TYI-03"},{...fixture,answer:true},{...fixture,source_page:19},{...fixture,expected:"convergence"},{...fixture,horse:{branch:"子",label:"answer"}},{...fixture,hua:"吉化"},{...fixture,star:null},Object.fromEntries(Object.entries(fixture).filter(([k])=>k!=="fire"))];
 req(invalid.every(x=>!validate(x)),"leakage allowlist");
 const selected={
 "PILOT-TY-01":"source_direction_candidate_only",
 "PILOT-TYI-01":"source_direction_candidate_only",
 "PILOT-TY-02":"local_temple_known_emitter_only",
 "PILOT-TYI-02":"local_temple_lu_only",
 "PILOT-TYI-03":"local_temple_lu_horse_or_fire_only"};
 const exclusion=audit.audit_rows.map(x=>({key:x.key,star:x.star,disposition:selected[x.key]??"defer_outside_pilot",semantic_supervision:"excluded",reason:selected[x.key]?"no independent semantic label; local predicate/source description not target truth":"not selected for narrowed pilot; preserve historical card"}));
 req(exclusion.length===182&&new Set(exclusion.map(x=>x.key)).size===182&&Object.keys(selected).every(k=>trace.trace.some(x=>x.key===k)),"coverage");
 req(audit.issues.some(x=>x.key==="PILOT-TYI-03"&&x.action==="not_supporting"),"old correction");
 const examples={positive:fixture,negative:witness["太阴/temple_lu_horse_or_fire/false"],masked:{...fixture,horse:null,fire:null}};
 const example_outputs=Object.fromEntries(Object.entries(examples).map(([k,v])=>[k,evaluate(v)]));
 return {experiment:"E084",scope:"public_development_only",summary:{cards:182,selected:5,direction_candidates:2,modifier_candidates:3,deferred:177,semantic_eligible:0,semantic_accepted:0,abstract_views:n,unique_public_inputs:unique.size,masked_views:masked,direct_crosschecks:oracle,truth_table_cases:truthCases,rejected_injections:invalid.length},counts,witness,examples,example_outputs,exclusion,correction:{key:"PILOT-TYI-03",withdrawn:"E065:totals.太阴.gates.over_readings_disagree",replacement:"temple_lu_horse_or_fire",scope:"literal 庙 AND natal 化禄 AND 天马/火星 at least one in four directions; not complete 吉化/发射集合/会合 semantics or QI-05",full_semantic_gate:"unknown; not evaluated",other_auspicious_hua:"not adjudicated",other_emitters:"not covered; unknown not absent"},contract:{input_fields:keys,allowed_values:values,unknown:"null; none means known no natal transformation, not missing",output_fields:Object.keys(example_outputs.positive),output_values:[true,false,null],no_semantic_answer_fields:true,source_audit_separate:true,public_not_blind:true,grouping:"all public rows development only; source/variant, half-turn, observation equivalence, full stem row must remain grouped; no independent split claimed",nominal_half_turn_groups:[...groups.entries()],semantic_output:"not authorized; independent labels and sealed protocol required"},checks:{direct_oracle:oracle,masked:masked,truthCases,invalid:invalid.length},gates:{S6:"pending",S8:"blocked",training:false,fit:false,independent_model:false}};
}
const refs={"E079.json":"8e7c16b1475bc5339f290780af25583cce3dffc1","E083.json":"943c855c85569fb348fb5b76814b66264c78e9f5","E051_fixture.json":"88154189cc2348e49ffdb7bce38751695e0957d7","E053_fixture.json":"3a92c45935eeb1593de708238cc4b2b3277b4ede","E065.json":"539a83a5b5d186ddcbaaa471f1263d97ee627d6d"};
const input=Object.entries(refs).map(([p,h])=>{const b=fs.readFileSync(new URL(p,import.meta.url));if(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==h)throw Error('input mismatch '+p);return JSON.parse(b.toString('utf8'))});
const r=run(...input);r.input_commit="633fc210547af81a309abec6601f19fde01666cb";r.input_blobs=refs;
const out=JSON.stringify(r,null,2)+'\n';if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E084.json',import.meta.url),'utf8'))throw Error('result mismatch');console.log('E084 OK')}else console.log(out);
