import {borrowAnswer,makeBorrowInput,scoreBorrow} from './borrow_scope.mjs';
import {derive,strictRecordEqual} from './answer_audit.mjs';
const R=Array.from({length:12},(_,i)=>i),M="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" ");
const cp=x=>JSON.parse(JSON.stringify(x)),eq=strictRecordEqual,uniq=a=>[...new Set(a)],sort=a=>[...a].sort(),site=s=>Number.isInteger(s)&&s>=0&&s<12,src=s=>typeof s==="string"&&s.trim().length>0,chart=src,opp=s=>(s+6)%12,four=s=>[s,(s+4)%12,(s+8)%12,opp(s)];
const isObj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const pick=(x,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(x,k)&&x[k]!==undefined).map(k=>[k,cp(x[k])]));
const rowKeys=["chart","layer","period","site","name","source","value","marks"],anchorKeys=["chart","layer","period","root","stem","source","cycle","branch"],linkKeys=["chart","layer","period","role","view","sourceSite","source"],qKeys=["goal","center","topic","layer","period","role"];
function validRow(r,c,s,l){
 return isObj(r)&&r.chart===c&&r.site===s&&site(r.site)&&src(r.name)&&src(r.source)&&["T","F"].includes(r.value)&&(l==="fixed"?r.layer==="P"&&r.period==="fixed":["N","D","Y"].includes(r.layer)&&src(r.period));
}
/** The only entry to the new borrowed-view path. No cell outside observedSites reaches the solver.
 * Anchors and links are explicit public scope metadata, never inferred from hidden cells.
 * Unknown fields are dropped. Invalid visibility envelope is rejected, not widened.
 */
export function isolateVisible(b){
 if(!isObj(b)||!chart(b.chart)||!isObj(b.question)||!Array.isArray(b.observedSites)||b.observedSites.some(s=>!site(s))||!isObj(b.cells))return {ok:false,reason:"invalid_visibility_envelope"};
 const sites=uniq(b.observedSites),cells={};
 for(const s of sites){
  const raw=b.cells[s];if(!isObj(raw)||raw.chart!==b.chart||raw.site!==s)continue;
  cells[s]={...pick(raw,["chart","site","occupancy","occupancySource","payload"]),rows:(Array.isArray(raw.rows)?raw.rows:[]).filter(r=>validRow(r,b.chart,s,"fixed")).map(r=>pick(r,rowKeys))};
 }
 const anchors={};for(const k of ["natal","decade","annual"])if(isObj(b.anchors?.[k]))anchors[k]=pick(b.anchors[k],anchorKeys);
 // Keep scoped malformed opposing links as counterproof, not silently discard them.
 const links=(Array.isArray(b.links)?b.links:[]).filter(isObj).map(r=>pick(r,linkKeys));
 const overlays=(Array.isArray(b.overlays)?b.overlays:[]).filter(r=>isObj(r)&&sites.includes(r.site)&&validRow(r,b.chart,r.site,"overlay")).map(r=>pick(r,rowKeys));
 return {ok:true,input:{chart:b.chart,anchors,links,question:pick(b.question,qKeys),observedSites:sites,cells,overlays}};
}
const stopFor=a=>a.actions.length?"query":a.gap==="exam_semantics_require_unified_answer"?"route_to_unified_answer":a.gap==="conflict"?"conflict_review":a.status==="T"?"bounded":a.status==="F"?"blocked_in_subset":a.gap==="missing_scope"?"scope_missing":"unresolved_no_available_cell";
function present(a,i){
 // An outside-domain negative is supported by an actual unique physical observation, not by omission.
 if(a.conditions?.some(c=>c.v==="F")){
  const rows=Object.values(i.cells).flatMap(c=>c.rows??[]).filter(r=>validRow(r,i.chart,r.site,"fixed")&&r.value==="T");
  a={...a,conditions:a.conditions.map((c,k)=>{
   if(c.v!=="F")return c;
   const views=a.question.topic==="sunbeam_chang_lu"&&k<2?[a.views[0]]:a.views;
   const allowed=uniq(views.flatMap(v=>[v.site,...(a.question.goal!=="origin"&&v.occupancy!=="occupied"?[opp(v.site)]:[])]));
   const observed=rows.filter(r=>r.name===c.name);
   return {...c,exclusionProof:{knownSite:observed[0].site,allowedOrigins:allowed,observations:observed,scopeViews:views.map(v=>({site:v.site,occupancy:v.occupancy,proof:v.nativeProof}))}};
  })};
 }
 // E141 legacy examination bridge is not a second E143 time-scope authority.
 if(a.question.goal==="exam"&&a.claims.length){
  return {...a,claims:[],status:"U",gap:"exam_semantics_require_unified_answer",legacyReasonIds:a.claims.map(c=>c.id)};
 }
 return a;
}
export function scopedBorrow(b,mode="typed"){
 const p=isolateVisible(b);
 if(!p.ok)return {gate:"rejected",reason:p.reason,answer:null,stop:"invalid_visibility_envelope"};
 const a=present(borrowAnswer(p.input,mode),p.input);
 return {gate:"ok",answer:a,stop:stopFor(a)};
}
// Independent admission used in the checker: no call to isolateVisible or borrowAnswer.
function referenceInput(b){
 if(!b||typeof b.chart!=="string"||!b.chart.trim()||!Array.isArray(b.observedSites)||!b.observedSites.every(x=>Number.isInteger(x)&&R.includes(x))||!b.cells||Array.isArray(b.cells)||typeof b.cells!=="object"||!b.question||Array.isArray(b.question)||typeof b.question!=="object")return null;
 const seen=new Set(b.observedSites),rows=[],cells={};
 for(const [k,c] of Object.entries(b.cells)){
  const s=Number(k);
  if(String(s)!==k||!seen.has(s)||!c||c.site!==s||c.chart!==b.chart)continue;
  const rs=(Array.isArray(c.rows)?c.rows:[]).filter(r=>r&&r.chart===b.chart&&r.layer==="P"&&r.period==="fixed"&&r.site===s&&typeof r.source==="string"&&r.source.trim()&&typeof r.name==="string"&&r.name.trim()&&(r.value==="T"||r.value==="F")).map(r=>pick(r,rowKeys));
  cells[s]={...pick(c,["chart","site","occupancy","occupancySource","payload"]),rows:rs};rows.push(...rs);
 }
 const ov=(Array.isArray(b.overlays)?b.overlays:[]).filter(r=>r&&r.chart===b.chart&&seen.has(r.site)&&["N","D","Y"].includes(r.layer)&&typeof r.period==="string"&&r.period.trim()&&typeof r.name==="string"&&r.name.trim()&&typeof r.source==="string"&&r.source.trim()&&(r.value==="T"||r.value==="F")).map(r=>pick(r,rowKeys));
 const anchors={};for(const k of ["natal","decade","annual"])if(b.anchors?.[k]&&typeof b.anchors[k]==="object"&&!Array.isArray(b.anchors[k]))anchors[k]=pick(b.anchors[k],anchorKeys);
 const links=(Array.isArray(b.links)?b.links:[]).filter(x=>x&&typeof x==="object"&&!Array.isArray(x)).map(x=>pick(x,linkKeys));
 return {seen,cells,rows,ov,anchors,links,question:pick(b.question,qKeys),chart:b.chart};
}
const physId=r=>JSON.stringify([r.chart,r.layer,r.period,r.site,r.name]),rowToken=r=>JSON.stringify([r.source,r.layer,r.period,r.name,r.site,r.value??"T"]);
const ordered=a=>a.slice().sort((x,y)=>JSON.stringify(x).localeCompare(JSON.stringify(y)));
const compare=(x,y)=>eq(ordered(x),ordered(y));
function refCenter(x){
 const q=x.question;if(site(q.center)&&!q.layer)return q.center;
 const a=x.anchors[{N:"natal",D:"decade",Y:"annual"}[q.layer]];
 if(!a||a.chart!==x.chart||a.layer!==q.layer||a.period!==q.period||!a.source||!site(a.root)||!["life","finance"].includes(q.role))return null;
 return (a.root+(q.role==="finance"?8:0))%12;
}
function cellState(x,s){
 const c=x.cells[s];
 if(!c)return {occupancy:"unknown",payload:"unknown",positive:[],disputes:[]};
 const positive=[],disputes=[],names=uniq(c.rows.filter(r=>r.value==="T").map(r=>r.name));
 for(const n of names){
  const t=c.rows.filter(r=>r.name===n&&r.value==="T"),f=c.rows.filter(r=>r.name===n&&r.value==="F");
  if(f.length)disputes.push({id:physId(t[0]),name:n,site:s,positive:sort(uniq(t.map(r=>r.source))),negative:sort(uniq(f.map(r=>r.source)))});
  else positive.push({id:physId(t[0]),site:s,name:n,chart:x.chart,layer:"P",period:"fixed",sources:sort(uniq(t.map(r=>r.source))),marks:sort(uniq(t.flatMap(r=>(r.marks??[]).map(JSON.stringify)))).map(JSON.parse)});
 }
 let occupancy=c.occupancySource&&["occupied","empty"].includes(c.occupancy)?c.occupancy:"unknown";
 if(names.some(n=>M.includes(n))&&occupancy==="empty")occupancy="conflict";
 else if(positive.some(r=>M.includes(r.name)))occupancy="occupied";
 return {occupancy,payload:c.payload==="displayed"&&!disputes.length?"displayed":"partial",positive,disputes,proof:occupancy==="unknown"?null:{source:c.occupancySource??"visible fixed positive major",state:occupancy}};
}
const matched=(x,s)=>x.links.filter(l=>l.chart===x.chart&&l.view===s&&["layer","period","role"].every(k=>l[k]===x.question[k]));
const wrong=(x,s)=>matched(x,s).some(l=>!l.source||l.sourceSite!==opp(s));
const evidence=(r,viewSite,borrowed)=>({...r,viewSite,borrowed});
function reference(x){
 const q=x.question,c=refCenter(x),actions=[];
 const ask=s=>{if(!x.seen.has(s)&&!actions.includes(s))actions.push(s)};
 const empty=(gap)=>({center:c,sites:[],borrow:[],views:[],actions,claims:[],status:"U",gap,conditions:[],conflicts:[],sourceProof:null});
 if(c===null)return empty("missing_scope");
 let root=c,sourceProof=null;
 if(q.goal==="origin"){
  if(!matched(x,c).length||wrong(x,c))return empty("missing_or_conflicting_source_link");
  ask(c);ask(opp(c));
  const a=cellState(x,c),b=cellState(x,opp(c));
  if(a.occupancy!=="empty"||b.occupancy!=="occupied")return empty("source_occupancy_not_proven");
  root=opp(c);sourceProof={view:c,origin:root,links:matched(x,c),empty:a.proof,donor:b.proof};
 }
 const sites=four(root),views=[],borrow=[];
 for(const s of sites){
  const a=cellState(x,s),b=cellState(x,opp(s));ask(s);
  let status="not_applicable",borrowed=[],proof=null;
  if(q.goal!=="origin"){
   if(a.occupancy==="conflict")status="conflict_local";
   else if(a.occupancy==="unknown")status="unknown_local";
   else if(a.occupancy==="empty"){
    if(wrong(x,s))status="conflicting_link";
    else {ask(opp(s));if(b.occupancy!=="occupied")status="unknown_or_conflicting_donor";
     else {status=b.payload==="displayed"?"displayed_borrow":"partial_borrow";borrowed=b.positive.map(r=>evidence(r,s,true));borrow.push([s,opp(s)]);proof={view:s,origin:opp(s),empty:a.proof,donor:b.proof,links:matched(x,s),payload:b.payload,disputes:b.disputes};}}
   }else if(matched(x,s).length)status="conflicting_link";
  }
  views.push({site:s,occupancy:a.occupancy,nativeProof:a.proof??null,payload:a.payload,status,native:a.positive.map(r=>evidence(r,s,false)),borrowed,proof,disputes:a.disputes});
 }
 const flat=views.flatMap(v=>v.native.concat(v.borrowed)),unique=sort(uniq(flat.map(r=>r.id)));
 const pos=x.rows.filter(r=>r.value==="T"),conflicts=sort(uniq(pos.filter(r=>pos.some(t=>t.name===r.name&&t.site!==r.site)||x.rows.some(t=>t.name===r.name&&t.site===r.site&&t.value==="F")).map(r=>r.name)));
 function condition(n,vs=views){
  if(conflicts.includes(n))return {name:n,v:"C",witnesses:[],counterproof:x.rows.filter(r=>r.name===n)};
  const w=vs.flatMap(v=>v.native.concat(v.borrowed)).filter(r=>r.name===n);
  if(w.length)return {name:n,v:"T",witnesses:w.map(r=>({id:r.id,site:r.site,viewSite:r.viewSite,borrowed:r.borrowed}))};
  const known=uniq(pos.filter(r=>r.name===n).map(r=>r.site));
  const origins=vs.flatMap(v=>[v.site,...(q.goal!=="origin"&&v.occupancy!=="occupied"?[opp(v.site)]:[])]);
  if(known.length===1&&!origins.includes(known[0]))return {name:n,v:"F",witnesses:[],exclusionProof:{knownSite:known[0],allowedOrigins:[...new Set(origins)],observations:pos.filter(r=>r.name===n),scopeViews:vs.map(v=>({site:v.site,occupancy:v.occupancy,proof:v.nativeProof}))}};
  return {name:n,v:"U",witnesses:[]};
 }
 let conditions=[],status="U",gap="observable_or_provenance_missing",claims=[],legacyReasonIds;
 if(q.goal==="exam"){
  // Reuse E140 frozen source predicates solely to detect legacy reasons; no new exam semantic grant.
  const d=derive({chart:x.chart,anchors:x.anchors,question:{goal:"exam",layer:q.layer,period:q.period,role:q.role},rows:x.rows.concat(x.ov),borrow:x.links});
  status=d.proofs.length?"U":d.gap==="blocked_in_subset"||d.gap==="scope_inapplicable"?"F":"U";gap=d.proofs.length?"exam_semantics_require_unified_answer":d.gap;
  if(d.proofs.length)legacyReasonIds=d.proofs.map(p=>p.id);
 }else if(q.topic==="domain"){
  if(views.every(v=>v.occupancy==="occupied"&&v.status==="not_applicable"||v.occupancy==="empty"&&v.status==="displayed_borrow")){status="T";claims=[{kind:"displayed_domain_only",unique}];}
 }else{
  if(q.topic==="four_malefics")conditions=["火星","铃星","擎羊","陀罗"].map(n=>condition(n));
  if(q.topic==="sunbeam_chang_lu")conditions=[condition("太阳",[views[0]]),condition("天梁",[views[0]]),condition("文昌"),condition("禄存")];
  if(conditions.length){
   status=conditions.every(c=>c.v==="T")?"T":conditions.some(c=>c.v==="C")?"U":q.topic==="sunbeam_chang_lu"&&conditions.some(c=>c.v==="F")?"F":"U";
   if(status==="T"){const ev=conditions.flatMap(c=>c.witnesses);claims=[{kind:q.goal==="origin"?"physical_source_combination_only":"target_view_combination_only",topic:q.topic,center:root,viewOf:c,evidence:ev,uniqueEvidence:sort(uniq(ev.map(w=>w.id)))}];}
  }
  gap=status==="T"?"bounded_structure":status==="F"?"specific_structural_condition_blocked":conditions.some(c=>c.v==="C")?"conflict":"observable_or_provenance_missing";
 }
 const ov=new Map();for(const r of x.ov){const k=JSON.stringify([r.chart,r.layer,r.period,r.site,r.name,r.source,r.value]);if(!ov.has(k))ov.set(k,{...r,authorization:"observed_physical_only; no borrowed placement or inference"});}
 return {center:c,root,sites,views,borrow,unique,occurrences:flat.length,actions,claims,status,gap,conditions,conflicts,sourceProof,observedOverlays:[...ov.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([,r])=>r),...(legacyReasonIds?{legacyReasonIds}:{})};
}
function viewNorm(v){return {...v,native:ordered(v.native),borrowed:ordered(v.borrowed),disputes:ordered(v.disputes),proof:v.proof?{...v.proof,disputes:ordered(v.proof.disputes)}:null};}
function condNorm(c){return {...c,witnesses:ordered(c.witnesses),...(c.counterproof?{counterproof:ordered(c.counterproof)}:{}),...(c.exclusionProof?{exclusionProof:{...c.exclusionProof,observations:ordered(c.exclusionProof.observations)}}:{})};}
function claimNorm(c){return {...c,...(c.evidence?{evidence:ordered(c.evidence)}:{})};}
export function verifyScoped(b,out){
 const x=referenceInput(b),errors=[];
 if(!x){const pass=eq(out,{gate:"rejected",reason:"invalid_visibility_envelope",answer:null,stop:"invalid_visibility_envelope"});return {pass,errors:pass?[]:["invalid envelope admission or rejection shape"]};}
 if(out.gate!=="ok"||!out.answer)return {pass:false,errors:["valid envelope rejected"]};
 const a=out.answer,e=reference(x),bad=(k,v,w)=>{if(!eq(v,w))errors.push(k)};
 const baseKeys=["question","mode","requestedCenter","sites","views","claims","status","gap","actions","globalConclusion"];
 const viewKeys=["viewCenter","sourceProof","borrow","unique","occurrences","conditions","conflicts","observedOverlays","limit"];
 bad("top keys",sort(Object.keys(out)),sort(["gate","answer","stop"]));
 bad("answer keys",sort(Object.keys(a)),sort(baseKeys.concat(e.sites.length?viewKeys:[],e.legacyReasonIds?["legacyReasonIds"]:[])));
 bad("mode",a.mode,"typed");
 if(e.sites.length)bad("limit",a.limit,"no natal relocation; no whole-source-domain transfer; no event result");
 if(![a.sites,a.actions,a.claims,a.views].every(Array.isArray)||e.sites.length&&![a.conditions,a.borrow,a.unique,a.conflicts,a.observedOverlays].every(Array.isArray))return {pass:false,errors:[...errors,"invalid answer field types"]};
 bad("question",a.question,x.question);bad("center",a.requestedCenter,e.center);bad("sites",a.sites,e.sites);bad("actions",a.actions,e.actions);bad("status",a.status,e.status);bad("gap",a.gap,e.gap);bad("claims",a.claims.map(claimNorm),e.claims.map(claimNorm));bad("stop",out.stop,stopFor(e));bad("globalConclusion",a.globalConclusion,"U");
 if(a.actions.some(s=>x.seen.has(s)||!site(s)))errors.push("illegal action");
 if(e.sites.length){
  bad("root",a.viewCenter,e.root);bad("sourceProof",a.sourceProof,e.sourceProof);bad("borrow",a.borrow,e.borrow);bad("views",a.views.map(viewNorm),e.views.map(viewNorm));bad("unique",a.unique,e.unique);bad("occurrences",a.occurrences,e.occurrences);bad("conditions",a.conditions.map(condNorm),e.conditions.map(condNorm));bad("conflicts",a.conflicts,e.conflicts);bad("overlays",a.observedOverlays,e.observedOverlays);bad("legacy reason ids",a.legacyReasonIds??[],e.legacyReasonIds??[]);
  for(const v of a.views)for(const r of v.native.concat(v.borrowed)){
   if(!x.seen.has(r.site)||r.layer!=="P"||r.period!=="fixed"||!r.sources.every(s=>x.rows.some(t=>physId(t)===r.id&&t.source===s&&t.value==="T")))errors.push("unsupported projected row");
   if(r.borrowed?(r.site!==opp(v.site)||r.viewSite!==v.site):(r.site!==v.site||r.viewSite!==v.site))errors.push("wrong displayed / physical position");
  }
 }else if(a.views.length||a.claims.length)errors.push("premature projection");
 return {pass:!errors.length,errors};
}
// Public consumer refuses a corrupted output; the audit is independent of the filter on the same raw envelope.
export function consumeScoped(b,out){
 const audit=verifyScoped(b,out);
 return {output:audit.pass?out:{gate:"audit_failed",answer:null,stop:"review_visible_evidence"},audit};
}
export function auditedScoped(b){return consumeScoped(b,scopedBorrow(b));}
function rawVisible(b,sites){
 return {chart:b.chart,anchors:b.anchors,links:b.links,question:b.question,observedSites:sites,cells:Object.fromEntries(Object.entries(b.cells).filter(([k])=>sites.includes(Number(k)))),overlays:(b.overlays??[]).filter(r=>sites.includes(r.site))};
}
const sig=a=>({sites:a.sites,borrow:a.borrow??[],status:a.status,unique:a.unique??[],placements:ordered(a.views.flatMap(v=>v.native.concat(v.borrowed).map(r=>[v.site,r.site,r.name,r.borrowed]))),globalConclusion:a.globalConclusion});
const target=a=>({sites:a.sites,borrow:a.borrow??[],status:a.status,gap:a.gap,unique:a.unique??[],views:a.views,conditions:a.conditions??[],claims:a.claims,sourceProof:a.sourceProof??null,globalConclusion:a.globalConclusion});
const decision=x=>({status:x.answer.status,gap:x.answer.gap,claims:x.answer.claims,stop:x.stop,globalConclusion:x.answer.globalConclusion});
function newRow(b,s,n,value="T",layer="P",period="fixed"){return {chart:b.chart,layer,period,site:s,name:n,source:"E145 synthetic "+n+" "+s+" "+value,value,marks:[]};}
function mutateHidden(b,kind){
 const x=cp(b),hidden=R.filter(s=>!b.observedSites.includes(s));if(!hidden.length)return null;
 const s=hidden.find(t=>b.cells[t]?.rows?.some(r=>r.value==="T"))??hidden[0];
 const visible=Object.values(b.cells).filter(c=>b.observedSites.includes(c.site)).flatMap(c=>c.rows??[]).find(r=>r.layer==="P"&&r.value==="T");
 const name=visible?.name??"铃星",old=x.cells[s];
 if(kind==="replace"){x.cells[s]={chart:x.chart,site:s,occupancy:"occupied",occupancySource:"E145 synthetic replacement",payload:"displayed",rows:[newRow(x,s,"武曲"),newRow(x,s,"铃星")]};}
 if(kind==="negative"){
  const p=old?.rows?.find(r=>r.value==="T");
  if(p)old.rows.push({...p,value:"F",source:"E145 hidden explicit counterproof"});else x.cells[s]={chart:x.chart,site:s,occupancy:"unknown",payload:"partial",rows:[newRow(x,s,name,"F")]};
 }
 if(kind==="duplicate"){
  const r=newRow(x,s,name);
  if(old)old.rows.push(r);else x.cells[s]={chart:x.chart,site:s,occupancy:"unknown",payload:"partial",rows:[r]};
 }
 if(kind==="overlay"){x.overlays=[...(x.overlays??[]),newRow(x,s,name,"T","Y","Y1"),newRow(x,s,name,"F","Y","Y1"),newRow(x,s,"文昌化科","T","Y","Y1")];}
 if(kind==="delete")delete x.cells[s];
 if(kind==="private_fields"){x.expected={answer:"hidden truth"};x.caseId="hidden";x.futureRows=[newRow(x,s,name)];if(old)old.privateTruth="hidden";}
 return x;
}
export function scoreScoped(f){
 const checks=[],check=(id,pass,detail)=>checks.push({id,pass:!!pass,...(pass||detail===undefined?{}:{detail})}),runs=[],probes=[],faults=[],prefixes=[],pstats=Object.fromEntries(["adaptive","ascending","descending","static","staticStop","full"].map(k=>[k,{cases:0,projectionMatches:0,reasonMatches:0,decisionMatches:0,cost:0,cells:0,rows:0,calls:0}]));
 const old=scoreBorrow(f);check("old E141 regression",old.checks.every(c=>c.pass),old.summary);
 let prefixCount=0,hiddenTests=0,hiddenPass=0,hiddenChanged=0,hiddenAuditPass=0,legacyRawDiff=0,legacyMutationDiff=0,refChecks=0,refPassed=0,legal=0;
 const kinds=["replace","negative","duplicate","overlay","delete","private_fields"];
 function evalPrefix(b,c,policy,j,history,full){
  const {output:s,audit}=auditedScoped(b),vis=rawVisible(b,b.observedSites),legacy=borrowAnswer(vis);
  prefixCount++;refChecks++;refPassed+=+audit.pass;
  check(c.id+":"+policy+":"+j+":independent",audit.pass,audit);
  const presentLegacy=present(legacy,vis),baseline={gate:"ok",answer:presentLegacy,stop:stopFor(presentLegacy)};
  check(c.id+":"+policy+":"+j+":visible-only",eq(s,baseline),{s,baseline});
  if(s.answer.actions.every(x=>!b.observedSites.includes(x)))legal++;
  const raw=borrowAnswer(b);if(!eq(raw,legacy))legacyRawDiff++;
  const attacks=[];
  for(const k of kinds){const m=mutateHidden(b,k);if(!m)continue;const {output:a,audit:va}=auditedScoped(m),ok=eq(a,s),rawChanged=!eq(borrowAnswer(m),raw),changed=!eq(m,b);hiddenTests++;hiddenPass+=+ok;hiddenChanged+=+changed;hiddenAuditPass+=+va.pass;legacyMutationDiff+=+rawChanged;
   check(c.id+":"+policy+":"+j+":hidden:"+k,ok&&va.pass,{actual:a,expected:s,audit:va});
   attacks.push({kind:k,changed,isolatedSame:ok,auditPass:va.pass,legacyRawChanged:rawChanged});
  }
  prefixes.push({case:c.id,policy,j,observed:[...b.observedSites],asked:[...history],answer:s,ref:audit,attacks});
  return s;
 }
 for(const c of f.cases){
  const b=makeBorrowInput(f,c),all={...b,observedSites:R},final=scopedBorrow(all),o=old.runs.find(r=>r.id===c.id);
  const fullSig=sig(final.answer),ref=verifyScoped(all,final);
  check(c.id+":all frozen",ref.pass&&eq(fullSig,sig(o.typed)),{ref,fullSig,old:sig(o.typed)});
  for(const mode of ["move","none"])check(c.id+":"+mode+":preserve old",eq(sig(scopedBorrow(all,mode).answer),sig(borrowAnswer(rawVisible(all,R),mode))));
  for(const policy of Object.keys(pstats)){
   const observed=[...b.observedSites],asked=[];let a,steps=0;
   const fixed=policy==="full"?R: o.sims.static.opening;
   for(;;){
    a=evalPrefix({...b,observedSites:[...observed]},c,policy,steps,asked,final);
    const actions=a.answer.actions;
    let candidates=policy==="adaptive"?actions:policy==="ascending"?actions.slice().sort((a,b)=>a-b):policy==="descending"?actions.slice().sort((a,b)=>b-a):fixed;
    if(steps>=12||policy==="staticStop"&&!actions.length)break;
    const next=candidates.find(s=>!observed.includes(s));if(next===undefined)break;
    check(c.id+":"+policy+":"+steps+":catalog budget",site(next)&&!observed.includes(next)&&steps<12);
    if(["adaptive","ascending","descending"].includes(policy))check(c.id+":"+policy+":"+steps+":selected legal",actions.includes(next)&&!observed.includes(next));
    asked.push(next);observed.push(next);steps++;
   }
   const p=pstats[policy];p.cases++;p.projectionMatches+=+eq(sig(a.answer),fullSig);
   p.reasonMatches+=+eq(target(a.answer),target(final.answer));p.decisionMatches+=+eq(decision(a),decision(final));p.cost+=asked.length;p.cells+=asked.filter(s=>b.cells[s]).length;p.rows+=asked.reduce((n,s)=>n+(b.cells[s]?.rows?.length??0),0);p.calls+=steps+1;
   check(c.id+":"+policy+":projection terminal",eq(sig(a.answer),fullSig),{actual:sig(a.answer),full:fullSig});
   check(c.id+":"+policy+":decision terminal",eq(decision(a),decision(final)),{actual:decision(a),full:decision(final)});
   runs.push({id:c.id,policy,asked,terminal:a,projectionMatches:eq(sig(a.answer),fullSig),reasonMatches:eq(target(a.answer),target(final.answer)),decisionMatches:eq(decision(a),decision(final))});
  }
 }
 function probe(id,b,predicate){
  const {output:a,audit:v}=auditedScoped(b);check(id,v.pass&&predicate(a),{a,v});probes.push({id,input:b,answer:a,audit:v});return a;
 }
 const base=id=>makeBorrowInput(f,f.cases.find(c=>c.id===id));
 const fig=base("fig"),shown={...cp(fig),observedSites:uniq(fig.observedSites.concat(6))},hidden=cp(fig);
 const neg={...hidden.cells[6].rows.find(r=>r.name==="铃星"),value:"F",source:"E145 hidden counterproof"};
 hidden.cells[6].rows.push(neg);
 const oldRaw=borrowAnswer(fig),oldNeg=borrowAnswer(hidden),oldVisible=borrowAnswer(rawVisible(fig,fig.observedSites));
 faults.push({id:"E141 raw hidden donor",raw:oldRaw.status,rawCounterproof:oldNeg.status,visible:oldVisible.status,rawConflicts:oldNeg.conflicts,actions:oldVisible.actions});
 check("actual legacy hidden donor leak",oldRaw.status==="T"&&oldVisible.status==="U"&&oldNeg.conflicts.includes("铃星"));
 const p0=probe("fig hidden donor not read",fig,a=>a.answer.status==="U"&&a.answer.actions.includes(6)&&!a.answer.claims.length);
 probe("fig hidden negative no conflict",hidden,a=>eq(a,p0));
 const p1=probe("fig donor revealed",shown,a=>a.answer.status==="T"&&a.answer.claims.length===1&&a.answer.views.find(v=>v.site===0).borrowed.some(r=>r.name==="铃星"));
 const p2=probe("fig reveal contradictory donor",{...hidden,observedSites:shown.observedSites},a=>a.answer.status==="U"&&a.answer.gap==="conflict"&&a.answer.views.find(v=>v.site===0).borrowed.some(r=>r.name==="擎羊")&&!a.answer.views.find(v=>v.site===0).borrowed.some(r=>r.name==="铃星"));
 probe("fig remove negative restores",shown,a=>eq(a,p1));
 probe("fig withdraw reveal",fig,a=>eq(a,p0));
 const a=base("A_year_direct_page"),a0=probe("A hidden Hai",a,x=>x.answer.status==="U"&&x.answer.actions.includes(11)),a1=probe("A Hai revealed",{...a,observedSites:uniq(a.observedSites.concat(11))},x=>x.answer.status==="F"&&!x.answer.views.some(v=>v.native.concat(v.borrowed).some(r=>r.site===5)));
 probe("A Hai withdrawal",a,x=>eq(x,a0));
 const o=base("A_origin_raw");probe("A distinct origin reason",o,x=>x.answer.status==="T"&&x.answer.claims.some(c=>c.kind==="physical_source_combination_only"));
 const far=cp(shown);far.cells[2]={chart:far.chart,site:2,occupancy:"unknown",payload:"partial",rows:[newRow(far,2,"铃星")]};
 probe("hidden far duplicate irrelevant",far,x=>eq(x,p1));
 probe("revealed far duplicate conflicts",{...far,observedSites:uniq(far.observedSites.concat(2))},x=>x.answer.status==="U"&&x.answer.conflicts.includes("铃星"));
 probe("far conflict withdrawn",far,x=>eq(x,p1));
 const overlay=cp(shown);overlay.overlays=[newRow(overlay,6,"铃星","T","Y","Y1"),newRow(overlay,6,"铃星","F","Y","Y1")];
 probe("same-name overlay not physical dispute",overlay,x=>x.answer.status==="T"&&!x.answer.conflicts.includes("铃星")&&x.answer.observedOverlays.length===2&&x.answer.views.every(v=>v.native.concat(v.borrowed).every(r=>r.layer==="P")));
 const mis=cp(fig);mis.cells[0].rows.push(newRow(mis,6,"铃星"));mis.overlays=[newRow(mis,0,"铃星")];
 probe("visible cell wrong physical site and P overlay excluded",mis,x=>eq(x,p0));
 const no=cp(fig);delete no.observedSites;probe("missing visibility rejects",no,x=>x.gate==="rejected");
 probe("invalid site rejects",{...fig,observedSites:[0,12]},x=>x.gate==="rejected");
 probe("string site rejects",{...fig,observedSites:["0"]},x=>x.gate==="rejected");
 probe("empty visibility allowed",base("layout_z3"),x=>x.gate==="ok"&&x.answer.status==="U"&&x.answer.views.every(v=>!v.native.length&&!v.borrowed.length));
 const z3=base("layout_z3"),z11=base("layout_z11");
 check("same layout opening full answer equal",eq(scopedBorrow(z3),scopedBorrow(z11)));
 const op=base("fig_same_open_occupied"),em=base("fig_same_open_empty");
 check("same figure opening full answer equal",eq(scopedBorrow(op),scopedBorrow(em)));
 const aa=cp(base("A_exam"));aa.anchors.annual={...aa.anchors.annual,root:9,stem:"己",cycle:45,branch:"酉",source:"E145 conditional annual question, not historical A"};aa.observedSites=[9];
 const ap=probe("conditional annual reason hidden",aa,x=>!x.answer.claims.length&&!x.answer.legacyReasonIds?.length);
 const rawA=borrowAnswer(aa);
 check("legacy annual reason leaks from unobserved fixed Chang",rawA.claims.some(c=>c.id==="Y_L")&&rawA.claims.some(c=>c.id==="Y_CL"),rawA);
 probe("conditional annual reason reveal routed to E143",{...aa,observedSites:[9,5]},x=>!x.answer.claims.length&&x.answer.legacyReasonIds?.includes("Y_L")&&x.answer.gap==="exam_semantics_require_unified_answer");
 faults.push({id:"legacy annual reason from hidden fixed row",raw:rawA.claims.map(c=>c.id),isolated:ap.answer.claims.map(c=>c.id)});
 const reasonDifferences=runs.filter(r=>!r.reasonMatches).map(r=>{
  const full=runs.find(v=>v.id===r.id&&v.policy==="full");
  return {id:r.id,policy:r.policy,terminal:r.terminal.answer.gap,conditions:r.terminal.answer.conditions?.map((c,k)=>({name:c.name,limited:c.v,full:full.terminal.answer.conditions[k].v,...(full.terminal.answer.conditions[k].exclusionProof?{fullExclusion:full.terminal.answer.conditions[k].exclusionProof}:{})})).filter(c=>c.limited!==c.full)??[]};
 });
 const fixedEquality=["ascending","descending"].map(policy=>{
  const group=f.cases.map(c=>{const a=runs.find(r=>r.id===c.id&&r.policy==="adaptive"),b=runs.find(r=>r.id===c.id&&r.policy===policy);return {id:c.id,sameTarget:eq(target(a.terminal.answer),target(b.terminal.answer)),sameDecision:eq(decision(a.terminal),decision(b.terminal)),sameCost:a.asked.length===b.asked.length,sameOrder:eq(a.asked,b.asked)};});
  check("fixed priority "+policy+" same answer and cost",group.every(r=>r.sameTarget&&r.sameDecision&&r.sameCost),group.filter(r=>!r.sameTarget||!r.sameDecision||!r.sameCost));
  return {policy,cases:group.length,sameTarget:group.filter(r=>r.sameTarget).length,sameDecision:group.filter(r=>r.sameDecision).length,sameCost:group.filter(r=>r.sameCost).length,differentOrder:group.filter(r=>!r.sameOrder).length,group};
 });
 const good=scopedBorrow(shown),badList=[
  ["extra_top",o=>o.event="guarantee"],["extra_answer",o=>o.answer.outcome="guarantee"],["wrong_limit",o=>o.answer.limit="guarantee"],["wrong_mode",o=>o.answer.mode="move"],["wrong_scope_link",o=>o.answer.views.find(v=>v.proof).proof.links.push({chart:"F",source:"invented"})],["wrong_stop",o=>o.stop="bounded forever"],["wrong_proof",o=>o.answer.claims[0].evidence[0].site=2],["wrong_view_origin",o=>o.answer.views.find(v=>v.borrowed.length).borrowed[0].site=2],["wrong_status",o=>o.answer.status="F"],["wrong_conditions",o=>o.answer.conditions[0].v="F"],["event",o=>o.answer.globalConclusion="T"],["extra_action",o=>o.answer.actions.push(0)],["fake_overlay",o=>o.answer.observedOverlays.push(newRow(shown,2,"铃星","T","Y","Y1"))],["drop_claim",o=>o.answer.claims=[]]
 ];
 const auditAttacks=[];
 function attack(id,input,valid,mut){const a=cp(valid);mut(a);const c=consumeScoped(input,a),changed=!eq(a,valid),detected=!c.audit.pass&&c.output.gate==="audit_failed"&&c.output.answer===null;check("output mutation "+id,changed&&detected,c);auditAttacks.push({id,changed,detected,errors:c.audit.errors});}
 for(const [id,mut] of badList)attack(id,shown,good,mut);
 const withHai={...a,observedSites:uniq(a.observedSites.concat(11))};const blocked=scopedBorrow(withHai);
 attack("drop_exclusion",withHai,blocked,o=>delete o.answer.conditions.find(c=>c.v==="F").exclusionProof);
 attack("wrong_exclusion_origin",withHai,blocked,o=>o.answer.conditions.find(c=>c.v==="F").exclusionProof.knownSite=4);
 attack("wrong_exclusion_row",withHai,blocked,o=>o.answer.conditions.find(c=>c.v==="F").exclusionProof.observations[0].source="fabricated");
 attack("wrong_exclusion_domain",withHai,blocked,o=>o.answer.conditions.find(c=>c.v==="F").exclusionProof.allowedOrigins.push(5));
 // Check the exact four initial escapes on the frozen fig_all input, not just a similar case.
 const figAll=base("fig_all"),fa=scopedBorrow(figAll);for(const [id,mut] of badList.slice(0,4))attack("first_fault_replay:"+id,figAll,fa,mut);
 return {experiment:"E145",input_commit:"802f3b6b2d13052ac26225ae4219e8fc1adb7b0c",summary:{oldChecks:old.summary.checks,oldPassed:old.summary.passed,cases:f.cases.length,prefixCount,hiddenTests,hiddenPass,hiddenChanged,hiddenAuditPass,legacyRawDiff,legacyMutationDiff,refChecks,refPassed,legal,policies:pstats,probes:probes.length,auditAttacks:auditAttacks.length,auditAttacksDetected:auditAttacks.filter(x=>x.detected).length,checks:checks.length,passed:checks.filter(c=>c.pass).length},runs,prefixes,probes,faults,reasonDifferences,fixedEquality,auditAttacks,checks};
}
export function compactScoped(z){
 // Archive every distinct full answer once and all prefix / attack references; preserve arrays and exact optional keys.
 const answers=[],index=new Map(),put=a=>{const key=JSON.stringify(a);if(!index.has(key)){index.set(key,answers.length);answers.push(a);}return index.get(key)};
 const prefixes=z.prefixes.map(({answer,...p})=>({...p,answerRef:put(answer)}));
 const runs=z.runs.map(({terminal,...r})=>({...r,terminalRef:put(terminal)}));
 return {...z,prefixes,runs,answers};
}
