import fs from 'node:fs';
const dir=new URL('.',import.meta.url);
function run(f){
 const AND=xs=>xs.includes("F")?"F":xs.every(x=>x==="T")?"T":"U", assert=(v,m)=>{if(!v)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const stateOf=xs=>xs.includes("T")?"supported":xs.includes("U")?"pending":"unsupported";
 function base(x){
  const paths=Object.fromEntries(f.rules.map(r=>[r.id,AND(r.requires.map(k=>x[k]??"U"))]));
  const claims=Object.fromEntries(f.claims.map(c=>[c,stateOf(f.rules.filter(r=>r.claims.includes(c)).map(r=>paths[r.id]))]));return {paths,claims};
 }
 function direct(x,kind){
  const b=base(x),p={...b.paths};
  // intentional negative control: global good condition suppresses all volatility; not an admissible rule.
  if(kind==="global_override"&&p.X3==="T"){p.X1="F";p.X2="F";}
  const broad=Object.fromEntries(f.claims.map(c=>[c,stateOf(f.rules.filter(r=>r.claims.includes(c)).map(r=>p[r.id]))]));
  return {paths:p,claims:broad};
 }
 function annotated(x,kind){
  const b=direct(x,kind),p=b.paths,q=b.claims;
  const pathStatus=(ids)=>stateOf(ids.map(id=>p[id]));
  const statuses={
   volatility:q.volatility,broken_seal_volatility:pathStatus(["X2"]),relative_stability:q.relative_stability,eventual_savings:q.savings,
   current_savings_event:"not_established",no_volatility:"not_established",possible_severe_loss:q.severe_loss,certain_severe_loss:"not_established",
   early_middle_difficulty:pathStatus(["B2"]),late_specific_difficulty:"not_established",never_accumulate:"not_established",accumulation_then_loss_sequence:"not_established"};
  // Flat annotated comparator: same literal qualifications, no inference edges.
  if(kind==="annotated_flat")return {statuses};
  const statements=f.metadata.map(m=>({...m,status:p[m.path]}));
  const edges=f.metadata.filter(m=>m.target).map(m=>({from:m.path,to:m.target,type:m.relation,status:p[m.path],targetStatus:p[m.target],scope:m.scope,overrides:false}));
  return {statuses,statements,edges};
 }
 function flat(x){
  const b=direct(x,"plain"),q=b.claims;
  // Explicitly report where unqualified label lacks an answer to a scope-sensitive question.
  return {volatility:q.volatility,broken_seal_volatility:"not_expressed",relative_stability:q.relative_stability,eventual_savings:"not_expressed",current_savings_event:"not_expressed",no_volatility:"not_expressed",possible_severe_loss:"not_expressed",certain_severe_loss:"not_expressed",early_middle_difficulty:"not_expressed",late_specific_difficulty:"not_expressed",never_accumulate:"not_expressed",accumulation_then_loss_sequence:"not_expressed"};
 }
 const rows=[];let replay=0,flatAgreement=0,total=0,overrideLost=0,overrideDenom=0;
 for(const o of f.oracles)for(const v of f.variants){
  const x={...o.x};for(const k of v.mask)x[k]="U";
  const b=base(x),typed=annotated(x,"typed"),plain=flat(x),strong=annotated(x,"annotated_flat"),negative=annotated(x,"global_override");
  const relevant=f.questions.filter(k=>typed.statuses[k]!=="not_established");
  for(const k of f.questions){total++;assert(typed.statuses[k]===strong.statuses[k],"strong divergence");flatAgreement+=typed.statuses[k]===strong.statuses[k];}
  if(b.paths.X3==="T"&&b.paths.X2==="T"){overrideDenom++;overrideLost+=negative.statuses.broken_seal_volatility!=="supported";assert(typed.statuses.broken_seal_volatility==="supported","independent lost");}
  const ext=Object.fromEntries(f.extensions.map(r=>[r.id,AND(r.requires.map(k=>x[k]??"U"))]));
  rows.push({case:o.case,mode:o.mode,variant:v.id,x,base:b,plain,typed,strong,negative,extension:ext,relevant,unqualifiedNotExpressed:f.questions.filter(k=>plain[k]==="not_expressed").length});if(v.id==="as_is")replay++;
 }
 const find=(i,m,v)=>rows.find(r=>r.case===i&&r.mode===m&&r.variant===v),A=find(0,"single_auspicious","as_is"),Au=find(0,"unresolved_threshold","as_is"),B=find(1,"single_auspicious","as_is");
 const ref=[
 [A,"volatility","supported"],[A,"broken_seal_volatility","supported"],[A,"relative_stability","supported"],[A,"eventual_savings","supported"],[A,"current_savings_event","not_established"],[A,"no_volatility","not_established"],[A,"possible_severe_loss","pending"],[A,"certain_severe_loss","not_established"],
 [Au,"relative_stability","pending"],[Au,"eventual_savings","pending"],[Au,"broken_seal_volatility","supported"],
 [B,"early_middle_difficulty","supported"],[B,"late_specific_difficulty","not_established"],[B,"never_accumulate","not_established"],[B,"accumulation_then_loss_sequence","not_established"],
 [find(0,"single_auspicious","hide_auspicious"),"eventual_savings","pending"],[find(0,"single_auspicious","hide_auspicious"),"broken_seal_volatility","supported"],
 [find(0,"single_auspicious","hide_flank"),"broken_seal_volatility","pending"],[find(0,"single_auspicious","hide_flank"),"volatility","supported"],
 [find(1,"single_auspicious","hide_tiantong"),"early_middle_difficulty","pending"]];
 const checks=ref.map(([r,q,expected])=>{const actual=r.typed.statuses[q];assert(actual===expected,"manual reference "+q);return {case:r.case,mode:r.mode,variant:r.variant,q,expected,actual,plain:r.plain[q],strong:r.strong.statuses[q],negative:r.negative.statuses[q]};});
 assert(B.extension.B5==="T"&&B.extension.B6==="U","extension");
 // Duplicate observation is identity, not another argument: same set of known values.
 const duplicate=rows.map(r=>{const merged=Object.fromEntries([...Object.entries(r.x),...Object.entries(r.x)]);assert(eq(annotated(merged,"typed"),r.typed),"duplicate");return true;});
 return {experiment:"E123",input_commit:f.input_commit,stats:{sourceCases:2,sourceGroups:1,normalReplays:replay,visibilityRows:rows.length,derivedQuestions:total,typedVsAnnotatedFlatAgreement:flatAgreement,globalOverrideLostIndependentPath:overrideLost,globalOverrideEligible:overrideDenom,manualSourceChecks:checks.length,duplicateChecks:duplicate.length},checks,rows,limits:f.limits};
}
const f=JSON.parse(fs.readFileSync(new URL('E123_fixture.json',dir),'utf8'));
const out=JSON.stringify(run(f),null,2)+'\n';
if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E123.json',dir),'utf8'))throw Error('result mismatch');console.log('E123 check passed')}else process.stdout.write(out);
