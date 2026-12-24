import {area,mod,normalize,inspect,triAnd,triOr,same} from './core.mjs';
import {answerQuestion} from './question.mjs';
const range=Array.from({length:12},(_,i)=>i),uniq=a=>[...new Set(a)],sort=a=>[...a].sort(),copy=a=>JSON.parse(JSON.stringify(a));
const roleIndex={life:0,finance:4};
const key=r=>[r.layer,r.period,r.name,r.site].join(":");
function anchor(q,a,chart){
 const k={N:"natal",D:"decade",Y:"annual"}[q.layer],x=a[k];
 if(!chart||!x||x.chart!==chart||x.layer!==q.layer||x.period!==q.period||!x.source||!range.includes(x.root)||!Object.hasOwn(roleIndex,q.role))return null;
 return {...x,center:mod(x.root-roleIndex[q.role])};
}
function one(rows,c,name,sites){
 const scope={layer:c.layer??"P",period:c.period??"fixed"};
 const x=inspect(rows,scope,{dnf:[[{names:[name],sites}]]},[]);
 const positives=x.evidence.filter(r=>r.value==="T"&&r.site!==null);
 return {name,sites,v:x.v==="U"&&positives.length&&positives.every(r=>!sites.includes(r.site))?"F":x.v,rows:x.evidence};
}
function combine(xs,op){return {v:(op==="or"?triOr:triAnd)(xs.map(x=>x.v)),parts:xs,rows:normalize(xs.flatMap(x=>x.rows))}}
function evalStructure(rule,rows,center){
 const view=area(center);
 return combine(rule.conditions.map(c=>{
  const sites=c.where==="center"?[center]:view;
  if(c.op==="centerPair")return !c.sites.includes(center)?{v:"F",rows:[],parts:[]}:combine(c.names.map(n=>one(rows,c,n,[center])));
  if(c.op==="star")return one(rows,c,c.name,sites);
  if(c.op==="pair")return combine(sites.map(s=>combine(c.names.map(n=>one(rows,c,n,[s])))),"or");
  throw Error("unsupported structural projection");
 }));
}
const claimsIds=x=>sort([...x.claims,...x.limits].map(c=>c.id));
function status(x){return !x.paths.length?x.stop:x.claims.length||x.limits.length?"bounded":x.paths.some(p=>["U","C"].includes(p.v))?"fact_gap":"blocked_in_subset"}
/** Only visible raw rows and explicitly supplied anchors/borrow relation enter the policy. */
export function answerSupplement({question:q,anchors={},rows=[],borrow=[],chart,rulebook,observedSites=[]}){
 const z=chart?normalize(rows.filter(r=>r.chart===chart).map(({chart,...r})=>r)):[];
 const ctx=anchor(q,anchors,chart);
 const result=(claims,limits,paths,stop,actions=[],scope=null)=>{
  const pending=paths.filter(p=>p.v==="U"||p.v==="C");
  const nextSites=uniq(actions).filter(s=>!observedSites.includes(s));
  const gap=stop==="semantic_missing"?"general_rule_missing":pending.length||stop==="fact_gap"?"observable_fact_or_provenance_missing":"none_in_frozen_subset";
  return {claims,limits,paths,stop,actions:nextSites,scope,gap,
   next:nextSites.length?{site:nextSites[0],kind:"read_physical_site"}:null,
   stopReason:nextSites.length?null:gap==="general_rule_missing"?"no authorized general bridge; stop":gap==="observable_fact_or_provenance_missing"?"no remaining in-scope site query; need missing fact/provenance or stop":"frozen conditions resolved; no event conclusion",
   pending:pending.map(p=>({id:p.id,v:p.v,conditions:p.conditions??p.parts})),globalConclusion:"U"};
 };
 if(["outcome","interference"].includes(q.goal))return result([],[],[],"semantic_missing");
 if(!ctx)return result([],[],[],"fact_gap");
 if(q.goal==="exam"||q.goal==="recognition"||q.goal==="credential"){
  const x=answerQuestion({question:q,anchors,rows,chart,rulebook,budget:0});
  const paths=x.evaluated,actions=[];
  for(const path of paths.filter(p=>p.v==="U"||p.v==="C")){
   const r=rulebook.rules.find(r=>r.id===path.id);
   for(let i=0;i<r.conditions.length;i++){
    const c=r.conditions[i],v=path.conditions[i]?.v;
    if(v!=="U"&&v!=="C")continue;
    if(c.op==="centerPair"||c.where==="center")actions.push(ctx.center);
    else actions.push(...area(ctx.center));
   }
  }
  return result(x.claims,x.limits,paths,paths.length?"no_complete_condition":"semantic_missing",actions,{view:ctx.center,origin:ctx.center,borrowed:false,layer:q.layer,period:q.period,role:q.role});
 }
 if(q.goal!=="local_combo")return result([],[],[],"semantic_missing");
 const rule=rulebook.rules.find(r=>r.id==={pair:"Q_L",ylcl:"Y_CL"}[q.combo]);
 if(!rule)return result([],[],[],"semantic_missing");
 const physical=ctx.center;
 const links=borrow.filter(b=>b.chart===chart&&b.layer===q.layer&&b.period===q.period&&b.role===q.role&&b.view===physical);
 const valid=links.filter(b=>b.source&&range.includes(b.sourceSite)&&b.sourceSite===mod(physical+6));
 if(links.length&&(valid.length!==links.length||uniq(valid.map(b=>b.sourceSite)).length!==1))return result([],[],[],"fact_gap");
 const borrowed=valid.length>0,origin=borrowed?valid[0].sourceSite:physical;
 // An observed opposite pair is not itself authorization to borrow; don't turn absence of link into a negative event claim.
 if(!borrowed&&q.combo==="ylcl"){
  const opp=mod(physical+6);
  if(["太阳","天梁"].every(n=>one(z,{layer:"P"},n,[opp]).v==="T"))return result([],[],[],"fact_gap");
 }
 const x=evalStructure(rule,z,origin),scope={view:physical,origin,borrowed,layer:q.layer,period:q.period,role:q.role,borrowProof:valid};
 const missing=(n)=>{
  if(n.v!=="U"&&n.v!=="C")return [];
  if(n.parts?.length)return n.parts.flatMap(missing);
  return n.sites??[];
 };
 const claims=x.v==="T"?[{id:rule.id+"_STRUCTURE",claim:"fixed_position_combination_only",source:rule.source,scope,evidence:x.rows.filter(r=>r.value==="T"),limit:"no transfer of original position to view, no year-life/exam/outcome semantic grant"}]:[];
 return result(claims,[],[{id:rule.id,v:x.v,parts:x.parts}], "no_complete_condition",missing(x),scope);
}
function build(f,c){
 const b=copy(f.bases[c.base]);
 let rows=b.rows.filter(r=>!c.omit.includes(key(r)));
 if(c.edit.foreignChang)rows=rows.map(r=>r.name==="文昌"?{...r,chart:"B"}:r);
 if(c.edit.wrongPeriod)rows=rows.map(r=>r.layer==="Y"?{...r,period:"Y2"}:r);
 if(c.edit.noBorrow)b.borrow=[];
 if(c.edit.badBorrow)b.borrow=b.borrow.map(x=>({...x,sourceSite:8}));
 return {...b,rows,question:c.question,visible:c.visible};
}
function output(x){return {ids:claimsIds(x),stop:status(x)}}
function equalExpected(x,e){return same(x.ids,sort(e.ids))&&x.stop===e.stop}
const select=(b,sites)=>b.rows.filter(r=>sites.includes(r.site));
function simulate(b,rulebook,mode){
 const sites=[...b.visible],asked=[],trace=[],call=()=>answerSupplement({question:b.question,anchors:b.anchors,rows:select(b,sites),borrow:b.borrow,chart:b.chart,rulebook,observedSites:sites});
 let x=call();trace.push({site:null,answer:x});
 const a=anchor(b.question,b.anchors,b.chart);
 const fixed=a?uniq([...area(a.root),...area(mod(a.root-4)),...(mode==="fixedBorrow"?b.borrow.filter(l=>l.chart===b.chart&&l.layer===b.question.layer&&l.period===b.question.period&&l.source&&l.view===a.center&&l.sourceSite===mod(a.center+6)&&l.role===b.question.role).flatMap(l=>area(l.sourceSite)):[])]):[];
 for(let i=0;i<12;i++){
  const s=(mode==="fixed"||mode==="fixedBorrow"?fixed:x.actions).find(v=>!sites.includes(v));
  if(s===undefined)break;
  sites.push(s);asked.push(s);x=call();trace.push({site:s,answer:x});
 }
 return {asked,returnedRows:select(b,asked).length,solverCalls:trace.length,trace,final:output(x)};
}
function combinations(a,k,start=0,prefix=[]){
 if(k===0)return [prefix];let r=[];
 for(let i=start;i<=a.length-k;i++)r.push(...combinations(a,k-1,i+1,[...prefix,a[i]]));
 return r;
}
/** Independent positive-condition evaluation: no shared geometry, inspect, or answer function. */
function independent(b,rulebook,sites){
 const q=b.question,a=b.anchors[{N:"natal",Y:"annual",D:"decade"}[q.layer]],r=select(b,sites).filter(x=>x.chart===b.chart&&x.value==="T");
 const m=i=>(i+12)%12,p=a?m(a.root-(q.role==="finance"?4:0)):null;
 const fixed=(n,s)=>r.some(x=>x.layer==="P"&&x.period==="fixed"&&x.name===n&&x.site===s);
 const view=s=>[s,m(s+4),m(s+6),m(s+8)];
 if(q.goal==="outcome"||q.goal==="interference"||p===null)return [];
 if(q.goal==="local_combo"){
  let o=p;const links=b.borrow.filter(x=>x.chart===b.chart&&x.layer===q.layer&&x.period===q.period&&x.role===q.role&&x.view===p);
  if(links.some(x=>!x.source||x.sourceSite!==m(p+6)))return [];
  if(links.length)o=m(p+6);
  if(q.combo==="pair")return view(o).some(s=>fixed("文曲",s)&&fixed("禄存",s))?["Q_L_STRUCTURE"]:[];
  if(![3,9].includes(o))return [];
  return fixed("太阳",o)&&fixed("天梁",o)&&view(o).some(s=>fixed("文昌",s))&&view(o).some(s=>fixed("禄存",s))?["Y_CL_STRUCTURE"]:[];
 }
 if(q.goal!=="exam"||q.role!=="life"||q.layer!=="Y")return [];
 const ids=[],k=rulebook.carrier.ke[rulebook.carrier.stems.indexOf(a.stem)];
 const carrier=n=>k===n&&fixed(n,p)&&r.some(x=>x.layer==="Y"&&x.period===q.period&&x.name===n+"化科"&&x.site===p);
 if(carrier("武曲"))ids.push("W_K_limit");if(carrier("文昌"))ids.push("C_K");
 if([3,9].includes(p)&&fixed("太阳",p)&&fixed("天梁",p)&&view(p).some(s=>fixed("文昌",s))){ids.push("Y_L");if(view(p).some(s=>fixed("禄存",s)))ids.push("Y_CL")}
 return sort(ids);
}
export function scoreSupplement(f,rulebook){
 const runs=[],checks=[],check=(id,pass,detail=null)=>checks.push({id,pass:!!pass,...(detail===null?{}:{detail})});
 const sums={adaptive:{correct:0,cost:0,rows:0,solverCalls:0},fixed:{correct:0,cost:0,rows:0,solverCalls:0},fixedBorrow:{correct:0,cost:0,rows:0,solverCalls:0},nameOnly:{correct:0,extra:0},exhaustive:{correct:0,cost:0,solverCalls:0}};
 for(const c of f.cases){
  const b=build(f,c),e=c.expected,a=simulate(b,rulebook,"adaptive"),d=simulate(b,rulebook,"fixed"),h=simulate(b,rulebook,"fixedBorrow");
  const full=independent(b,rulebook,range),available=range.filter(s=>!b.visible.includes(s));
  let minimal=[],searchCalls=0;
  // All fixtures are open-world positive or retagged observations; no explicit negative/conflict in this exhaustive set.
  if(e.min!==null&&same(full,sort(e.ids))){
   for(let k=0;k<=available.length;k++){
    const found=[];
    for(const ss of combinations(available,k)){searchCalls++;if(same(independent(b,rulebook,[...b.visible,...ss]),sort(e.ids)))found.push(ss)}
    if(found.length){minimal=found;break;}
   }
  }
  const oracleMin=minimal.length?minimal[0].length:null;
  const deletion=minimal.flatMap(ss=>ss.map(site=>({set:ss,remove:site,ids:independent(b,rulebook,[...b.visible,...ss.filter(s=>s!==site)])})));
  const rowDeletion=minimal.length?select(b,[...b.visible,...minimal[0]]).map((r,i)=>{
   const visible=[...b.visible,...minimal[0]],base=select(b,visible),z=base.filter((_,j)=>j!==i);
   return {removed:key(r),ids:claimsIds(answerSupplement({question:b.question,anchors:b.anchors,rows:z,borrow:b.borrow,chart:b.chart,rulebook}))};
  }):[];
  const names=new Set(select(b,range).map(r=>r.name));
  // Deliberately untyped, name-only "格名" proxy; no actual source labels enter any solver.
  const yl=["太阳","天梁","文昌","禄存"].every(n=>names.has(n)),ql=["文曲","禄存"].every(n=>names.has(n));
  const nameIds=sort(c.question.goal==="local_combo"?(c.question.combo==="pair"&&ql?["Q_L_STRUCTURE"]:c.question.combo==="ylcl"&&yl?["Y_CL_STRUCTURE"]:[]):c.question.goal==="exam"?(yl?["Y_L","Y_CL"]:names.has("武曲化科")?["W_K_limit"]:names.has("文昌化科")?["C_K"]:[]):c.question.goal==="outcome"&&yl?["unsupported_outcome"]:[]);
  for(const [mode,v] of [["adaptive",a],["fixed",d],["fixedBorrow",h]]){sums[mode].correct+=+equalExpected(v.final,e);sums[mode].cost+=v.asked.length;sums[mode].rows+=v.returnedRows;sums[mode].solverCalls+=v.solverCalls}
  sums.nameOnly.correct+=+same(nameIds,sort(e.ids));sums.nameOnly.extra+=nameIds.filter(id=>!e.ids.includes(id)).length;
  sums.exhaustive.correct+=+same(full,sort(e.ids));sums.exhaustive.cost+=oracleMin??0;sums.exhaustive.solverCalls+=searchCalls;
  check(c.id+":adaptive",equalExpected(a.final,e),a.final);
  check(c.id+":fixedBorrow",equalExpected(h.final,e),h.final);
  check(c.id+":independent-full",same(full,sort(e.ids)),full);
  check(c.id+":minimum",oracleMin===e.min,{oracleMin,expected:e.min});
  check(c.id+":deletion",deletion.every(x=>!same(x.ids,sort(e.ids))),deletion);
  check(c.id+":row deletion independent",rowDeletion.every((d,i)=>same(d.ids,independent({...b,rows:b.rows.filter(r=>r!==select(b,[...b.visible,...minimal[0]])[i])},rulebook,[...b.visible,...minimal[0]]))),rowDeletion);
  check(c.id+":no outcome",a.trace.every(t=>t.answer.globalConclusion==="U"));
  check(c.id+":semantic stop",e.stop!=="semantic_missing"||a.asked.length===0);
  if(c.id==="A_year_fin")check("borrow origin preserved",a.trace.at(-1).answer.scope?.view===3&&a.trace.at(-1).answer.scope?.origin===9&&a.trace.at(-1).answer.scope?.borrowed===true&&a.trace.at(-1).answer.claims.every(cl=>cl.evidence.every(r=>r.site!==3)));
  runs.push({id:c.id,expected:e,adaptive:a,fixed:d,fixedBorrow:h,nameIds,full,minimum:oracleMin,minimal,deletion,rowDeletion,searchCalls});
 }
 const extra=[];
 const probe=(id,base,question,transform)=>{
  const b=copy(f.bases[base]);b.question=question;
  const call=x=>answerSupplement({question:x.question,anchors:x.anchors,rows:x.rows,borrow:x.borrow,chart:x.chart,rulebook,observedSites:range});
  const pre=call(b),mutated=transform(copy(b)),post=call(mutated),back=call(b);
  extra.push({id,before:output(pre),after:output(post),restored:output(back),afterGap:post.gap,afterPaths:post.paths,afterScope:post.scope});
  check(id+":restored",same(pre,back));
  return {pre,post,back};
 };
 const exam=f.cases.find(c=>c.id==="positive_exam").question,fin=f.cases.find(c=>c.id==="A_year_fin").question,pair=f.cases.find(c=>c.id==="fig_pair").question;
 const conflicting=probe("same_source_conflict","logic",exam,b=>{b.rows.push({...b.rows.find(r=>r.name==="文昌"),site:2,source:"synthetic counterproof"});return b});
 check("conflict retracts both exam routes",claimsIds(conflicting.pre).length===2&&claimsIds(conflicting.post).length===0&&conflicting.post.paths.some(p=>p.v==="C"));
 const neg=probe("explicit_negative","fig",pair,b=>{b.rows.push({...b.rows.find(r=>r.name==="文曲"),value:"F",source:"synthetic negative"});return b});
 check("explicit negative retracts local pair",same(claimsIds(neg.pre),["Q_L_STRUCTURE"])&&claimsIds(neg.post).length===0&&neg.post.paths.some(p=>p.v==="C"));
 const withheld=probe("withdraw_borrow","a",fin,b=>{b.borrow=[];return b});
 check("withdraw borrow leaves physical rows and removes view claim",same(claimsIds(withheld.pre),["Y_CL_STRUCTURE"])&&claimsIds(withheld.post).length===0&&withheld.post.gap==="observable_fact_or_provenance_missing");
 const off=probe("wrong_borrow_scope","a",fin,b=>{b.borrow=b.borrow.map(x=>({...x,period:"Y2"}));return b});
 check("wrong period link cannot authorize view",claimsIds(off.post).length===0);
 const foreign=probe("foreign_borrow","a",fin,b=>{b.borrow=b.borrow.map(x=>({...x,chart:"B"}));return b});
 check("foreign link cannot authorize view",claimsIds(foreign.post).length===0);
 const order=probe("reversed_duplicate","a",fin,b=>{b.rows=[...b.rows].reverse().concat(b.rows[0]);return b});
 check("reverse and duplicate preserve answer",same(order.pre,order.post));
 check("semantic gaps never produce site query",runs.filter(r=>r.expected.stop==="semantic_missing").every(r=>r.adaptive.trace.every(t=>t.answer.gap==="general_rule_missing"&&t.answer.next===null)));
 check("no answer after all site actions exhausted",runs.filter(r=>r.expected.stop==="fact_gap").every(r=>r.adaptive.trace.at(-1).answer.next===null));
 const positiveRuns=runs.filter(r=>r.expected.ids.length>0);
 const metrics={positiveOrLimit:positiveRuns.length,minimumDefined:runs.filter(r=>r.minimum!==null).length,minimumPositiveCost:positiveRuns.reduce((n,r)=>n+(r.minimum??0),0),adaptivePositiveCost:positiveRuns.reduce((n,r)=>n+r.adaptive.asked.length,0),semanticStops:runs.filter(r=>r.expected.stop==="semantic_missing").length,factGaps:runs.filter(r=>r.expected.stop==="fact_gap").length,requiredMinSetDeletions:runs.reduce((n,r)=>n+r.deletion.length,0),rowDeletionChecks:runs.reduce((n,r)=>n+r.rowDeletion.length,0),firstMismatch:runs.find(r=>!equalExpected(r.fixed.final,r.expected))?.id??null};
 return {experiment:"E139",input_commit:f.input_commit,summary:sums,metrics,runs,extra,checks,decision:"local structure and bounded source claims kept separate; no outcome; exhaustive oracle not an online policy; fixed physical baseline miss retained in runs and summary, borrow-aware fixed baseline is stronger"};
}
