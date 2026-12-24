import {derive,checkAnswer,strictRecordEqual} from './answer_audit.mjs';
import {answerPartial,directPartial,materializePartial} from './partial_judgment.mjs';
import {answerAcrossYears,yearRelation} from './year_applicability.mjs';
const eq=strictRecordEqual,cp=x=>JSON.parse(JSON.stringify(x)),S="甲乙丙丁戊己庚辛壬癸",B="子丑寅卯辰巳午未申酉戌亥";
const sort=a=>[...a].sort(),mod=x=>(x+12)%12,domain=c=>[c,mod(c+4),mod(c+6),mod(c+8)],fall=a=>[2,6,10].includes(a.root),site=x=>Number.isInteger(x)&&x>=0&&x<12;
const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const key=x=>JSON.stringify(canon(x)),unique=xs=>[...new Map(xs.map(x=>[key(x),x])).entries()].sort(([a],[b])=>a.localeCompare(b)).map(([,x])=>x);
const rowkey=r=>JSON.stringify([r.source,r.layer,r.period,r.name,r.site,r.value??"T"]);
const rowList=x=>unique(x.filter(r=>r.name));
const itemKey=x=>[x.id,x.factPeriod,x.appliesPeriod].join("|");
const ordered=xs=>[...xs].sort((a,b)=>itemKey(a).localeCompare(itemKey(b)));
const targetScope=q=>q.role==="life"&&["exam","preparation"].includes(q.goal)&&["Y","N"].includes(q.layer)&&!(q.layer==="N"&&q.goal!=="exam");
function clean(i){
 const rows=(i.rows??[]).filter(r=>typeof i.chart==="string"&&i.chart.trim()&&r.chart===i.chart&&typeof r.source==="string"&&r.source.trim()&&site(r.site)&&["T","F"].includes(r.value??"T")).map(r=>({...r,value:r.value??"T"}));
 const annuals=i.annuals??(i.anchors?.annual?[i.anchors.annual]:[]);
 return {...i,question:i.question??{},rows:unique(rows),annuals,links:i.links??[]};
}
function validEpoch(a,chart){
 return a?.chart===chart&&a.layer==="Y"&&typeof a.period==="string"&&a.period&&a.source&&Number.isInteger(a.cycle)&&a.cycle>=0&&a.cycle<60&&a.stem===S[a.cycle%10]&&a.branch===B[a.cycle%12]&&a.root===a.cycle%12;
}
function choose(i,p){
 const a=i.annuals.filter(a=>a.chart===i.chart&&a.period===p);
 return a.length&&a.every(x=>validEpoch(x,i.chart))&&a.every(x=>x.cycle===a[0].cycle)?[...a].sort((x,y)=>x.source.localeCompare(y.source))[0]:null;
}
function partialInput(i,a){return {chart:i.chart,rows:i.rows,question:i.question,anchors:{...i.anchors,...(a?{annual:a}:{})}}}
function finish(gate,items,issue){
 const kinds=new Set(items.map(x=>x.id)),next=[];
 if(kinds.has("WEN_FALL_SCOPE")||kinds.has("TL_LAYER"))next.push("source_text");
 if(kinds.has("YEAR_LINK_PENDING"))next.push("direct_year_evidence");
 if(gate==="U")next.push("scope_or_epoch");
 if(issue==="C")next.push("resolve_conflicting_evidence");
 else if(issue==="U"&&!items.length&&gate==="OK")next.push("fact_or_provenance");
 const stop=gate!=="OK"?gate==="X"?"scope_inapplicable":gate==="C"?"context_conflict":"context_missing":next.includes("source_text")?"text_unresolved":next.includes("direct_year_evidence")?"direct_year_evidence_missing":next.includes("resolve_conflicting_evidence")?"local_conflict":items.length?"bounded":next.length?"fact_gap":"no_supported_reason_in_subset";
 return {gate,items:ordered(items),stop,next:sort(next),globalConclusion:"U"};
}
function render(id,from,to,proof,links,book){
 const m=book.claims[id];if(!m)throw Error("missing implementation wording "+id);
 return {id,...m,factPeriod:from.period,appliesPeriod:to.period,sourceAnchor:from,targetAnchor:to,evidence:rowList(proof),yearProof:unique(links.map(l=>({...l,chart:from.chart})))};
}
function support(i,p){return i.rows.filter(r=>p.evidence.includes(rowkey(r)))}
function readLocal(i,a,n,transform,stem){
 if(a.stem!==stem)return {v:"F",rows:[]};
 function get(name,layer,period){
  const rs=i.rows.filter(r=>r.name===name&&r.layer===layer&&r.period===period),ps=[...new Set(rs.filter(r=>r.value==="T").map(r=>r.site))];
  if(ps.length>1||ps.some(s=>rs.some(r=>r.site===s&&r.value==="F")))return {v:"C",rows:[]};
  if(ps.length)return {v:ps[0]===a.root?"T":"F",rows:rs.filter(r=>r.value==="T"&&r.site===a.root)};
  return {v:rs.some(r=>r.value==="F"&&r.site===a.root)?"F":"U",rows:[]};
 }
 const x=get(n,"P","fixed"),y=get(n+transform,"Y",a.period);
 return {v:[x,y].some(v=>v.v==="F")?"F":[x,y].some(v=>v.v==="C")?"C":[x,y].every(v=>v.v==="T")?"T":"U",rows:x.rows.concat(y.rows)};
}
/** Actual answer path: previous independent E140 derivation + E142 native partial solver; no legacy unverified wording. */
export function unifiedAnswer(input,book){
 const i=clean(input),q=i.question,items=[];
 if(!targetScope(q))return finish("X",[],null);
 if(q.layer==="N"){
  const p=answerPartial(partialInput(i)),a=i.anchors?.natal;
  if(p.vector[0]!=="OK")return finish(p.vector[0],[],null);
  for(const c of p.claims)items.push(render(c.id,a,a,c.evidence,[],book));
  return finish("OK",items,p.detail.ke?.v==="C"?"C":p.detail.ke?.v==="U"?"U":null);
 }
 const a=choose(i,q.period);
 if(!a)return finish(i.annuals.some(x=>x.chart===i.chart&&x.period===q.period)?"C":"U",[],null);
 const g=answerPartial(partialInput(i,a));if(g.vector[0]!=="OK")return finish(g.vector[0],[],null);
 const d=derive(i);
 let issue=d.paths.some(p=>p.v==="C")?"C":d.paths.some(p=>p.v==="U")?"U":null;
 for(const p of d.proofs){
  if(p.id==="C_K"||p.id==="C_K_PREP")continue;
  if(["Y_L","Y_CL","W_K_limit","C_J_WARN"].includes(p.id))items.push(render(p.id,p.sourceAnchor,p.targetAnchor,support(i,p),p.yearProof??[],book));
 }
 if(q.goal==="exam"&&g.vector[6]){
  const rows=readLocal(i,a,"天梁","化科","己").rows;
  items.push(render("TL_LAYER",a,a,rows,[],book));
 }
 for(const p of [...new Set(i.annuals.map(x=>x.period))].sort()){
  const b=choose(i,p);if(!b)continue;
  const same=p===q.period;
  if(same&&q.goal!=="exam"||!same&&q.important!==true)continue;
  const k=readLocal(i,b,"文昌","化科","丙");
  if(k.v!=="T"){if(k.v==="C")issue="C";else if(k.v==="U"&&issue!=="C")issue="U";continue;}
  const r=yearRelation({from:p,to:q.period,annuals:i.annuals,links:i.links,chart:i.chart});
  if(!same&&r.relation!=="previous"){
   if(["unknown","conflict"].includes(r.relation)){
    items.push(render("C_K_FACT",b,b,k.rows,[],book),render("YEAR_LINK_PENDING",b,a,k.rows,r.evidence,book));
   }continue;
  }
  if(fall(b))items.push(render("C_K_FACT",b,b,k.rows,[],book),render("WEN_FALL_SCOPE",b,a,k.rows,r.evidence,book));
  else items.push(render(same?"C_K":"C_K_PREP",b,a,k.rows,r.evidence,book));
 }
 return finish("OK",items,issue);
}
// Audit path recomputes from original typed facts; no call to unifiedAnswer, derive, answerPartial,
// readLocal, yearRelation or implementation rulebook. E142 directPartial is reused only for its bounded natal predicate.
function auditRaw(input){
 const i=clean(input),q=i.question,proofs=[],v={issue:null};
 const ret=gate=>({gate,proofs,issue:v.issue});
 if(!targetScope(q))return ret("X");
 const anchors=i.annuals,find=p=>{
  const xs=anchors.filter(x=>x.chart===i.chart&&x.period===p);
  if(!xs.length||xs.some(x=>x.layer!=="Y"||!x.source||!Number.isInteger(x.cycle)||x.cycle<0||x.cycle>59||x.root!==x.cycle%12||S[x.cycle%10]!==x.stem||B[x.cycle%12]!==x.branch)||new Set(xs.map(x=>x.cycle)).size!==1)return null;
  return xs.slice().sort((x,y)=>x.source.localeCompare(y.source))[0];
 };
 function observed(n,ss,l="P",p="fixed"){
  const rs=i.rows.filter(r=>r.name===n&&r.layer===l&&r.period===p),pos=Array.from({length:12},(_,s)=>s).filter(s=>rs.some(r=>r.site===s&&r.value==="T"));
  const neg=s=>rs.some(r=>r.site===s&&r.value==="F");
  if(pos.length>1||pos.some(neg))return {state:"C",rows:[]};
  if(pos.length===1)return {state:ss.includes(pos[0])?"T":"F",rows:rs.filter(r=>r.site===pos[0]&&r.value==="T")};
  return {state:ss.every(neg)?"F":"U",rows:rs.filter(r=>ss.includes(r.site)&&r.value==="F")};
 }
 function combine(xs){return xs.some(x=>x.state==="F")?"F":xs.some(x=>x.state==="C")?"C":xs.every(x=>x.state==="T")?"T":"U"}
 const addIssue=s=>{if(s==="C")v.issue="C";else if(s==="U"&&v.issue!=="C")v.issue="U"};
 const trueFlag=()=>({state:"T",rows:[]});
 function proof(id,a,b,req,ys=[]){proofs.push({id,factPeriod:a.period,appliesPeriod:b.period,sourceAnchor:a,targetAnchor:b,req,yearProof:unique(ys.map(l=>({...l,chart:a.chart})))})}
 function rel(a,b){
  if(a.period===b.period)return {state:"same",evidence:[]};
  const rows=i.links.filter(l=>l.chart===i.chart&&l.active===true&&l.source&&((l.from===a.period&&l.to===b.period)||(l.to===a.period&&l.from===b.period)));
  if(rows.some(l=>!Number.isSafeInteger(l.delta)||!["T","F"].includes(l.value??"T")))return {state:"conflict",evidence:unique(rows)};
  const evidence=unique(rows.map(l=>({from:a.period,to:b.period,delta:l.from===a.period?l.delta:-l.delta,source:l.source,value:l.value??"T"})));
  const ds=[...new Set(evidence.filter(l=>l.value==="T").map(l=>l.delta))];
  if(!ds.length)return {state:"unknown",evidence};
  if(ds.length!==1||ds[0]===0||((a.cycle+ds[0])%60+60)%60!==b.cycle||evidence.some(l=>l.value==="F"&&l.delta===ds[0]))return {state:"conflict",evidence};
  return {state:ds[0]===1?"previous":"other",evidence};
 }
 if(q.layer==="N"){
  const a=i.anchors?.natal,vec=directPartial(partialInput(i));if(vec[0]!=="OK")return ret(vec[0]);
  const c=a.root,op=mod(c+6),dom=domain(c),tr=[mod(c+4),mod(c+8)],p=(n,s)=>observed(n,s);
  const base={fixed_梁:p("天梁",[c]),natal_梁科:observed("天梁化科",[c],"N",a.period),"己":trueFlag()};
  const geom={fixed_阳:p("太阳",[op]),fixed_同:p("天同",tr),fixed_机:p("天机",tr),fixed_阴:p("太阴",tr),fixed_禄:p("禄存",[c,op])};
  const abs={state:"T",rows:p("文昌",dom).rows.concat(p("文曲",dom).rows)};
  if(vec[1]==="T")proof("TL_GENERAL",a,a,base);
  if(vec[2]==="T"){
   const sites=[0,6].includes(c)?dom:[c],ss=[0,6].includes(c)?[op]:[c];
   proof("FORM_WITNESS",a,a,{fixed_梁:base.fixed_梁,fixed_阳:p("太阳",ss),fixed_昌:p("文昌",sites),fixed_禄:p("禄存",[0,6].includes(c)?[c,op]:[c])});
  }
  if(vec[3]==="WEAK")proof("TL_WEAK",a,a,{...base,...geom,explicit_昌曲_absence:abs});
  if(vec[3]==="FORM")proof("TL_FORM",a,a,{...base,...geom,fixed_昌:p("文昌",dom)});
  if(a.stem==="己")addIssue(combine([base.fixed_梁,base.natal_梁科]));
  return ret("OK");
 }
 const a=find(q.period);
 if(!a)return ret(anchors.some(x=>x.chart===i.chart&&x.period===q.period)?"C":"U");
 const gate=directPartial(partialInput(i,a))[0];if(gate!=="OK")return ret(gate);
 const P=(n,ss)=>observed(n,ss),Y=(n,b)=>observed(n,[b.root],"Y",b.period);
 const carrier=(b,n,kind,stem)=>({[{"文昌":"fixed_昌","武曲":"fixed_武","天梁":"fixed_梁"}[n]]:P(n,[b.root]),[{"文昌化科":"year_昌科","文昌化忌":"year_昌忌","武曲化科":"year_武科","天梁化科":"year_梁科"}[n+kind]]:Y(n+kind,b),[stem]:{state:b.stem===stem?"T":"F",rows:[]}});
 const state=o=>combine(Object.values(o));
 const c=a.root;
 if(q.goal==="exam"){
  const w=carrier(a,"武曲","化科","甲"),j=carrier(a,"文昌","化忌","辛"),k=carrier(a,"文昌","化科","丙"),tl=carrier(a,"天梁","化科","己");
  const yl={fixed_阳:P("太阳",[c]),fixed_梁:P("天梁",[c]),fixed_昌_domain:P("文昌",domain(c)),"卯酉":{state:[3,9].includes(c)?"T":"F",rows:[]}},ycl={...yl,fixed_禄_domain:P("禄存",domain(c))};
  for(const [id,p] of [["W_K_limit",w],["C_J_WARN",j],["Y_L",yl],["Y_CL",ycl]]){const s=state(p);addIssue(s);if(s==="T")proof(id,a,a,p)}
  if(state(tl)==="T")proof("TL_LAYER",a,a,tl);
  addIssue(state(k));
 }
 for(const p of [...new Set(anchors.map(x=>x.period))]){
  const b=find(p);if(!b)continue;
  const same=p===q.period;if(same&&q.goal!=="exam"||!same&&q.important!==true)continue;
  const k=carrier(b,"文昌","化科","丙"),s=state(k);addIssue(s);if(s!=="T")continue;
  const r=rel(b,a),isfall=[2,6,10].includes(b.root);
  if(!same&&r.state!=="previous"){
   if(r.state==="conflict"||r.state==="unknown"){
    proof("C_K_FACT",b,b,k);proof("YEAR_LINK_PENDING",b,a,{...k,important:trueFlag(),unverified_direct:trueFlag()},r.evidence);
   }continue;
  }
  if(isfall){proof("C_K_FACT",b,b,k);proof("WEN_FALL_SCOPE",b,a,{...k,fall:trueFlag(),same_or_direct_next:trueFlag()},r.evidence)}
  else proof(same?"C_K":"C_K_PREP",b,a,{...k,nonfall:trueFlag(),...(!same?{direct_next:trueFlag(),important:trueFlag()}:{})},r.evidence);
 }
 return ret("OK");
}
/** Runtime audit uses frozen wording AND predicate requirements. Missing necessary evidence is rejected, not just foreign rows. */
export function independentAnswer(input,criteria){
 const x=auditRaw(input),items=[];
 for(const p of x.proofs){
  const c=criteria.claims[p.id];if(!c)throw Error("missing audit criterion "+p.id);
  const {requires,...meta}=c;
  if(!Array.isArray(requires)||!eq(sort(requires),sort(Object.keys(p.req)))||requires.some(k=>p.req[k]?.state!=="T"))throw Error("audit requirements disagree with independently proved prerequisites: "+p.id);
  items.push({id:p.id,...meta,factPeriod:p.factPeriod,appliesPeriod:p.appliesPeriod,sourceAnchor:p.sourceAnchor,targetAnchor:p.targetAnchor,evidence:rowList(requires.flatMap(k=>p.req[k].rows)),yearProof:p.yearProof});
 }
 // Explicit independent stop logic, no passthrough of legacy conditions or next.
 const text=items.some(x=>["WEN_FALL_SCOPE","TL_LAYER"].includes(x.id)),link=items.some(x=>x.id==="YEAR_LINK_PENDING"),next=[];
 if(text)next.push("source_text");if(link)next.push("direct_year_evidence");if(x.gate==="U")next.push("scope_or_epoch");if(x.issue==="C")next.push("resolve_conflicting_evidence");else if(x.issue==="U"&&!items.length&&x.gate==="OK")next.push("fact_or_provenance");
 const stop=x.gate==="X"?"scope_inapplicable":x.gate==="U"?"context_missing":x.gate==="C"?"context_conflict":text?"text_unresolved":link?"direct_year_evidence_missing":x.issue==="C"?"local_conflict":items.length?"bounded":next.length?"fact_gap":"no_supported_reason_in_subset";
 return {gate:x.gate,items:ordered(items),stop,next:sort(next),globalConclusion:"U"};
}
export function verifyUnified(input,answer,criteria){
 let gold;try{gold=independentAnswer(input,criteria)}catch(e){return {pass:false,errors:[String(e)],accepted:[],rejected:[]}}
 const errors=[],accepted=[],rejected=[],seen=new Set();
 if(!Array.isArray(answer.items))return {pass:false,errors:["missing items"],accepted,rejected};
 for(const c of answer.items){
  const k=itemKey(c),g=gold.items.find(x=>itemKey(x)===k),bad=[];
  if(seen.has(k))bad.push("duplicate item");seen.add(k);
  if(!g)bad.push("unsupported item");else{
   const normalized={...c};
   const aliases=criteria.aliases?.[c.id];
   if(Array.isArray(aliases)&&aliases[0]===g.meaning&&aliases.includes(c.meaning))normalized.meaning=g.meaning;
   // Exact row duplicates are harmless; explicit cross-chart IDs are not normalized away.
   if(Array.isArray(c.evidence))normalized.evidence=unique(c.evidence);else bad.push("missing or malformed evidence field");
   if(Array.isArray(c.yearProof))normalized.yearProof=unique(c.yearProof);else bad.push("missing or malformed yearProof field");
   if(!eq(normalized,g))for(const f of new Set([...Object.keys(normalized),...Object.keys(g)]))if(!eq(normalized[f],g[f]))bad.push(f);
  }
  if(bad.length){rejected.push({key:k,errors:bad});errors.push(...bad.map(b=>k+":"+b))}else accepted.push(c);
 }
 if(!eq(sort(answer.items.map(itemKey)),sort(gold.items.map(itemKey))))errors.push("complete item set");
 for(const k of ["gate","stop","next","globalConclusion"])if(!eq(answer[k],gold[k]))errors.push(k);
 if(Object.keys(answer).some(k=>!Object.hasOwn(gold,k)))errors.push("unverified top-level field");
 return {pass:!errors.length,errors,accepted,rejected,expected:gold};
}
/** Validate the actual historical E142 claim, not just vector or ID. */
export function verifyNativePartial(input,answer,criteria){
 const gold=independentAnswer(input,criteria),ids=new Map([["ANNUAL_YL","Y_L"],["ANNUAL_WEN","C_K"]]),actual=answer.claims??[],expected=gold.items.filter(c=>["TL_GENERAL","TL_WEAK","FORM_WITNESS","TL_FORM","Y_L","C_K"].includes(c.id)),bad=[],accepted=[];
 for(const c of actual){
  const id=ids.get(c.id)??c.id,g=expected.find(x=>x.id===id),m=criteria.native[c.id];
  const errors=[];
  if(!g||!m)errors.push("unsupported");else{
   const meta=[c.meaning,c.source,c.scope,c.limit],wanted=m.map(x=>x.replace("{period}",g.appliesPeriod));
   if(!eq(meta,wanted))errors.push("metadata");
   const withAnchor=["TL_GENERAL","TL_WEAK","TL_FORM","ANNUAL_WEN"].includes(c.id)?[g.sourceAnchor]:[];
   if(!eq(unique(c.evidence??[]),unique(g.evidence.concat(withAnchor))))errors.push("necessary rows");
  }
  if(errors.length)bad.push({id:c.id,errors});else accepted.push(c.id);
 }
 if(!eq(sort(actual.map(c=>ids.get(c.id)??c.id)),sort(expected.map(c=>c.id))))bad.push({errors:["incomplete"]});
 if(answer.globalConclusion!=="U")bad.push({errors:["event"]});
 return {pass:bad.length===0,bad,accepted};
}

/** Consumer-facing gate: only independently checked items leave this boundary. */
export function auditedUnified(input,book,criteria){
 const draft=unifiedAnswer(input,book),audit=verifyUnified(input,draft,criteria);
 if(audit.pass)return {answer:draft,audit:{pass:true,errors:[],rejected:[]}};
 // Do not trust old or unverified stopping fields; never invent missing claims to get a pass.
 return {answer:{gate:"audit_failed",items:ordered(audit.accepted),stop:"audit_failed",next:["review_rejected_claims"],globalConclusion:"U"},audit:{pass:false,errors:audit.errors,rejected:audit.rejected}};
}
