import {answerPartial,directPartial,materializePartial,scorePartial} from './partial_judgment.mjs';
import {strictRecordEqual} from './answer_audit.mjs';
const N=["文昌","文曲"],R=Array.from({length:12},(_,i)=>i),mod=x=>(x+12)%12,cp=x=>JSON.parse(JSON.stringify(x)),eq=strictRecordEqual;
const domain=c=>[c,mod(c+4),mod(c+8),mod(c+6)];
const sorted=a=>[...a].sort(),ids=a=>sorted(a.map(x=>x.id));
const dedup=a=>a.filter((r,k)=>!a.slice(0,k).some(x=>eq(x,r)));
const goodChart=i=>typeof i.chart==="string"&&!!i.chart.trim();
const eligible=(i,r)=>goodChart(i)&&r.chart===i.chart&&r.layer==="P"&&r.period==="fixed"&&N.includes(r.name)&&Number.isInteger(r.site)&&R.includes(r.site)&&typeof r.source==="string"&&!!r.source.trim()&&["T","F"].includes(r.value);
const loc=(h,n)=>n===N[0]?mod(10-h):mod(4+h);
const fixedRow=(i,n,s,value="T",source="E144 conditional observed row")=>({chart:i.chart,layer:"P",period:"fixed",name:n,site:s,value,source});
const permitted=i=>goodChart(i)&&i.question.goal==="exam"&&i.question.role==="life"&&i.question.layer==="N"&&[0,6].includes(i.anchors?.natal?.root);
const SYN="E144 internal candidate completion, not observed";
const classify=(p,d)=>p.length===0?"C":p.every(s=>d.includes(s))?"T":p.every(s=>!d.includes(s))?"F":"U";
export function sharedHour(i){
 const rows=dedup(i.rows.filter(r=>eligible(i,r)));
 if(!goodChart(i)||!R.includes(i.anchors?.natal?.root))return {status:"U",hours:[],rows:[],stars:[],domain:[]};
 const d=domain(i.anchors.natal.root);
 const hours=R.filter(h=>rows.every(r=>(loc(h,r.name)===r.site)===(r.value==="T")));
 const stars=N.map(n=>{
  const sites=[...new Set(hours.map(h=>loc(h,n)))].sort((a,b)=>a-b);
  const state=classify(sites,d);
  return {name:n,sites,membership:state,placement:!hours.length?"conflict":sites.length===1?(rows.some(r=>r.name===n&&r.value==="T"&&r.site===sites[0])?"observed":"derived"):"multiple",
   membershipBasis:!hours.length?"conflict":state==="U"?"unresolved":rows.some(r=>r.name===n&&r.value==="T")||d.every(s=>rows.some(r=>r.name===n&&r.site===s&&r.value==="F"))?"observed":"derived"};
 });
 return {status:hours.length===0?"C":hours.length===1?"T":"U",hours,rows,stars,domain:d};
}
function complete(i,h){
 // Possible worlds are private evaluation inputs only; never exposed as observed facts.
 return {...i,rows:[...i.rows.filter(r=>!(r.chart===i.chart&&r.layer==="P"&&r.period==="fixed"&&N.includes(r.name)&&!eligible(i,r))),...N.filter(n=>!i.rows.some(r=>eligible(i,r)&&r.name===n&&r.value==="T")).map(n=>fixedRow(i,n,loc(h,n),"T",SYN))]};
}
function oneWorld(i,h,d){
 const a=answerPartial(complete(i,h)),both=N.map(n=>d.includes(loc(h,n)));
 return {h,both,claims:a.claims.filter(c=>c.id!=="TL_FORM"||both.every(Boolean)).filter(c=>c.id!=="TL_WEAK"||both.every(x=>!x)),vector:a.vector};
}
const affected=new Set(["FORM_WITNESS","TL_FORM","TL_WEAK"]);
function makeProof(p){return {type:"fixed_hour_constraint",source:"初级37–38 第9诀、图八乙；E050",hours:p.hours,domain:p.domain,observations:p.rows};}
export function sharedAnswer(i){
 const old=answerPartial(i);
 if(!permitted(i)||old.vector[0]!=="OK")return {gate:old.vector[0],scope:"outside E144 or invalid context",claims:[],relative:"X",nextPlacement:[],nextClaim:[],globalConclusion:"U"};
 const p=sharedHour(i),general=old.claims.filter(c=>!affected.has(c.id));
 if(!p.hours.length)return {gate:"OK",scope:"natal life zi/wu",physical:p,claims:general,relative:"U",stop:"shared_hour_conflict; resolve raw evidence",nextPlacement:[],nextClaim:[],globalConclusion:"U"};
 const worlds=p.hours.map(h=>oneWorld(i,h,p.domain));
 const common=worlds[0].claims.filter(c=>affected.has(c.id)&&worlds.every(w=>w.claims.some(x=>x.id===c.id)));
 const claims=[...general,...common.map(c=>({...c,evidence:dedup([...c.evidence.filter(r=>!N.includes(r.name)&&(i.rows.some(y=>eq(r,y))||Object.values(i.anchors).some(y=>eq(r,y)))),i.anchors.natal,...p.rows]),derivation:makeProof(p)}))];
 const relative=claims.some(c=>c.id==="TL_FORM")?"FORM":claims.some(c=>c.id==="TL_WEAK")?"WEAK":"U";
 const varied=worlds.some(w=>!eq(ids(w.claims),ids(worlds[0].claims)));
 const membership=p.stars.map(s=>s.membership),nextPlacement=membership.includes("U")?[{type:"fixed_star_placement",name:N[0]}]:[];
 const nextClaim=varied&&p.hours.length>1?[{type:"fixed_star_placement",name:N[0]}]:[];
 const single=worlds.every(w=>w.both[0]!==w.both[1]);
 const stop=nextClaim.length?"candidate-dependent reason; query one fixed placement":single?"single visibility: source semantics unresolved, no more placement query for relative strength":relative!=="U"?"bounded comparison":"other source premises or semantic ambiguity unresolved";
 return {gate:"OK",scope:"natal life zi/wu",physical:p,claims,relative,stop,nextPlacement,nextClaim,globalConclusion:"U"};
}
// Separate direct table. Index is time branch; explicit sequence is read from the forward/reverse chart.
const TABLE={"文昌":[10,9,8,7,6,5,4,3,2,1,0,11],"文曲":[4,5,6,7,8,9,10,11,0,1,2,3]};
function direct(i,withWorlds=false){
 const v=directPartial(i);
 if(!permitted(i)||v[0]!=="OK")return {gate:v[0],hours:null,membership:null,ids:[],relative:"X"};
 const root=i.anchors.natal.root,d=R.filter(s=>[0,4,6,8].includes((s-root+12)%12));
 const raw=i.rows.filter(r=>typeof i.chart==="string"&&i.chart.trim()&&r.chart===i.chart&&r.layer==="P"&&r.period==="fixed"&&Object.hasOwn(TABLE,r.name)&&R.includes(r.site)&&typeof r.source==="string"&&r.source.trim()&&["T","F"].includes(r.value));
 const hours=[];
 for(let j=0;j<12;j++){let ok=true;for(const r of raw){if(r.value==="T"&&TABLE[r.name][j]!==r.site||r.value==="F"&&TABLE[r.name][j]===r.site){ok=false;break;}}if(ok)hours.push(j);}
 const ms=N.map(n=>!hours.length?"C":hours.every(h=>d.includes(TABLE[n][h]))?"T":hours.every(h=>!d.includes(TABLE[n][h]))?"F":"U");
 const out=v[1]==="T"?["TL_GENERAL"]:[];
 if(!hours.length)return {gate:v[0],hours,membership:ms,ids:out,relative:"U"};
 const sets=hours.map(h=>{
  const rr=i.rows.filter(r=>!(r.chart===i.chart&&r.layer==="P"&&r.period==="fixed"&&Object.hasOwn(TABLE,r.name)));
  for(const n of N)rr.push(fixedRow(i,n,TABLE[n][h],"T","reference table completion"));
  const x=directPartial({...i,rows:rr}),set=[];
  if(x[2]==="T")set.push("FORM_WITNESS");
  if(x[3]==="FORM"&&d.includes(TABLE[N[0]][h])&&d.includes(TABLE[N[1]][h]))set.push("TL_FORM");
  if(x[3]==="WEAK"&&!d.includes(TABLE[N[0]][h])&&!d.includes(TABLE[N[1]][h]))set.push("TL_WEAK");
  return set;
 });
 for(const k of sets[0])if(sets.every(s=>s.includes(k)))out.push(k);
 return {gate:v[0],hours,membership:ms,ids:sorted(out),relative:out.includes("TL_FORM")?"FORM":out.includes("TL_WEAK")?"WEAK":"U",...(withWorlds?{worldSets:sets}: {})};
}
const signature=a=>({gate:a.gate,hours:a.physical?.hours??null,membership:a.physical?.stars.map(s=>s.membership)??null,ids:ids(a.claims),relative:a.relative});
// Frozen, finite E142 clause wording; no arbitrary-text equivalence is claimed.
const META={
 TL_GENERAL:["天梁化科的一般利试倾向，尤指专业考试","upper214","natal life; not a particular year's outcome","not success; no strength weight"],
 FORM_WITNESS:["阳梁昌禄限定结构前件","upper169 §12; intro108; upper215","natal physical domain only; no outcome","not an exhaustive definition or automatic rank"],
 TL_FORM:["子午特例成格前件支持较强的利试表述","upper215","natal life; comparison with formed counterpart","ordinal comparison only, no numeric strength, no exam outcome"],
 TL_WEAK:["子午特例不见昌曲仍保留较弱利试倾向","upper215","natal life; comparison with formed counterpart","ordinal comparison only, no numeric strength, no exam outcome"]
};
function refPhysical(i,expected){
 const root=i.anchors.natal.root,d=root===0?[0,4,8,6]:[6,10,2,0];
 const rows=[];
 for(const r of i.rows){
  if(!(r.chart===i.chart&&r.layer==="P"&&r.period==="fixed"&&Object.hasOwn(TABLE,r.name)&&Number.isInteger(r.site)&&r.site>=0&&r.site<12&&typeof r.source==="string"&&r.source.trim()&&["T","F"].includes(r.value)))continue;
  if(!rows.some(x=>eq(x,r)))rows.push(r);
 }
 const hours=expected.hours;
 const stars=N.map((n,k)=>{
  const sites=R.filter(p=>hours.some(h=>TABLE[n][h]===p)),observed=rows.filter(r=>r.name===n&&r.value==="T"),m=expected.membership[k];
  return {name:n,sites,membership:m,placement:!hours.length?"conflict":sites.length!==1?"multiple":observed.some(r=>r.site===sites[0])?"observed":"derived",
  membershipBasis:!hours.length?"conflict":m==="U"?"unresolved":observed.length||d.every(s=>rows.some(r=>r.name===n&&r.site===s&&r.value==="F"))?"observed":"derived"};
 });
 return {status:hours.length===0?"C":hours.length===1?"T":"U",hours,rows,stars,domain:d};
}
export function verifyShared(i,a){
 const {worldSets=[],...expected}=direct(i,true),actual=signature(a);
 const errors=[],rejected=[],bad=(id,why)=>{errors.push(id+":"+why);if(!rejected.includes(id))rejected.push(id)};
 if(!eq(expected,actual))errors.push("direct table / predicate disagreement");
 if(a.globalConclusion!=="U")errors.push("event overreach");
 const allowedTop=["gate","scope","claims","relative","nextPlacement","nextClaim","globalConclusion",...(expected.hours!==null?["physical","stop"]:[])];
 if(!eq(sorted(Object.keys(a)),sorted(allowedTop)))errors.push("unexpected/missing top-level fields");
 const scoped=expected.hours!==null,p=scoped?refPhysical(i,expected):null;
 const physicalOK=scoped?eq(p,a.physical):a.physical===undefined;
 if(!physicalOK)errors.push("physical fields/provenance mismatch");
 const placement=scoped&&expected.membership.includes("U")?[{type:"fixed_star_placement",name:N[0]}]:[];
 const varying=worldSets.some(s=>!eq(sorted(s),sorted(worldSets[0])));
 const next=scoped&&expected.hours.length>1&&varying?[{type:"fixed_star_placement",name:N[0]}]:[];
 if(!eq(a.nextPlacement,placement)||!eq(a.nextClaim,next))errors.push("query plan mismatch");
 if(scoped){
  const single=expected.hours.length>0&&expected.hours.every(h=>p.domain.includes(TABLE[N[0]][h])!==p.domain.includes(TABLE[N[1]][h]));
  const stop=!expected.hours.length?"shared_hour_conflict; resolve raw evidence":next.length?"candidate-dependent reason; query one fixed placement":single?"single visibility: source semantics unresolved, no more placement query for relative strength":expected.relative!=="U"?"bounded comparison":"other source premises or semantic ambiguity unresolved";
  if(a.stop!==stop||a.scope!=="natal life zi/wu")errors.push("stop/scope mismatch");
 }else if(a.scope!=="outside E144 or invalid context")errors.push("scope mismatch");
 for(const k of expected.ids)if(!a.claims.some(c=>c.id===k))errors.push("missing:"+k);
 for(const c of a.claims){
  if(!expected.ids.includes(c.id)){bad(c.id,"not licensed");continue;}
  if(a.claims.filter(x=>x.id===c.id).length!==1)bad(c.id,"duplicate claim");
  if(!eq([c.meaning,c.source,c.scope,c.limit],META[c.id]))bad(c.id,"meaning/source/scope/limit mismatch");
  if(!eq(sorted(Object.keys(c)),sorted(["id","meaning","source","scope","evidence","limit",...(affected.has(c.id)?["derivation"]:[])])))bad(c.id,"unexpected/missing claim fields");
  if(!Array.isArray(c.evidence)||!c.evidence.length||c.evidence.some(r=>!i.rows.some(y=>eq(r,y))&&!Object.values(i.anchors).some(y=>eq(r,y)))){bad(c.id,"not actual evidence");continue;}
  if(!c.evidence.some(r=>eq(r,i.anchors.natal)))bad(c.id,"missing natal epoch provenance");
  const sub={...i,rows:c.evidence.filter(r=>i.rows.some(y=>eq(r,y)))};
  if(!direct(sub).ids.includes(c.id))bad(c.id,"insufficient evidence");
  if(affected.has(c.id)){
   const pr=c.derivation;
   if(!physicalOK||!pr||pr.type!=="fixed_hour_constraint"||pr.source!=="初级37–38 第9诀、图八乙；E050"||!eq(pr.hours,p.hours)||!eq(pr.domain,p.domain)||!eq(pr.observations,p.rows)||pr.observations.some(r=>!c.evidence.some(y=>eq(y,r))))bad(c.id,"missing or wrong derivation");
  }else if(c.derivation)bad(c.id,"unrelated proof");
 }
 return {pass:!errors.length,errors,rejected,expected,actual};
}
export function consumeShared(i,a){
 const audit=verifyShared(i,a);
 if(audit.pass)return {answer:a,audit};
 // Corrupted top-level physical fields and actions are never returned; retain individually verified reasons only.
 const claims=a.claims.filter(c=>audit.expected.ids.includes(c.id)&&!audit.rejected.includes(c.id));
 return {answer:{gate:"audit_failed",scope:"limited verified reasons",claims,relative:claims.some(c=>c.id==="TL_FORM")?"FORM":claims.some(c=>c.id==="TL_WEAK")?"WEAK":"U",stop:"audit_failed",nextPlacement:[],nextClaim:[],globalConclusion:"U"},audit};
}
export function auditedShared(i){return consumeShared(i,sharedAnswer(i));}
const stripped=i=>({...cp(i),rows:cp(i.rows).filter(r=>!eligible(i,r))});
const add=(i,...r)=>({...i,rows:[...i.rows,...r]});
const full=(base,h)=>{const i=stripped(base);return add(i,...N.map(n=>fixedRow(i,n,loc(h,n))))};
function query(i,oracle,policy){
 let x=cp(i),steps=[],initial=signature(sharedAnswer(x));
 for(let t=0;t<3;t++){
  const audited=auditedShared(x);if(!audited.audit.pass)throw Error("query audit failed: "+audited.audit.errors.join(","));const a=audited.answer,old=answerPartial(x);
  const n=policy==="shared"?a.nextPlacement[0]?.name:N.find((n,k)=>old.detail?.[k===0?"chang":"qu"]?.v==="U");
  if(!n)return {initial,steps,answer:signature(a)};
  const row=oracle.find(r=>r.name===n);if(!row)throw Error("oracle no row");
  steps.push({name:n,before:signature(a),returned:row});x=add(x,row);
 }
 throw Error("query bound");
}
export function scoreShared(f){
 const checks=[],runs=[],negative=[],probes=[],check=(id,pass,detail)=>checks.push({id,pass:!!pass,...(pass||detail===undefined?{}:{detail})});
 const legacy=scorePartial(f);check("legacy full E142 checks",legacy.checks.every(x=>x.pass),legacy.checks.filter(x=>!x.pass));
 for(const c of f.cases){const x=materializePartial(f,c),v=answerPartial(x);check("legacy:"+c.id,eq(v.vector,c.expected));}
 let oldQueries=0,newQueries=0,category={both:0,changOnly:0,quOnly:0,neither:0},oldSingleForm=0;
 for(const base of ["ziWeak","wuWeak"]){
  for(const h of R){
   const truth=full(f.bases[base],h),oracle=truth.rows.filter(r=>eligible(truth,r)),d=domain(truth.anchors.natal.root);
   const c=d.includes(TABLE[N[0]][h]),q=d.includes(TABLE[N[1]][h]);
   const kind=c?q?"both":"changOnly":q?"quOnly":"neither";category[kind]++;
   const want=sorted(["TL_GENERAL",...(c?["FORM_WITNESS"]:[]),...(c&&q?["TL_FORM"]:!c&&!q?["TL_WEAK"]:[])]);
   const final=auditedShared(truth);check(base+":"+h+":known",final.audit.pass&&eq(ids(final.answer.claims),want),final);
   if(kind==="changOnly"&&answerPartial(truth).vector[3]==="FORM")oldSingleForm++;
   for(let mask=0;mask<4;mask++){
    const i=add(stripped(truth),...oracle.filter((r,k)=>mask&(1<<k)));
    const a=auditedShared(i),s=query(i,oracle,"shared"),b=query(i,oracle,"old"),target=signature(final.answer);
    check(base+":"+h+":"+mask+":audit",a.audit.pass,a.audit);
    check(base+":"+h+":"+mask+":same completed target",eq(s.answer,target)&&eq(b.answer,target),{s,b,target});
    check(base+":"+h+":"+mask+":query",s.steps.length===(mask===0?1:0)&&b.steps.length===2-Number(!!(mask&1))-Number(!!(mask&2)),{s,b});
    oldQueries+=b.steps.length;newQueries+=s.steps.length;
    runs.push({base,h,kind,mask,initial:a.answer,oldVector:answerPartial(i).vector,shared:s,explicit:b});
   }
  }
  const empty=stripped(f.bases[base]),d=domain(empty.anchors.natal.root),rows=N.flatMap(n=>d.map(s=>fixedRow(empty,n,s,"F","explicit domain exclusion "+n+" "+s)));
  const all=auditedShared(add(empty,...rows)),minimum=[],hist={};
  for(let mask=0;mask<256;mask++){
   const selected=rows.filter((_,k)=>mask&(1<<k)),i=add(empty,...selected),a=auditedShared(i);
   check(base+":negative:"+mask,a.audit.pass,a.audit);
   const exact=eq(a.answer.physical?.hours,all.answer.physical?.hours);
   if(exact){const n=selected.length;hist[n]=(hist[n]??0)+1;minimum.push({mask,n,rows:selected});}
   negative.push({base,mask,hours:a.answer.physical?.hours,membership:a.audit.actual.membership,relative:a.answer.relative,ids:ids(a.answer.claims),nextClaim:a.answer.nextClaim});
  }
  const n=Math.min(...minimum.map(x=>x.n)),mins=minimum.filter(x=>x.n===n);
  check(base+":negative minimum",n===6&&mins.length===4&&all.answer.relative==="WEAK",{n,mins,all});
  probes.push({id:base+":negative certificate",all:signature(all.answer),hist,min:n,minSets:mins});
 }
 const probe=(id,i,expected)=>{const a=auditedShared(i),old=answerPartial(i);check(id,a.audit.pass&&expected(a.answer,old),{audit:a.audit,answer:a.answer,old:old.vector});probes.push({id,input:i,legacy:old.vector,answer:a.answer,audit:a.audit});};
 for(const [base,site] of [["ziWeak",3],["ziForm",8],["wuWeak",3],["wuForm",8]]){
  const x=cp(f.bases[base]),y=cp(x),qu=y.rows.find(r=>r.name===N[1]);qu.site=(qu.site===site?mod(site+1):site);
  probe(base+":cross-star wrong placement",y,(a,o)=>a.physical.status==="C"&&eq(ids(a.claims),["TL_GENERAL"])&&a.relative==="U");
  probe(base+":restore",x,a=>a.physical.hours.length===1&&a.relative!=="U");
 }
 const x=full(f.bases.ziWeak,1),pair=x.rows.filter(r=>eligible(x,r)),one=add(stripped(x),pair[0]),conf=add(one,{...pair[1],site:mod(pair[1].site+1)});
 probe("foreign chart ignored",add(one,{...pair[1],chart:"B",site:mod(pair[1].site+1)}),a=>a.relative==="WEAK"&&a.physical.hours.length===1&&a.physical.stars[1].placement==="derived");
 probe("wrong layer ignored",add(one,{...pair[1],layer:"Y",period:"Y1",site:mod(pair[1].site+1)}),a=>a.relative==="WEAK"&&a.physical.hours.length===1);
 probe("wrong period ignored",add(one,{...pair[1],period:"Y1",site:mod(pair[1].site+1)}),a=>a.relative==="WEAK");
 probe("flow star ignored",add(one,{...pair[1],name:"流文曲",site:mod(pair[1].site+1)}),a=>a.relative==="WEAK");
 probe("contradictory pair",conf,a=>a.physical.status==="C"&&eq(ids(a.claims),["TL_GENERAL"]));
 probe("explicit negation of implied site",add(one,{...pair[1],value:"F"}),a=>a.physical.status==="C"&&eq(ids(a.claims),["TL_GENERAL"]));
 probe("explicit negation then restore",one,a=>a.relative==="WEAK"&&a.physical.stars[1].placement==="derived");
 probe("duplicate evidence",add(one,...one.rows),a=>eq(a.claims,sharedAnswer(one).claims));
 const missingKe={...one,rows:one.rows.filter(r=>r.name!=="天梁化科")};
 probe("withdraw independent Ke",missingKe,a=>!ids(a.claims).includes("TL_GENERAL")&&!ids(a.claims).includes("TL_WEAK"));
 probe("restore independent Ke",one,a=>eq(ids(a.claims),["TL_GENERAL","TL_WEAK"]));
 const cert=stripped(f.bases.ziWeak),ex=N.flatMap(n=>domain(0).map(s=>fixedRow(cert,n,s,"F","explicit exclusion")));
 const seven=add(cert,...ex.filter(r=>r.name!=="文曲"||r.site!==8));
 probe("seven-row certificate, previous explicit-only U",seven,(a,o)=>o.vector[3]==="U"&&a.relative==="WEAK"&&eq(a.physical.hours,[1,3,5,7,9,11])&&a.nextPlacement.length===0);
 const badSource=add(one,{...pair[1],site:0,source:42});
 probe("invalid source not admitted into candidate completion",badSource,a=>a.relative==="WEAK"&&a.physical.stars[1].placement==="derived");
 const rev=Object.fromEntries(Object.entries(pair[0]).reverse());
 probe("reordered duplicate row",add(one,rev),a=>eq(a.physical,sharedAnswer(one).physical)&&eq(a.claims,sharedAnswer(one).claims));
 const noIdentity=cp(one);delete noIdentity.chart;for(const r of noIdentity.rows)delete r.chart;delete noIdentity.anchors.natal.chart;
 probe("missing chart identity",noIdentity,a=>a.gate==="U"&&a.claims.length===0);
 const noAnchor={...one,anchors:{}};probe("missing natal anchor",noAnchor,a=>a.gate==="U"&&a.claims.length===0);
 const wrongRole={...one,question:{...one.question,role:"wealth"}};probe("wrong role outside E144",wrongRole,a=>a.claims.length===0&&a.scope==="outside E144 or invalid context");
 const attacks=[
 ["meaning",a=>a.claims.find(c=>c.id==="TL_WEAK").meaning="保证通过",["TL_GENERAL"]],
 ["star_sites",a=>a.physical.stars[0].sites=[0],["TL_GENERAL"]],
 ["next",a=>a.nextClaim=[{type:"fixed_star_placement",name:"文曲"}],["TL_GENERAL","TL_WEAK"]],
 ["general_evidence",a=>a.claims.find(c=>c.id==="TL_GENERAL").evidence=a.claims.find(c=>c.id==="TL_GENERAL").evidence.slice(0,1),["TL_WEAK"]],
 ["source",a=>a.claims.find(c=>c.id==="TL_WEAK").source="wrong",["TL_GENERAL"]],
 ["scope",a=>a.claims.find(c=>c.id==="TL_WEAK").scope="all years",["TL_GENERAL"]],
 ["limit",a=>a.claims.find(c=>c.id==="TL_WEAK").limit="guaranteed",["TL_GENERAL"]],
 ["derived_hours",a=>a.claims.find(c=>c.id==="TL_WEAK").derivation.hours=[2],["TL_GENERAL"]],
 ["proof_source",a=>a.claims.find(c=>c.id==="TL_WEAK").derivation.source="flow table",["TL_GENERAL"]],
 ["evidence_removed",a=>a.claims.find(c=>c.id==="TL_WEAK").evidence=a.claims.find(c=>c.id==="TL_WEAK").evidence.filter(r=>r.name!=="文昌"),["TL_GENERAL"]],
 ["pretend_observed",a=>a.physical.stars[1].placement="observed",["TL_GENERAL"]],
 ["proof_observation_removed",a=>a.claims.find(c=>c.id==="TL_WEAK").derivation.observations=[],["TL_GENERAL"]],
 ["physical_rows",a=>a.physical.rows=[],["TL_GENERAL"]],
 ["stop",a=>a.stop="assume all proved",["TL_GENERAL","TL_WEAK"]],
 ["event",a=>a.globalConclusion="T",["TL_GENERAL","TL_WEAK"]],
 ["delete_weak",a=>a.claims=a.claims.filter(c=>c.id!=="TL_WEAK"),["TL_GENERAL"]],
 ["duplicate_weak",a=>a.claims.push(cp(a.claims.find(c=>c.id==="TL_WEAK"))),["TL_GENERAL"]],
 ["extra_claim_field",a=>a.claims.find(c=>c.id==="TL_WEAK").guarantee="pass",["TL_GENERAL"]],
 ["extra_top_field",a=>a.event="pass",["TL_GENERAL","TL_WEAK"]]
 ];
 const attacksResult=[];
 for(const [id,mut,keep] of attacks){
  const b=sharedAnswer(one);mut(b);const c=consumeShared(one,b),ok=!c.audit.pass&&eq(ids(c.answer.claims),sorted(keep))&&c.answer.globalConclusion==="U";
  check("audit attack "+id,ok,c);attacksResult.push({id,changed:!eq(b,sharedAnswer(one)),detected:!c.audit.pass,errors:c.audit.errors,accepted:ids(c.answer.claims)});
 }
 for(const [id,mut,keep] of attacks.slice(0,4)){
  const base=f.bases.ziWeak,b=sharedAnswer(base);mut(b);const c=consumeShared(base,b);
  const ok=!c.audit.pass&&eq(ids(c.answer.claims),sorted(keep))&&c.answer.globalConclusion==="U";
  check("exact first fault replay "+id,ok,c);attacksResult.push({id:"exact_first_fault:"+id,changed:!eq(b,sharedAnswer(base)),detected:!c.audit.pass,errors:c.audit.errors,accepted:ids(c.answer.claims)});
 }
 return {experiment:"E144",input_commit:"4dac6fdc65f2d17c1c03b3d46c774eb075d33726",summary:{legacyChecks:legacy.checks.length,legacyPassed:legacy.checks.filter(x=>x.pass).length,queryCases:runs.length,oldQueries,newQueries,category,oldSingleForm,negativeCases:negative.length,probes:probes.length,attacks:attacksResult.length,attacksDetected:attacksResult.filter(x=>x.detected&&x.changed).length,checks:checks.length,passed:checks.filter(x=>x.pass).length},runs,negative,probes,attacks:attacksResult,checks};
}

export function compactShared(z){
 return {...z,runs:z.runs.map(({initial,...r})=>({...r,initial:{gate:initial.gate,hours:initial.physical.hours,stars:initial.physical.stars,observations:initial.physical.rows,ids:ids(initial.claims),relative:initial.relative,stop:initial.stop,nextPlacement:initial.nextPlacement,nextClaim:initial.nextClaim}})),probes:z.probes.map(p=>p.input?{id:p.id,input:p.input,legacy:p.legacy,answer:{gate:p.answer.gate,...(Object.hasOwn(p.answer,'physical')?{physical:p.answer.physical}:{}),relative:p.answer.relative,claims:p.answer.claims,...(Object.hasOwn(p.answer,'stop')?{stop:p.answer.stop}:{}),nextPlacement:p.answer.nextPlacement,nextClaim:p.answer.nextClaim},audit:p.audit}:p),checks:z.checks.map(({detail,...c})=>c.pass?c:{...c,detail})};
}
