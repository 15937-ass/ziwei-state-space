import {unifiedAnswer,independentAnswer,verifyUnified,verifyNativePartial,auditedUnified} from './unified_answer.mjs';
import {answerPartial,materializePartial} from './partial_judgment.mjs';
import {answerAcrossYears} from './year_applicability.mjs';
import {checkAnswer,strictRecordEqual} from './answer_audit.mjs';
const eq=strictRecordEqual,copy=x=>JSON.parse(JSON.stringify(x)),sort=a=>[...a].sort(),S="甲乙丙丁戊己庚辛壬癸",B="子丑寅卯辰巳午未申酉戌亥";
const ids=a=>sort(a.items.map(c=>c.id)),oldIds=a=>sort(a.claims.concat(a.limits).map(c=>c.id)),nativeIds=a=>sort(a.claims.map(c=>({ANNUAL_YL:"Y_L",ANNUAL_WEN:"C_K"}[c.id]??c.id)));
const positive=a=>a.items.filter(c=>["倾向","较强","较弱"].includes(c.strength)).map(c=>c.id);
const itemKey=x=>[x.id,x.factPeriod,x.appliesPeriod].join("|");
const oldInput=i=>({chart:i.chart,question:i.question,rows:i.rows,annuals:i.annuals??(i.anchors?.annual?[i.anchors.annual]:[]),links:i.links??[]});
const cloneWithout=(x,k)=>Object.fromEntries(Object.entries(x).filter(([a])=>a!==k));
function priorCase(f,base,edit){
 const i=copy(f.bases[base]),a=i.anchors.annual,cycle=(a.cycle+1)%60;
 const target={...a,period:"Y2",cycle,root:cycle%12,stem:S[cycle%10],branch:B[cycle%12],source:"conditional next epoch"};
 const link={chart:i.chart,from:a.period,to:target.period,delta:1,active:true,value:"T",source:"explicit conditional order"};
 const out={...i,annuals:[a,target],links:edit==="none"?[]:edit==="conflict"?[link,{...link,source:"opposed year order",value:"F"}]:[link],question:{...i.question,period:target.period,important:edit!=="ordinary"}};
 if(edit==="omitKe")out.rows=out.rows.filter(r=>r.name!=="文昌化科");
 if(edit==="wrongLayer")out.rows=out.rows.map(r=>r.name==="文昌化科"?{...r,layer:"D"}:r);
 return out;
}
function expectedPrior(base,edit){
 if(["ordinary","omitKe","wrongLayer"].includes(edit))return [];
 if(["none","conflict"].includes(edit))return ["C_K_FACT","YEAR_LINK_PENDING"].sort();
 return base==="annualChZi"?["C_K_PREP"]:["C_K_FACT","WEN_FALL_SCOPE"].sort();
}
function baselineCheck(a,g){
 const idonly=eq(sort(a.items.map(itemKey)),sort(g.items.map(itemKey)));
 const fields=["id","meaning","source","scope","strength","limit"];
 const meta=x=>x.items.map(c=>Object.fromEntries(fields.map(k=>[k,c[k]]))).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
 return {idonly,metadata:eq(meta(a),meta(g))};
}
export function scoreUnified({fixture,old,criteria,book,rulebook,timebook,table,oldCriteria}){
 const runs=[],checks=[],check=(id,pass,detail)=>checks.push({id,pass:!!pass,...(detail===undefined?{}:{detail})});
 const all=[],nativeRuns=[],oldComparisons=[],baselines={unionExact:0,unionCases:0,unionExtra:0,unionMissing:0,refuseExact:0,refuseCases:0,refuseMiss:0};
 const legacy=i=>answerAcrossYears({...oldInput(i),rulebook,timebook,table});
 const add=(id,group,input,manual=null,compareOld=false,compareNative=false)=>{
  const a=unifiedAnswer(input,book),v=verifyUnified(input,a,criteria),ref=independentAnswer(input,criteria),consumer=auditedUnified(input,book,criteria);
  check(id+":checked consumer output",consumer.audit.pass&&eq(consumer.answer,a));
  check(id+":independent complete answer",v.pass,{errors:v.errors});
  if(manual!==null)check(id+":frozen manual ids",eq(ids(a),sort(manual)),{actual:ids(a),expected:sort(manual)});
  const record={id,group,input,answer:a,reference:ref,verified:v.pass};
  const old=compareOld?legacy(input):null,part=compareNative?answerPartial(input):null;
  if(old){
   const x=oldInput(input),audit=checkAnswer(x,old,oldCriteria);
   record.legacy={ids:oldIds(old),audit: audit.pass,stop:old.stop,claims:old.claims,limits:old.limits};
   oldComparisons.push({id,group,old:oldIds(old),now:ids(a),oldAudit:audit.pass,removed:oldIds(old).filter(x=>!ids(a).includes(x)),added:ids(a).filter(x=>!oldIds(old).includes(x))});
  }
  if(part){
   const n=verifyNativePartial(input,part,criteria);
   check(id+":native actual claims audit",n.pass,n.bad);
   record.native={vector:part.vector,claims:part.claims,pending:part.pending,audit:n.pass};
   nativeRuns.push({id,input,part});
  }
  if(old&&part){
   const union=sort([...new Set(oldIds(old).concat(nativeIds(part),part.pending.filter(x=>["WEN_FALL_SCOPE","TL_LAYER"].includes(x.id)).map(x=>x.id)))]);
   baselines.unionCases++;baselines.unionExact+=+eq(union,ids(a));baselines.unionExtra+=union.filter(x=>!ids(a).includes(x)).length;baselines.unionMissing+=ids(a).filter(x=>!union.includes(x)).length;
   record.union=union;
   // Same information through single-anchor or annuals adapter, not native entry carrying hidden fields.
   const alt={...input,annuals:[input.anchors.annual],links:[]};
   check(id+":same visible input two adapters",eq(a,unifiedAnswer(alt,book)));
   const nativeCommon=nativeIds(part).filter(x=>["C_K","Y_L"].includes(x));
   const newCommon=ids(a).filter(x=>["C_K","Y_L"].includes(x));
   check(id+":native common direction",eq(nativeCommon,newCommon),{nativeCommon,newCommon});
  }
  baselines.refuseCases++;baselines.refuseExact+=+(a.items.length===0);baselines.refuseMiss+=a.items.length;
  all.push({id,group,input,a});runs.push(record);
 };
 for(const c of fixture.cases){
  const i=materializePartial(fixture,c),annual=i.question.layer==="Y";
  add("E142:"+c.id,"E142",i,annual?criteria.manualAnnual[c.id]:null,annual,true);
 }
 for(const r of old.runs.filter(r=>criteria.oldIds.includes(r.id)))add("E138:"+r.id,"E138",r.inputs,null,true);
 for(const base of criteria.priorProbes.bases)for(const edit of criteria.priorProbes.edits){
  add("prior:"+base+":"+edit,"prior",priorCase(fixture,base,edit),expectedPrior(base,edit),true);
 }
 const by=id=>all.find(x=>x.id===id);
 const oldBoundary={...fixture.oldBoundary,question:{goal:"exam",role:"life",layer:"Y",period:"Y1"}};
 check("E139 original impossible logical boundary",unifiedAnswer(oldBoundary,book).items.length===0&&verifyUnified(oldBoundary,unifiedAnswer(oldBoundary,book),criteria).pass);
 const positiveCases=all.filter(r=>positive(r.a).length).length,nonempty=all.filter(r=>r.a.items.length).length;
 const seen=new Set(),samples=[];
 for(const r of all)for(const c of r.a.items)if(!seen.has(c.id)){seen.add(c.id);samples.push({...r,item:c});}
 const mutations=[],attack=(category,id,field,actual,expected,checkV,base)=>{mutations.push({category,id,field,actualChanged:!eq(actual,expected),detected:!checkV.pass,...(base?{idOnlyDetected:!base.idonly,metadataOnlyDetected:!base.metadata}:{})});check(category+":"+id+":"+field,!eq(actual,expected)&&!checkV.pass,{errors:checkV.errors??checkV.bad})};
 // Each mutation reaches the actual answer path. The audit criteria are independent of the implementation table.
 for(const s of samples){
  for(const field of ["meaning","source","scope","strength","limit"]){
   const b=copy(book);b.claims[s.item.id][field]="WRONG:"+field;
   const a=unifiedAnswer(s.input,b),actual=a.items.find(x=>itemKey(x)===itemKey(s.item));
   attack("execution_table",s.item.id,field,actual,s.item,verifyUnified(s.input,a,criteria),baselineCheck(a,s.a));
   const c=copy(criteria);c.claims[s.item.id][field]="WRONG:"+field;
   attack("audit_criterion",s.item.id,field,c.claims[s.item.id][field],criteria.claims[s.item.id][field],verifyUnified(s.input,s.a,c));
  }
  const c=copy(criteria);c.claims[s.item.id].requires=c.claims[s.item.id].requires.slice(1);
  attack("audit_criterion",s.item.id,"requires",c.claims[s.item.id].requires,criteria.claims[s.item.id].requires,verifyUnified(s.input,s.a,c));
  const edits={
   missing_support:x=>({...x,evidence:x.evidence.slice(1)}),
   foreign_chart:x=>({...x,evidence:x.evidence.map((r,i)=>i? r:{...r,chart:"B"})}),
   wrong_fact_period:x=>({...x,factPeriod:"wrong"}),
   wrong_apply_period:x=>({...x,appliesPeriod:"wrong"}),
   wrong_source_anchor:x=>({...x,sourceAnchor:{...x.sourceAnchor,chart:"B"}}),
   wrong_target_anchor:x=>({...x,targetAnchor:{...x.targetAnchor,root:(x.targetAnchor.root+1)%12}}),
   missing_year_proof:x=>cloneWithout(x,"yearProof"),
   wrong_year_proof:x=>({...x,yearProof:[...x.yearProof,{chart:"B",from:x.factPeriod,to:x.appliesPeriod,delta:1,value:"T",source:"forged"}]}),
   extra_conditions:x=>({...x,conditions:{v:"T",unverified:true}})
  };
  for(const [field,fn] of Object.entries(edits)){
   const a=copy(s.a);a.items=a.items.map(x=>itemKey(x)===itemKey(s.item)?fn(x):x);
   const c=a.items.find(x=>x.id===s.item.id);
   attack("final_item",s.item.id,field,c,s.item,verifyUnified(s.input,a,criteria),baselineCheck(a,s.a));
  }
  const a=copy(s.a);a.items=a.items.filter(x=>itemKey(x)!==itemKey(s.item));attack("final_item",s.item.id,"delete",a.items,s.a.items,verifyUnified(s.input,a,criteria),baselineCheck(a,s.a));
 }
 const nativeMutations=[];
 for(const s of nativeRuns)for(const [j,c] of s.part.claims.entries())for(const field of ["meaning","source","scope","limit","evidence"]){
  const a=copy(s.part),x=a.claims[j];x[field]=field==="evidence"?x.evidence.slice(0,1):"WRONG:"+field;
  const v=verifyNativePartial(s.input,a,criteria);
  nativeMutations.push({id:s.id,claim:c.id,field,actualChanged:!eq(x,c),detected:!v.pass});
  check("native mutate "+s.id+":"+j+":"+field,!eq(x,c)&&!v.pass,v.bad);
 }
 const control=[];
 for(const s of samples){
  const a=copy(s.a);a.items=a.items.map(x=>itemKey(x)===itemKey(s.item)?{...x,evidence:x.evidence.concat(x.evidence)}:x);
  const v=verifyUnified(s.input,a,criteria);
  check("harmless repeated evidence "+s.item.id,v.pass,v.errors);control.push({id:s.item.id,type:"repeat",pass:v.pass});
  const alias=criteria.aliases[s.item.id]?.[1];
  if(alias){const b=copy(s.a);b.items=b.items.map(x=>itemKey(x)===itemKey(s.item)?{...x,meaning:alias}:x);const v=verifyUnified(s.input,b,criteria);check("approved alias "+s.item.id,v.pass,v.errors);control.push({id:s.item.id,type:"alias",pass:v.pass})}
 }
 const ck=by("E142:wen_zi"),multi=by("E142:zi_weak"),partial=by("E142:mao_annual_ke_wen");
 const top=[];
 for(const field of ["gate","stop","next","globalConclusion","conditions"]){
  const a=copy(ck.a);a[field]=field==="next"?["wrong"]:"WRONG";
  const v=verifyUnified(ck.input,a,criteria);top.push({field,detected:!v.pass});check("top-level "+field,!v.pass,v.errors);
 }
 const a=copy(multi.a);a.items=a.items.map(x=>x.id==="TL_WEAK"?{...x,meaning:"guaranteed success"}:x);
 const selective=verifyUnified(multi.input,a,criteria);check("one wrong item does not reject independent reason",!selective.pass&&eq(selective.accepted.map(x=>x.id),["TL_GENERAL"])&&selective.rejected.length===1);
 const badBook=copy(book);badBook.claims.TL_WEAK.meaning="guaranteed success";
 const consumer=auditedUnified(multi.input,badBook,criteria);check("consumer only emits verified independent reason",!consumer.audit.pass&&eq(ids(consumer.answer),["TL_GENERAL"])&&consumer.answer.stop==="audit_failed"&&eq(consumer.answer.next,["review_rejected_claims"]));
 const dupe=copy(ck.a);dupe.items.push(copy(dupe.items[0]));check("duplicate item rejected",!verifyUnified(ck.input,dupe,criteria).pass);
 const probes=[];
 const probe=(id,input,expected)=>{
  const a=unifiedAnswer(input,book),v=verifyUnified(input,a,criteria);
  check("raw "+id,v.pass&&eq(ids(a),sort(expected)),{actual:ids(a),expected,errors:v.errors});
  probes.push({id,input,answer:a,expected});
 };
 for(const mode of ["drop","foreign","wrong_layer","wrong_period","contradiction","restore","wrong_role","repeat","unrelated"]){
  const i=copy(ck.input);
  if(mode==="drop")i.rows=i.rows.filter(r=>r.name!=="文昌化科");
  if(mode==="foreign")i.rows=i.rows.map(r=>r.name==="文昌化科"?{...r,chart:"B"}:r);
  if(mode==="wrong_layer")i.rows=i.rows.map(r=>r.name==="文昌化科"?{...r,layer:"D"}:r);
  if(mode==="wrong_period")i.rows=i.rows.map(r=>r.name==="文昌化科"?{...r,period:"Y9"}:r);
  if(mode==="contradiction")i.rows.push({...i.rows.find(r=>r.name==="文昌化科"),value:"F",source:"explicit contrary evidence"});
  if(mode==="wrong_role")i.question.role="finance";
  if(mode==="repeat")i.rows.push(...copy(i.rows));
  if(mode==="unrelated")i.rows.push({chart:i.chart,layer:"P",period:"fixed",name:"天喜",site:1,value:"T",source:"irrelevant control"});
  probe("ck_"+mode,i,["restore","repeat","unrelated"].includes(mode)?["C_K"]:[]);
 }
 const p=copy(partial.input);p.rows=p.rows.filter(r=>r.name!=="天梁化科");
 probe("independent Y_L and Y_CL survive Ke withdrawal",p,["Y_L","Y_CL"]);probe("independent restore",partial.input,["Y_L","Y_CL","TL_LAYER"]);
 const before=by("prior:annualChYin:direct"),after=by("prior:annualChYin:none"),restored=by("prior:annualChYin:restore");
 check("fall prior and link removal not a directional bypass",eq(ids(before.a),["C_K_FACT","WEN_FALL_SCOPE"])&&eq(ids(after.a),["C_K_FACT","YEAR_LINK_PENDING"])&&eq(ids(restored.a),ids(before.a)));
 const legacyDiff=oldComparisons.filter(x=>x.old.includes("C_K")&&x.now.includes("WEN_FALL_SCOPE")).map(x=>x.id);
 const priorDiff=oldComparisons.filter(x=>x.old.includes("C_K_PREP")&&x.now.includes("WEN_FALL_SCOPE")).map(x=>x.id);
 const aggregate=Object.fromEntries([...new Set(mutations.map(x=>x.category))].map(k=>{const a=mutations.filter(x=>x.category===k);return [k,{n:a.length,detected:a.filter(x=>x.detected).length,changed:a.filter(x=>x.actualChanged).length,idOnlyDetected:a.filter(x=>x.idOnlyDetected).length,metadataOnlyDetected:a.filter(x=>x.metadataOnlyDetected).length}]}));
 return {experiment:"E143",input_commit:criteria.input_commit,summary:{cases:all.length,groups:Object.fromEntries(["E142","E138","prior"].map(k=>[k,all.filter(x=>x.group===k).length])),nonempty,positiveCases,items:all.reduce((n,x)=>n+x.a.items.length,0),textUnresolved:all.filter(x=>x.a.stop==="text_unresolved").length,yearLinkPending:all.filter(x=>x.a.items.some(y=>y.id==="YEAR_LINK_PENDING")).length,contextConflict:all.filter(x=>x.a.gate==="C").length,localConflict:all.filter(x=>x.a.next.includes("resolve_conflicting_evidence")).length,oldComparisons:oldComparisons.length,oldAuditPassed:oldComparisons.filter(x=>x.oldAudit).length,nativeActualItems:nativeRuns.reduce((n,x)=>n+x.part.claims.length,0),nativeMutations:nativeMutations.length,nativeDetected:nativeMutations.filter(x=>x.detected).length,mutation:aggregate,controls:control.length,controlsPassed:control.filter(x=>x.pass).length,checks:checks.length,passed:checks.filter(x=>x.pass).length,baselines,legacyDiff,priorDiff},runs,oldComparisons,mutations,nativeMutations,control,top,selective:{accepted:selective.accepted.map(c=>c.id),rejected:selective.rejected,consumer},probes,checks,decision:"keep source-scoped common facts and both readings; no directional Wen Chang Ke claim from fall source in same or next year; direct simple computation and separate audit; no old result rewrite"};
}
