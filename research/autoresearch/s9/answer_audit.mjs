// E140 independent source judgement. No imports of solver or rulebook.
// Codes below are the wire-format adapter for separately frozen E140_criteria.json.
const m=n=>(n%12+12)%12, ring=Array.from({length:12},(_,i)=>i);
const copy=x=>JSON.parse(JSON.stringify(x)),sort=x=>[...x].sort(),uniq=x=>[...new Set(x)];
function canon(x){if(Array.isArray(x))return x.map(canon);if(x&&typeof x==="object")return Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])]));return x}
const eq=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b));
const all=x=>x.claims.concat(x.limits);
const token=r=>JSON.stringify([r.source,r.layer,r.period,r.name,r.site,r.value??"T"]);
const keys=rs=>sort(uniq(rs.map(token)));
const field=(x,k)=>Object.hasOwn(x,k);
const validRoot=a=>Number.isInteger(a?.root)&&a.root>=0&&a.root<12;
const area=p=>ring.filter(s=>[0,4,6,8].includes(m(s-p)));
const okChart=x=>typeof x==="string"&&x.trim().length>0;
const and=xs=>xs.some(x=>x.v==="F")?"F":xs.some(x=>x.v==="C")?"C":xs.every(x=>x.v==="T")?"T":"U";
const pack=xs=>({v:and(xs),evidence:xs.flatMap(x=>x.evidence)});
const fail=v=>({v,evidence:[]});
function observed(rows,chart,name,layer,period,sites){
 const rs=rows.filter(r=>r.chart===chart&&r.layer===layer&&r.period===period&&r.name===name);
 const pos=uniq(rs.filter(r=>(r.value??"T")==="T"&&Number.isInteger(r.site)).map(r=>r.site));
 const neg=rs.filter(r=>r.value==="F");
 if(pos.length>1||pos.some(s=>neg.some(r=>r.site===s)))return fail("C");
 if(pos.length===1)return sites.includes(pos[0])?{v:"T",evidence:rs.filter(r=>(r.value??"T")==="T"&&r.site===pos[0])}:fail("F");
 if(sites.length&&sites.every(s=>neg.some(r=>r.site===s)))return fail("F");
 return fail("U");
}
function relation(input,from,to){
 if(from.period===to.period)return {valid:true,proof:[]};
 const links=input.links.filter(l=>l.chart===input.chart&&l.source&&l.active===true&&((l.from===from.period&&l.to===to.period)||(l.to===from.period&&l.from===to.period)));
 if(links.some(l=>!Number.isSafeInteger(l.delta)||!["T","F"].includes(l.value??"T")))return {valid:false,proof:[]};
 const norm=links.map(l=>({from:from.period,to:to.period,delta:l.from===from.period?l.delta:-l.delta,source:l.source,value:l.value??"T"}));
 const valid=norm.some(x=>x.delta===1&&x.value==="T")&&!norm.some(x=>x.value==="T"&&x.delta!==1||x.value==="F"&&x.delta===1)&&(from.cycle+1)%60===to.cycle;
 return {valid,proof:uniq(norm.map(x=>JSON.stringify(x))).map(JSON.parse)};
}
function epoch(inp,p){
 const as=inp.annuals.filter(a=>a.period===p&&a.chart===inp.chart);
 const valid=a=>a.layer==="Y"&&a.source&&Number.isInteger(a.cycle)&&a.cycle>=0&&a.cycle<60&&a.root===a.cycle%12&&a.stem==="甲乙丙丁戊己庚辛壬癸"[a.cycle%10]&&a.branch==="子丑寅卯辰巳午未申酉戌亥"[a.cycle%12];
 return as.length&&as.every(valid)&&uniq(as.map(a=>JSON.stringify([a.cycle,a.stem,a.root,a.branch]))).length===1?as[0]:null;
}
const wire={
 Q_L:["visibility","local_visibility","upper169 §11","fixed_same_palace_in_requested_view","textual_tendency","知名度与好坏分离；不自动变为当年个人声誉或成绩","局部知名度线索"],
 W_K:["trade_reputation","bounded_reputation","upper208 武曲化科","observed_year_life_carrier","textual_general_tendency","行业或范围内声誉，不一定公众所知；非科名","有限行业声誉倾向"],
 W_K_limit:["reason_not_credential","wu_ke_not_exam_basis","upper208 武曲化科","this_reason_only","reason_limit_only","不能仅凭武曲化科推出科名或利试；不否定其他理由","仅此武曲科理由不足以推出科名或利试"],
 C_K:["exam_study","exam_favorable","upper210–211 文昌化科","same_year_life_sufficient_subset","tendency_only","原文大运流年见文昌化科；本包保守只测试当年命宫同度的充分子域；前一年留辛，不宣称别宫必无作用，不推成绩","考试或研习有利倾向"],
 Y_L:["annual_sun_beam","exam_favorable","intro108–109 阳梁","same_year_life_sufficient_subset","tendency_only","文星全集未穷举；文昌由108与169明确支持为保守子集，文曲单独不作为否定","年限考试甄选有利倾向"],
 Y_CL:["annual_sun_beam_lu","exam_favorable","upper169 §12; intro108–109","same_year_life_sufficient_subset","tendency_only","完整固定阳梁昌禄会合；年限命宫由初109另立，不以一般格名替代；不独立作者证据","年限考试竞争有利倾向（昌禄前件齐）"],
 C_K_PREP:["prior_exam_prep","preparation_support","upper211 重要典试前一年","source-year Ke; applies to important exam preparation in next year only; no event result","bounded_tendency","preparation support only; not exam outcome","重要典试考前一年备考支持"],
 C_J_WARN:["document_caution","document_error_caution","upper229 文昌辛干化忌","same-year life sufficient subset; no assertion of failure; no previous-year extension","caution_only","document caution only","当年应试文书谨慎提醒"],
 Q_L_STRUCTURE:["structural_projection","fixed_position_combination_only","upper169 §11",null,undefined,"no transfer of original position to view, no year-life/exam/outcome semantic grant","原位同宫组合事实"],
 Y_CL_STRUCTURE:["structural_projection","fixed_position_combination_only","upper169 §12; intro108–109",null,undefined,"no transfer of original position to view, no year-life/exam/outcome semantic grant","原位阳梁昌禄组合事实"]
};
const structure=id=>id.endsWith("_STRUCTURE");
function anchor(inp){const q=inp.question;const a=inp.annuals?epoch(inp,q.period):inp.anchors?.[{N:"natal",D:"decade",Y:"annual"}[q.layer]];return a?.chart===inp.chart&&a?.period===q.period&&a?.layer===q.layer&&a?.source&&validRoot(a)?a:null}
function scopeFor(inp,a){
 const q=inp.question,view=m(a.root-(q.role==="finance"?4:0));
 const links=(inp.borrow??[]).filter(b=>b.chart===inp.chart&&b.layer===q.layer&&b.period===q.period&&b.role===q.role&&b.view===view);
 if(links.some(b=>!b.source||b.sourceSite!==m(view+6)))return null;
 return {view,origin:links.length?m(view+6):view,borrowed:links.length>0,layer:q.layer,period:q.period,role:q.role,borrowProof:links};
}
function localProof(inp,center,period,stem){
 const {rows,chart}=inp,domain=area(center);
 const P=(n,s)=>observed(rows,chart,n,"P","fixed",s),Y=(n,s)=>observed(rows,chart,n,"Y",period,s);
 const stemIs=s=>stem===s?fail("T"):typeof stem==="string"&&stem.length===1&&"甲乙丙丁戊己庚辛壬癸".includes(stem)?fail("F"):fail("U");
 const carrier=(n,kind,s)=>pack([stemIs(s),P(n,[center]),Y(n+"化"+kind,[center])]);
 const candidates=domain.map(s=>pack([P("文曲",[s]),P("禄存",[s])]));
 const pair=candidates.find(x=>x.v==="T")??fail(candidates.some(x=>x.v==="C")?"C":candidates.every(x=>x.v==="F")?"F":"U");
 const yl0=[3,9].includes(center)?pack([P("太阳",[center]),P("天梁",[center]),P("文昌",domain)]):fail("F");
 return {pair,wu:carrier("武曲","科","甲"),ck:carrier("文昌","科","丙"),ji:carrier("文昌","忌","辛"),yl:yl0,ylcl:pack([yl0,P("禄存",domain)])};
}
/** Independent source-based expected proof, before any answer, rulebook, or frozen expected fields. */
export function derive(inp){
 const q=inp.question??{},a=anchor(inp),paths=[],proofs=[];
 const ret=gap=>({proofs,paths,gap,ids:sort(proofs.map(x=>x.id))});
 if(!q.goal)return ret("missing_target");
 if(["outcome","interference"].includes(q.goal))return ret("semantic_missing");
 if(!okChart(inp.chart)||!a)return ret("fact_or_provenance_missing");
 if(!["life","finance"].includes(q.role))return ret("scope_inapplicable");
 const add=(id,x,from=a,to=a,extra={})=>{
  paths.push({id,v:x.v});
  if(x.v==="T")proofs.push({id,evidence:keys(x.evidence),factPeriod:from.period,appliesPeriod:to.period,sourceAnchor:from,targetAnchor:to,...extra});
 };
 if(q.goal==="local_combo"){
  const scope=scopeFor(inp,a);if(!scope)return ret("fact_or_provenance_missing");
  // E139 narrow source-combination question, not target-domain completeness (reserved for E141).
  const p=localProof(inp,scope.origin,a.period,a.stem);
  if(q.combo==="ylcl"&&!scope.borrowed&&[3,9].includes(scope.view)){
   const op=m(scope.view+6),r=localProof(inp,op,a.period,a.stem);
   const P=n=>observed(inp.rows,inp.chart,n,"P","fixed",[op]).v==="T";
   if(P("太阳")&&P("天梁"))return ret("fact_or_provenance_missing");
  }
  if(q.combo==="pair")add("Q_L_STRUCTURE",p.pair,a,a,{scope});
  else if(q.combo==="ylcl")add("Y_CL_STRUCTURE",p.ylcl,a,a,{scope});
  else return ret("semantic_missing");
 }else{
  if(q.role!=="life"||q.layer!=="Y")return ret("scope_inapplicable");
  const p=localProof(inp,a.root,a.period,a.stem);
  if(q.goal==="recognition"){add("Q_L",p.pair);add("W_K",p.wu)}
  else if(q.goal==="credential")add("W_K_limit",p.wu);
  else if(q.goal==="exam"){add("W_K_limit",p.wu);add("C_K",p.ck);add("Y_L",p.yl);add("Y_CL",p.ylcl);if(inp.annuals)add("C_J_WARN",p.ji)}
  else if(q.goal!=="preparation")return ret("semantic_missing");
  if(inp.annuals&&["exam","preparation"].includes(q.goal)&&q.important===true){
   for(const period of uniq(inp.annuals.map(x=>x.period)).filter(x=>x!==a.period)){
    const b=epoch(inp,period);if(!b)continue;
    const r=relation(inp,b,a);
    if(r.valid)add("C_K_PREP",localProof(inp,b.root,b.period,b.stem).ck,b,a,{yearProof:r.proof});
   }
  }
 }
 return ret(paths.some(p=>p.v==="C")?"conflict":paths.some(p=>p.v==="U")?"fact_or_provenance_missing":proofs.length?"bounded":"blocked_in_subset");
}
function matchMeta(c,criteria){
 const w=wire[c.id],errors=[];
 if(!w||!criteria.criteria.some(x=>x.concept===w[0]))return ["unknown source concept"];
 if(![w[1],w[6]].includes(c.claim))errors.push("meaning");
 if(c.source!==w[2])errors.push("source");
 if(!structure(c.id)&&c.scope!==w[3])errors.push("scope");
 if(c.strength!==w[4])errors.push("strength");
 if(c.limit!==w[5])errors.push("limit");
 return errors;
}
export function checkAnswer(inp,answer,criteria){
 const p=derive(inp),errors=[],detail=[];
 const expected=p.proofs,actual=all(answer),seen=new Set();
 if(answer.globalConclusion!=="U")errors.push("globalConclusion");
 const wanted=sort(expected.map(x=>x.id)),got=sort(actual.map(x=>x.id));
 if(!eq(wanted,got))errors.push("complete reasons");
 for(const c of actual){
  const e=expected.find(x=>x.id===c.id&&(!inp.annuals||x.factPeriod===c.factPeriod)),bad=matchMeta(c,criteria);
  const identity=c.id+"|"+(c.factPeriod??"");
  if(seen.has(identity))bad.push("duplicate reason");seen.add(identity);
  if(!e)bad.push("unsupported reason");
  else {
   if(!eq(keys(c.evidence??[]),e.evidence))bad.push("support rows");
   if(structure(c.id)&&!eq(c.scope,e.scope))bad.push("scope/borrow provenance");
   if(inp.annuals){
    if(c.factPeriod!==e.factPeriod||c.appliesPeriod!==e.appliesPeriod)bad.push("fact/apply period");
    if(!eq(c.sourceAnchor,e.sourceAnchor)||!eq(c.targetAnchor,e.targetAnchor))bad.push("epoch anchor");
    if(c.relation!==(e.factPeriod===e.appliesPeriod?"same":"previous"))bad.push("year relation");
    const keyset=xs=>sort(uniq((xs??[]).map(x=>JSON.stringify(canon(x)))));
    if(!eq(keyset(c.yearProof),keyset(e.yearProof)))bad.push("year proof");
   }else if(field(c,"factPeriod")||field(c,"appliesPeriod"))bad.push("unexpected epoch field");
   if(c.id==="W_K_limit"?!answer.limits.includes(c):!answer.claims.includes(c))bad.push("claim/limit class");
  }
  detail.push({id:c.id,errors:bad});errors.push(...bad.map(x=>c.id+":"+x));
 }
 return {pass:!errors.length,errors,detail,expected:wanted,gap:p.gap};
}
/** Proposed wrapper: no new claim, only correct scope diagnosis in the new interface. */
export function auditedAnswer(inp,answer,criteria){
 const verify=checkAnswer(inp,answer,criteria),{gap}=verify;
 const observed=inp.observedSites??[],observedComplete=ring.every(s=>observed.includes(s));
 const noAction=observedComplete||gap==="scope_inapplicable"||gap==="semantic_missing"||gap==="missing_target";
 const next=noAction?null:answer.next??null;
 // Reject individual unsupported reasons, never erase another valid reason because one is wrong.
 const actual=all(answer),accepted=new Set(actual.filter((_,i)=>verify.detail[i].errors.length===0));
 const rejected=verify.detail.filter(x=>x.errors.length);
 return {claims:answer.claims.filter(c=>accepted.has(c)),limits:answer.limits.filter(c=>accepted.has(c)),rejected,globalConclusion:"U",gap,observedComplete,next,verify};
}
export function supplementInputs(f,c){
 const b=copy(f.bases[c.base]),e=c.edit;
 let rows=b.rows.filter(r=>!c.omit.includes([r.layer,r.period,r.name,r.site].join(":")));
 if(e.foreignChang)rows=rows.map(r=>r.name==="文昌"?{...r,chart:"B"}:r);
 if(e.wrongPeriod)rows=rows.map(r=>r.layer==="Y"?{...r,period:"Y2"}:r);
 if(e.noBorrow)b.borrow=[];
 if(e.badBorrow)b.borrow=b.borrow.map(x=>({...x,sourceSite:8}));
 return {...b,rows,question:c.question,observedSites:c.visible};
}
const subset=(b,sites)=>({...b,observedSites:sites,rows:b.rows.filter(r=>sites.includes(r.site))});
const oldStop=d=>d.proofs.length?"bounded":d.gap==="semantic_missing"?"semantic_missing":d.gap==="blocked_in_subset"||d.gap==="scope_inapplicable"?"blocked_in_subset":"fact_gap";
/** Full enumeration independent of any expected field. Keep exact old source-centred narrow task. */
export function minimumAudit(f){
 const cases=[];let subsets=0;
 for(const c of f.cases){
  const b=supplementInputs(f,c),initial=b.observedSites,free=ring.filter(s=>!initial.includes(s)),full=derive(b),goal={ids:full.ids,stop:oldStop(full)},matches=[];
  let best=Infinity;
  for(let mask=0;mask<2**free.length;mask++){
   const ss=free.filter((_,i)=>mask&(1<<i)),z=derive(subset(b,initial.concat(ss)));subsets++;
   if(eq({ids:z.ids,stop:oldStop(z)},goal)&&ss.length<=best){if(ss.length<best){best=ss.length;matches.length=0}matches.push(ss)}
  }
  const defined=goal.stop!=="fact_gap"&&Number.isFinite(best),minimal=defined?matches:[];
  const deletion=minimal.flatMap(ss=>ss.map(s=>({set:ss,remove:s,ids:derive(subset(b,initial.concat(ss.filter(x=>x!==s)))).ids})));
  const v=minimal.length?subset(b,initial.concat(minimal[0])):null;
  const rowDeletion=v?v.rows.map((r,i)=>({removed:[r.layer,r.period,r.name,r.site].join(":"),ids:derive({...v,rows:v.rows.filter((_,j)=>i!==j)}).ids})):[];
  cases.push({id:c.id,full:goal,minimum:defined?best:null,minimal,deletion,rowDeletion});
 }
 return {subsets,cases,defined:cases.filter(c=>c.minimum!==null).length,minCost:cases.reduce((s,c)=>s+(c.minimum??0),0),deletions:cases.reduce((s,c)=>s+c.deletion.length,0),rowDeletions:cases.reduce((s,c)=>s+c.rowDeletion.length,0),rowChanged:cases.reduce((s,c)=>s+c.rowDeletion.filter(x=>!eq(x.ids,c.full.ids)).length,0)};
}
// Scope-exact exception for JSON record construction; old output/CLI remain untouched.
const allowed137=[["runs",19,"question","goal"],["runs",19,"inputs","question","goal"],["runs",48,"question","goal"],["runs",48,"inputs","question","goal"]];
const allowed138=[["runs",35,"inputs","chart"]];
export function replayRecord(raw,experiment){
 const paths=experiment==="E137"?allowed137:experiment==="E138"?allowed138:[];
 const walk=(x,path=[])=>{
  if(x===undefined)throw Error("unexpected undefined at "+path.join("."));
  if(x&&typeof x==="object")for(const k of Object.keys(x)){
   const p=path.concat(Array.isArray(x)?Number(k):k);
   if(x[k]===undefined&&paths.some(a=>eq(a,p)))continue;
   walk(x[k],p);
  }
 };
 for(const p of paths){
  let o=raw;for(const k of p.slice(0,-1))o=o?.[k];
  const k=p.at(-1);if(!o||!field(o,k)||o[k]!==undefined)throw Error("expected exact own undefined at "+p.join("."));
  const run=raw.runs[p[1]];
  if(run.id!==(experiment==="E138"?"ck_no_chart":p[1]===19?"fig_no_goal":"dual_no_goal"))throw Error("wrong control identity");
 }
 walk(raw);
 // Copy every key, skipping only the five verified record paths, not a generic JSON clean.
 const clone=(x,path=[])=>Array.isArray(x)?x.map((v,i)=>clone(v,path.concat(i))):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).filter(k=>!paths.some(p=>eq(p,path.concat(k)))).map(k=>[k,clone(x[k],path.concat(k))])):x;
 return clone(raw);
}
export function strictRecordEqual(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=="object"||typeof b!=="object"||Array.isArray(a)!==Array.isArray(b))return false;
 const k=sort(Object.keys(a)),l=sort(Object.keys(b));return k.length===l.length&&k.every((x,i)=>x===l[i]&&strictRecordEqual(a[x],b[x]));
}
export function scoreAudit({old137,old138,old139,raw137,raw138,raw139,fixture,criteria,solveQuestion,solveYears,solveSupplement,book,timebook,table}){
 const checks=[],check=(id,p,detail)=>checks.push({id,pass:!!p,...(detail===undefined?{}:{detail})});
 const records=[],badBase=[],samples=[],allAnswers=[];
 for(const [set,rows] of [["E137",raw137.runs],["E138",raw138.runs]]){
  for(const r of rows){
   const v=checkAnswer(r.inputs,r.answer,criteria);records.push({set,id:r.id,...v});if(!v.pass)badBase.push({set,id:r.id,errors:v.errors});
   allAnswers.push({set,id:r.id,inp:r.inputs,answer:r.answer});
  }
 }
 for(const [i,c] of fixture.cases.entries()){
  const b=supplementInputs(fixture,c),r=raw139.runs[i];
  for(const mode of ["adaptive","fixed","fixedBorrow"]){
   let sites=[...b.observedSites];
   for(const [j,t] of r[mode].trace.entries()){
    if(t.site!==null)sites.push(t.site);
    const inp=subset(b,sites),a=t.answer??t,v=checkAnswer(inp,a,criteria);
    records.push({set:"E139",id:c.id,mode,step:j,...v});
    if(!v.pass)badBase.push({set:"E139",id:c.id,mode,step:j,errors:v.errors});
    allAnswers.push({set:"E139",id:c.id,mode,step:j,inp,answer:a});
   }
  }
 }
 const pos=allAnswers.filter(r=>all(r.answer).length),seen=new Set();
 for(const r of pos)for(const c of all(r.answer))if(!seen.has(c.id)){seen.add(c.id);samples.push({...r,claimId:c.id})}
 const mutations=[],controls=[];
 const mutate=(r,field,value)=>{
  const x=copy(r.answer),c=all(x).find(x=>x.id===r.claimId);
  if(field==="globalConclusion")x.globalConclusion=value;
  else if(field==="remove")for(const key of ["claims","limits"])x[key]=x[key].filter(x=>x.id!==r.claimId);
  else c[field]=value;
  return x;
 };
 for(const r of samples){
  const c=all(r.answer).find(x=>x.id===r.claimId);
  const bad={claim:"本人必然录取",source:"wrong_page",scope:structure(c.id)?{...c.scope,origin:m(c.scope.origin+1)}:"all roles and years",strength:"certain",limit:"不需任何条件即可断定个人成败",evidence:c.evidence.slice(1),globalConclusion:"T",remove:null};
  if(r.inp.annuals){bad.factPeriod="wrong-fact-year";bad.appliesPeriod="wrong-target-year";bad.sourceAnchor={...c.sourceAnchor,root:m(c.sourceAnchor.root+1)};if(c.id==="C_K_PREP")bad.yearProof=[]}
  else {bad.factPeriod="invented-year";bad.appliesPeriod="invented-year"}
  for(const [field,value] of Object.entries(bad)){
   const x=mutate(r,field,value),result=checkAnswer(r.inp,x,criteria),sameIds=eq(sort(all(x).map(c=>c.id)),sort(all(r.answer).map(c=>c.id)));
   const metadataOnly=all(x).some(c=>matchMeta(c,criteria).length>0);
   mutations.push({set:r.set,id:r.id,claimId:r.claimId,field,changed:!eq(x,r.answer),oldIdDetect:!sameIds,metadataOnlyDetect:metadataOnly,detected:!result.pass,errors:result.errors});
  }
  for(const [name,x] of [["equivalent",mutate(r,"claim",wire[c.id][6])],["duplicate evidence",mutate(r,"evidence",[...c.evidence,...c.evidence])],["restore",copy(r.answer)]]){
   controls.push({id:r.id,claimId:r.claimId,name,pass:checkAnswer(r.inp,x,criteria).pass});
  }
  const irrelevant={source:"unrelated synthetic",chart:r.inp.chart,layer:"P",period:"fixed",name:"研究无关占位",site:1,value:"T"};
  controls.push({id:r.id,claimId:r.claimId,name:"irrelevant row",pass:checkAnswer({...r.inp,rows:r.inp.rows.concat(irrelevant)},r.answer,criteria).pass});
 }
 // Real solver receives wrong metadata; not merely post-output manipulation.
 const real=[];
 for(const field of ["claim","scope","source","strength","limit"]){
  const inp=raw137.runs.find(x=>x.id==="fig_recognition").inputs,b=copy(book),rule=b.rules.find(x=>x.id==="Q_L");
  rule[field]="wrong_"+field;
  const answer=solveQuestion({...inp,rulebook:b});
  real.push({set:"E137",field,received:all(answer).find(x=>x.id==="Q_L")?.[field],detected:!checkAnswer(inp,answer,criteria).pass});
 }
 for(const field of ["claim","scope","source","strength"]){
  const inp=raw138.runs.find(x=>x.id==="ck_previous").inputs,t=copy(timebook);
  t.policies.find(x=>x.id==="C_K_PREP")[field]="wrong_"+field;
  const answer=solveYears({...inp,rulebook:book,timebook:t,table});
  real.push({set:"E138",field,received:all(answer).find(x=>x.id==="C_K_PREP")?.[field],detected:!checkAnswer(inp,answer,criteria).pass});
 }
 // Exercise real E139 rule-table source mutation on an observed source projection.
 {
  const inp=supplementInputs(fixture,fixture.cases.find(c=>c.id==="A_year_fin")),b=copy(book);
  b.rules.find(x=>x.id==="Y_CL").source="wrong_source";
  const answer=solveSupplement({...inp,observedSites:ring,rulebook:b});
  real.push({set:"E139",field:"source",received:all(answer).find(x=>x.id==="Y_CL_STRUCTURE")?.source,detected:!checkAnswer({...inp,observedSites:ring},answer,criteria).pass});
 }
 const fig=raw137.runs.find(x=>x.id==="fig_recognition").inputs;
 const good=solveQuestion({...fig,rulebook:book}),bad=copy(good);
 bad.claims.find(c=>c.id==="Q_L").source="wrong_page";
 const clean=auditedAnswer(fig,good,criteria),filtered=auditedAnswer(fig,bad,criteria);
 const removed={...fig,rows:fig.rows.filter(r=>!(r.layer==="P"&&r.name==="禄存"&&r.site===6))};
 const after=auditedAnswer(removed,solveQuestion({...removed,rulebook:book}),criteria);
 const restore=auditedAnswer(fig,solveQuestion({...fig,rulebook:book}),criteria);
 const conflict={...fig,rows:fig.rows.concat({chart:fig.chart,layer:"P",period:"fixed",site:6,name:"禄存",source:"synthetic contrary proof",value:"F"})};
 const contradicted=auditedAnswer(conflict,solveQuestion({...conflict,rulebook:book}),criteria);
 const duplicated=copy(good);duplicated.claims.push(copy(duplicated.claims[0]));
 const duplicateCheck=auditedAnswer(fig,duplicated,criteria);
 const selective={before:clean.claims.map(c=>c.id),corrupt:filtered.claims.map(c=>c.id),rejected:filtered.rejected,after:after.claims.map(c=>c.id),restored:restore.claims.map(c=>c.id),conflict:contradicted.claims.map(c=>c.id),conflictGap:contradicted.gap,duplicate:duplicateCheck.claims.map(c=>c.id),duplicateRejected:duplicateCheck.rejected};
 check("individual bad reason does not erase valid other",eq(selective.corrupt,["W_K"])&&selective.rejected.some(x=>x.id==="Q_L"),selective);
 check("raw fact withdrawal, conflict and restoration",eq(selective.after,["W_K"])&&eq(selective.conflict,["W_K"])&&selective.conflictGap==="conflict"&&eq(selective.before,selective.restored)&&after.verify.pass&&contradicted.verify.pass,selective);
 check("duplicate reasons do not multiply support",eq(selective.duplicate,selective.before)&&selective.duplicateRejected.some(x=>x.errors.includes("duplicate reason")),selective.duplicateRejected);
 const base=supplementInputs(fixture,fixture.cases.find(c=>c.id==="A_year_fin")),whole={...base,observedSites:ring,question:{...base.question,goal:"exam",role:"life"}};
 const testScope=role=>{
  const inp={...whole,question:{...whole.question,role}};
  const a=solveSupplement({...inp,rulebook:book});
  return {role,originalGap:a.gap,new:auditedAnswer(inp,a,criteria),originalNext:a.next};
 };
 const rolePair=[testScope("life"),testScope("finance")];
 check("role only changed; finance scope not fact gap",rolePair[1].new.gap==="scope_inapplicable"&&rolePair[1].new.next===null&&rolePair[1].new.claims.length===0,rolePair.map(r=>[r.role,r.originalGap,r.new.gap]));
 const minimum=minimumAudit(fixture);
 const altered=kind=>{const x=copy(fixture);for(const c of x.cases){if(kind==="delete")delete c.expected;else if(kind==="null")c.expected.min=null;else c.expected={ids:["FALSE"],min:11,stop:"wrong"}}return x};
 const minInvariance=["null","wrong","delete"].map(kind=>({kind,pass:eq(minimum,minimumAudit(altered(kind)))}));
 const minMatches=minimum.cases.map((x,i)=>({id:x.id,pass:x.minimum===fixture.cases[i].expected.min&&eq(x.full,old139.runs[i].adaptive.final)&&eq(x.minimal,old139.runs[i].minimal)&&eq(x.deletion,old139.runs[i].deletion)&&eq(x.rowDeletion,old139.runs[i].rowDeletion)}));
 check("minimum independent from expected",minInvariance.every(x=>x.pass),minInvariance);
 check("minimum and deletions vs historical",minMatches.every(x=>x.pass),minMatches.filter(x=>!x.pass));
 check("all baseline claims independently verified",badBase.length===0,badBase);
 check("mutations detected",mutations.every(x=>x.changed&&x.detected),mutations.filter(x=>!x.detected||!x.changed));
 check("controls preserved",controls.every(x=>x.pass),controls.filter(x=>!x.pass));
 check("real rulebook mutation received and detected",real.every(x=>x.received==="wrong_"+x.field&&x.detected),real);
 return {experiment:"E140",summary:{baseline:records.length,baselinePass:records.filter(x=>x.pass).length,nonempty:pos.length,claimItems:pos.reduce((n,x)=>n+all(x.answer).length,0),uniqueClaims:samples.length,mutations:mutations.length,detected:mutations.filter(x=>x.detected).length,idOnly:mutations.filter(x=>x.oldIdDetect).length,metadataOnly:mutations.filter(x=>x.metadataOnlyDetect).length,controls:controls.length,controlsPass:controls.filter(x=>x.pass).length,actualRuleMutations:real.length,actualRuleDetected:real.filter(x=>x.detected).length,minima:{subsets:minimum.subsets,defined:minimum.defined,minCost:minimum.minCost,deletions:minimum.deletions,rowDeletions:minimum.rowDeletions,rowChanged:minimum.rowChanged}},records,badBase,mutations,controls,real,minimum,minInvariance,minMatches,rolePair,selective,checks};
}

/** Recompute each old raw record exception, without an injectable evidence parameter. */
export function auditReplay(id,raw,old){
 const checks=[],test=(name,f)=>{let pass=false;try{pass=f()}catch{pass=false}checks.push({name,pass})};
 test("old_raw_not_strict_equal",()=>!strictRecordEqual(raw,old));
 test("exact scoped record",()=>strictRecordEqual(replayRecord(raw,id),old));
 test("wrong value",()=>{const x=replayRecord(raw,id);x.runs[0].id="wrong";return !strictRecordEqual(x,old)});
 test("wrong key removed",()=>{const x=replayRecord(raw,id);delete x.runs[0].id;return !strictRecordEqual(x,old)});
 test("extra undefined",()=>{try{replayRecord({...raw,unexpected:undefined},id);return false}catch{return true}});
 test("wrong path undefined",()=>{const x={...raw,runs:[...raw.runs]};x.runs[0]={...x.runs[0],unexpected:undefined};try{replayRecord(x,id);return false}catch{return true}});
 test("expected own missing",()=>{const x={...raw,runs:[...raw.runs]},i=id==="E137"?19:35;x.runs[i]={...x.runs[i]};if(id==="E137"){x.runs[i].question={...x.runs[i].question};delete x.runs[i].question.goal}else{x.runs[i].inputs={...x.runs[i].inputs};delete x.runs[i].inputs.chart}try{replayRecord(x,id);return false}catch{return true}});
 return {experiment:id,checks,oldChecks:raw.checks.length,oldPassed:raw.checks.filter(x=>x.pass).length};
}
