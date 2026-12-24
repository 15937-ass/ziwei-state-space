// E126 source-contract replay and identifiable representation limits, not a predictive model.
import {readFileSync,writeFileSync} from 'node:fs';
function run(f){
 const keys=x=>[x.natal,x.env,x.scope].join("|"),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),unique=a=>[...new Set(a)].sort(),sorted=a=>[...a].sort(),pairs=[];
 const rows=[];
 // Whole source labels are intentionally not numeric. Equality of visible inputs is a necessary condition for a deterministic exact categorical output.
 for(const mode of ["env_only","parallel_labels","conditional_keys"]){
  const key=x=>mode==="env_only"?[x.env,x.scope].join("|"):mode==="parallel_labels"?[x.natal,x.env,x.scope].join("|"):keys(x);
  const groups=new Map();
  for(const x of f.inputs){const k=key(x);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x.id)}
  let maxExact=0,collisions=[];
  for(const [k,ids] of groups){const count={};for(const id of ids){let o=JSON.stringify(sorted(f.sourceClaims[id]));count[o]=(count[o]||0)+1}maxExact+=Math.max(...Object.values(count));if(Object.keys(count).length>1)collisions.push({ids,distinctClaims:Object.keys(count).length})}
  pairs.push({mode,groups:groups.size,maxExact,collisions});
 }
 const variants=["as_is","hide_natal","hide_env","wrong_scope","duplicate","hide_both"];
 for(const x of f.inputs)for(const variant of variants){
  const n=["hide_natal","hide_both"].includes(variant)?null:x.natal,e=["hide_env","hide_both"].includes(variant)?null:x.env,scope=variant==="wrong_scope"?"不同未获授权宫域":x.scope;
  // no preface case-specific outcome rule. upper p49 is a source-generic conditional contract, tested separately from preface.
  const contract=variant==="duplicate"?[...f.sourceContract,...f.sourceContract]:f.sourceContract;
  const matches=contract.filter(r=>r.scope===scope&&(n===null||r.natal===n)&&(e===null||r.env===e));
  let conditional=matches.length===0?{status:"no_rule",claims:[]}:n===null||e===null?{status:"pending",claims:[],possible:unique(matches.flatMap(r=>r.claims))}:{status:"source_contract",claims:unique(matches.flatMap(r=>r.claims))};
  // naive pool: all claims associated with either visible label; scope retained, no conjunction.
  const union=unique(contract.filter(r=>r.scope===scope&&(n!==null&&r.natal===n||e!==null&&r.env===e)).flatMap(r=>r.claims));
  // independent broad p3 self-caused adversity rule has unresolved joint condition; not a mechanism for specific career/investment outcomes
  const broad= x.group==="preface"&&n==="孤君无道紫微"&&scope===x.scope ?(x.jointAdverse==="T"?"source_generic":"pending"):"no_rule";
  rows.push({id:x.id,variant,conditional,naiveUnion:union,parallelLabels:{natal:n,env:e,scope},broadSelfCaused:broad,actualEvent:"not_inferred"});
 }
 const base=rows.filter(r=>r.variant==="as_is"),test=base.filter(r=>["SL","IL","SJ","IJ"].includes(r.id));
 const control={conditionalExact:test.filter(r=>eq(r.conditional.claims,sorted(f.sourceClaims[r.id]))).length,unionExact:test.filter(r=>eq(r.naiveUnion,sorted(f.sourceClaims[r.id]))).length,unionExtra:test.reduce((n,r)=>n+r.naiveUnion.filter(y=>!f.sourceClaims[r.id].includes(y)).length,0),duplicateInvariant:0,wrongScopeNoRule:0,missingUpperPending:0};
 for(const x of f.inputs){let a=base.find(r=>r.id===x.id),d=rows.find(r=>r.id===x.id&&r.variant==="duplicate"),w=rows.find(r=>r.id===x.id&&r.variant==="wrong_scope");if(eq(a.conditional,d.conditional)&&eq(a.naiveUnion,d.naiveUnion))control.duplicateInvariant++;if(w.conditional.status==="no_rule"&&w.naiveUnion.length===0)control.wrongScopeNoRule++}
 for(const r of rows.filter(r=>["SL","IL","SJ","IJ"].includes(r.id)&&["hide_natal","hide_env","hide_both"].includes(r.variant)))if(r.conditional.status==="pending"&&!r.conditional.claims.length)control.missingUpperPending++;
 // Algebraic design matrix for two original natures, two possible environments, observed only one environment.
 // columns: intercept, natal indicator, alternate environment, interaction; abstract numeric target, not astrology scoring.
 const rank=A=>{let M=A.map(r=>r.slice()),k=0;for(let j=0;j<M[0].length&&k<M.length;j++){let i=M.findIndex((r,i)=>i>=k&&Math.abs(r[j])>1e-9);if(i<0)continue;[M[i],M[k]]=[M[k],M[i]];let d=M[k][j];M[k]=M[k].map(v=>v/d);for(let i=0;i<M.length;i++)if(i!==k){let t=M[i][j];M[i]=M[i].map((v,l)=>v-t*M[k][l])}k++}return k};
 const observed=[[1,0,0,0],[1,1,0,0]],full=[[1,0,0,0],[1,1,0,0],[1,0,1,0],[1,1,1,1]];
 const algebra={observedCells:2,possibleCells:4,rankObservedAdditive:rank(observed.map(r=>r.slice(0,3))),rankObservedInteraction:rank(observed),rankFullAdditive:rank(full.map(r=>r.slice(0,3))),rankFullInteraction:rank(full),unidentified:"environment main effect and interaction in preface; no numeric target assigned"};
 if(control.conditionalExact!==4||control.unionExact!==0||control.duplicateInvariant!==7||control.wrongScopeNoRule!==7||control.missingUpperPending!==12||pairs[0].maxExact!==4||pairs[1].maxExact!==7||algebra.rankObservedInteraction!==2)throw Error(JSON.stringify({control,pairs,algebra}));
 return {experiment:"E126",input_commit:f.input_commit,stats:{sourceRows:7,sourceBlocks:2,conservativeIndependentGroups:1,visibilityRows:rows.length,...control},representation:pairs,algebra,rows,limits:["same local fourth-directions only, not identical full charts","conditional contract replay is not independent semantic prediction","parallel labels retain same input information as conditional keys","preface two different outcomes at one shared environment cannot identify interaction versus natal main effect","upper categorical descriptions not common numeric scale; no interaction magnitude","E125 career stability is a source-specific claim, no general rule"]};
}
const f=JSON.parse(readFileSync(new URL('./E126_fixture.json',import.meta.url),'utf8')); const out=run(f);const p=new URL('./E126.json',import.meta.url);if(process.argv.includes('--check')){if(JSON.stringify(out)!==JSON.stringify(JSON.parse(readFileSync(p,'utf8'))))throw Error('replay mismatch');console.log(out.stats)}else writeFileSync(p,JSON.stringify(out,null,2)+'\n');
