const fs=require('node:fs'),path=require('node:path');
function run(c){
 const T="T",F="F",U="U",vals=[T,F,U];
 const and=(...a)=>a.includes(F)?F:a.every(v=>v===T)?T:U;
 const or=(...a)=>a.includes(T)?T:a.every(v=>v===F)?F:U;
 const agree=(a,b)=>a===b?a:U;
 function gate(id,x,mode){
 if(mode==="ungated")return T;
 const y=mode==="default_or"?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,v===U?F:v])):x;
 const g=k=>y[k]??U;
 const lunar=()=>or(mode==="default_or"?or(g("moon_fallen"),g("moon_ji")):agree(and(g("moon_fallen"),g("moon_ji")),or(g("moon_fallen"),g("moon_ji"))),g("converging_meet"));
 switch(id){
 case "ZZ-TY-009":return and(g("sun_temple"),g("excess_emitting_meet"));
 case "ZZ-TY-016":return g("sun_excess");
 case "ZZ-TY-017":return g("sun_deficit");
 case "ZZ-TYI-005":return lunar();
 case "ZZ-TYI-006":return and(lunar(),or(g("sun_temple"),g("sun_lu")),g("sun_moon_four"));
 case "ZZ-TYI-007":return and(g("moon_temple"),g("moon_auspicious_transform"),g("moderate_convergence"));
 case "ZZ-TYI-008":return and(g("moon_temple"),g("moon_auspicious_transform"),g("listed_risk_meet"));
 case "ZZ-TYI-Y01":return and(g("fire_bell_present"),g("moon_state_known"));
 default:throw Error(id);
 }}
 // Independent oracle: complete every unknown bit, evaluate Boolean formula for two connector choices.
 function oracle(id,fields,x){
 let outcomes=new Set(),variants=(id==="ZZ-TYI-005"||id==="ZZ-TYI-006")?["AND","OR"]:["AND"];
 let unknown=fields.filter(k=>x[k]===U);
 for(let bits=0;bits<2**unknown.length;bits++){
 const z={};for(const k of fields)z[k]=x[k]===T;
 for(let i=0;i<unknown.length;i++)z[unknown[i]]=Boolean(bits&(1<<i));
 for(const op of variants){
 let b;
 const first=op==="AND"?(z.moon_fallen&&z.moon_ji):(z.moon_fallen||z.moon_ji);
 switch(id){
 case "ZZ-TY-009":b=z.sun_temple&&z.excess_emitting_meet;break;
 case "ZZ-TY-016":b=z.sun_excess;break;
 case "ZZ-TY-017":b=z.sun_deficit;break;
 case "ZZ-TYI-005":b=first||z.converging_meet;break;
 case "ZZ-TYI-006":b=(first||z.converging_meet)&&(z.sun_temple||z.sun_lu)&&z.sun_moon_four;break;
 case "ZZ-TYI-007":b=z.moon_temple&&z.moon_auspicious_transform&&z.moderate_convergence;break;
 case "ZZ-TYI-008":b=z.moon_temple&&z.moon_auspicious_transform&&z.listed_risk_meet;break;
 case "ZZ-TYI-Y01":b=z.fire_bell_present&&z.moon_state_known;break;
 default:throw Error(id);
 }outcomes.add(Boolean(b));
 }}return outcomes.size===2?U:outcomes.has(true)?T:F;
 }
 const models=["ungated","default_or","consensus"],rows=[],perRule={};const empty=()=>({n:0,reference:{T:0,F:0,U:0},models:Object.fromEntries(models.map(m=>[m,{exact:0,false_permit:0,permit_on_F:0,permit_on_U:0,retained_T:0,blocked_T:0}]))});
 const total=empty();function add(a,ref,p){a.n++;a.reference[ref]++;for(const m of models){let v=p[m],s=a.models[m];s.exact+=v===ref?1:0;s.false_permit+=v===T&&ref!==T?1:0;s.permit_on_F+=v===T&&ref===F?1:0;s.permit_on_U+=v===T&&ref===U?1:0;s.retained_T+=v===T&&ref===T?1:0;s.blocked_T+=v!==T&&ref===T?1:0}}
 for(const r of c.rules){let a=perRule[r.id]=empty();for(let i=0;i<3**r.fields.length;i++){let n=i,x={};for(const k of r.fields){x[k]=vals[n%3];n=Math.floor(n/3)}const ref=oracle(r.id,r.fields,x),p=Object.fromEntries(models.map(m=>[m,gate(r.id,x,m)]));add(a,ref,p);add(total,ref,p);rows.push({rule:r.id,x,reference:ref,p})}}
 const mutations=c.mutations.map(m=>{let r=c.rules.find(r=>r.id===m.rule),x={},conflicts=[],ignored=[];for(const k of r.fields){const v=[...new Set(m.facts.filter(f=>f[0]===k).map(f=>f[1]))];if(v.length>1)conflicts.push(k);x[k]=v.length===1?v[0]:U}for(const [k] of m.facts)if(!r.fields.includes(k))ignored.push(k);let observed=gate(m.rule,x,"consensus"),ref=oracle(m.rule,r.fields,x);return {id:m.id,rule:m.rule,x,conflicts,ignored,expected:m.expected,observed,oracle:ref,pass:observed===m.expected&&ref===m.expected,final_valence:null,why:m.why}});
 const mismatch=rows.filter(r=>r.p.consensus!==r.reference);
 return {experiment:c.experiment,total,perRule,rows,mutations,independent_oracle_mismatches:mismatch.length,semantic_conflict:"T gates are necessary local support only; 007 and 008 may both be T and cannot be collapsed into a final valence; Y01 has no polarity output even when review gate T",no_independent_training_targets:true};
}
const cfg=JSON.parse(fs.readFileSync(path.join(__dirname,'E037.config.json'),'utf8'));const r=run(cfg),rev=run({...cfg,rules:[...cfg.rules].reverse().map(x=>({...x,fields:[...x.fields].reverse()})),mutations:cfg.mutations.map(m=>({...m,facts:[...m.facts].reverse()})).reverse()});if(r.independent_oracle_mismatches||r.mutations.some(m=>!m.pass)||JSON.stringify(r.total)!==JSON.stringify(rev.total)||rev.mutations.some(m=>!m.pass))throw Error('validation');r.validation={oracle_agreement:true,reverse_order_invariant:true,mutation_pass:r.mutations.length};console.log(JSON.stringify(r,null,2));
