import {localReference,repairReference,geometry,geometryCore,context,scoped,consistency,reasons,dependencies,key,maps} from './conflict_reference_e158.mjs';
import {openCheckedExam} from './exam_e152_checked.mjs';
import {natalExam} from './exam_e152.mjs';
import {referenceNatal} from './score_e152.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),sort=x=>x.slice().sort(),ids=a=>sort(a.claims.map(c=>c.id)),same=(a,b)=>key(a)===key(b),freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const mod=n=>(n+12)%12,valid=x=>typeof x==="string"&&!!x.trim(),major="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" ");
function oldAnswer(i,m,p,t,b,c){const s=openCheckedExam(i,m,t,p,b,c),v=s.consume(s.answer);if(!v.audit.pass)throw Error("old consumer "+JSON.stringify(v.audit));return s.answer.answer;}
const oldState=a=>({...Object.fromEntries(reasons.map(k=>[k,a.claims.some(c=>c.id===k)?"T":"U"])),CARRIER:a.carrier?.state??(a.gate==="C"?"C":"U"),HOUR_COMPAT:a.physical?.hours.length?"T":a.physical?"C":"U",CONTEXT:a.gate==="OK"?"T":a.gate==="C"?"C":"U"});
// Second enumeration: actual formula-path solver, not the E047 slot filter. Verify all possible
// single deletion choices, including rejected ones, rather than only verifying positive options.
function actualRepairVerify(i,m,p,t,b,c,r,receipts){
 const errors=[],rows=scoped(i),units=[],grouped=new Set(),rejected=[],rowsByKey=Object.fromEntries(rows.map(x=>[key(x),x]));
 if(r.mode==="bundle")for(const q of receipts??[]){
  const ks=Array.isArray(q?.rows)?q.rows.map(key):[],xs=ks.map(k=>rowsByKey[k]);
  const first=xs[0],legal=valid(q?.id)&&valid(q?.source)&&ks.length>=2&&new Set(ks).size===ks.length&&!!first&&xs.every(x=>x&&x.chart===i.chart&&x.source===q.source&&x.layer===first.layer&&x.period===first.period)&&ks.every(k=>!grouped.has(k));
  if(!legal){rejected.push(q?.id??null);continue;}ks.forEach(k=>grouped.add(k));units.push({id:"receipt:"+q.id,rows:xs});
 }
 for(const x of rows)if(!grouped.has(key(x)))units.push({id:"row:"+key(x),rows:[x]});
 if(units.length!==r.units||!same(rejected,r.rejected))errors.push({units:"different grouping",unitsActual:units.length,unitsReference:r.units});
 if(!r.trigger)return errors;
 const actual=[];
 for(const unit of units){
  const ks=new Set(unit.rows.map(key)),q={...i,rows:i.rows.filter(x=>!ks.has(key(x)))},a=natalExam(q,m,t);
  if(a.gate!=="OK"||!a.physical?.hours.length||a.carrier?.state==="C")continue;
  const nr=scoped(q).filter(x=>x.layer==="P"&&x.name==="禄存"),root=q.anchors.natal.root,op=mod(root+6),sites=Array.from({length:12},(_,j)=>j).filter(s=>nr.every(x=>(s===x.site)===(x.value==="T")));
  if(!sites.length||sites.every(s=>s===root||s===op)&&!(sites.length===1&&sites[0]===6))continue;
  actual.push(unit.id);const expected=r.options.find(o=>o.unit===unit.id);
  if(!expected){errors.push({unit:unit.id,reason:"missing feasible actual option"});continue;}
  const check=oldAnswer(q,m,p,t,b,c);
  if(!same(sort(expected.supported),ids(check)))errors.push({unit:unit.id,expected:expected.supported,actual:ids(check),gate:check.gate,carrier:check.carrier?.state});
 }
 if(!same(sort(actual),sort(r.options.map(o=>o.unit))))errors.push({reason:"feasible unit set differs",actual,expected:r.options.map(o=>o.unit)});
 return errors;
}
function directConflicts(rows){const out=[];for(let j=0;j<rows.length;j++)for(let k=j+1;k<rows.length;k++){const a=rows[j],b=rows[k];if(a.layer!==b.layer||a.period!==b.period||a.name!==b.name)continue;if(a.value!==b.value&&a.site===b.site||a.value==="T"&&b.value==="T"&&a.site!==b.site)out.push({kind:a.site===b.site?"same_site_positive_negative":"two_positive_sites",rows:[a,b]});}return out;}
function calculate(i,m,p,t,b,c,receipts){
 const old=oldAnswer(i,m,p,t,b,c),rows=scoped(i),g=geometry(rows,p),loc=localReference(i,m,p,t),errors=[],local={};
 if(loc.applicable)for(const id of reasons){
  const v=loc.items[id],a=natalExam({...i,rows:v.rows},m,t),direct=a.claims.some(x=>x.id===id),ref=referenceNatal({...i,rows:v.rows},m,p).ids.includes(id);
  if(direct!==(v.state==="T")||ref!==direct)errors.push({id,state:v.state,direct,ref});
  local[id]={...v,independentSubsetClaim:direct,admissibleForCurrentChart:old.gate==="OK"&&g.length>0&&old.claims.some(x=>x.id===id),factLayer:"N",factPeriod:i.anchors.natal.period,appliesLayer:"N",appliesPeriod:i.question.period,chart:i.chart};
 }
 const repairs=loc.applicable?{row:repairReference(i,m,p,t,receipts,"row"),bundle:repairReference(i,m,p,t,receipts,"bundle")}:null;
 if(repairs)for(const r of Object.values(repairs))errors.push(...actualRepairVerify(i,m,p,t,b,c,r,receipts));
 if(g.length===0&&old.gate!=="C")errors.push({global:"zero layout not rejected"});
 if(loc.applicable&&old.gate==="OK"&&!same(sort(old.claims.map(c=>c.id)),sort(Object.keys(local).filter(k=>local[k].admissibleForCurrentChart))))errors.push({local:"old positive not retained"});
 const usable=g.length&&old.gate==="OK"?old.claims:[],carrier=old.carrier?{evaluation:"evaluated",state:old.carrier.state,evidence:old.carrier}:{evaluation:"blocked",state:"B",evidence:null};
 const hourEvaluation=old.physical?{evaluation:"evaluated",state:old.physical.hours.length?"T":"C"}:{evaluation:"blocked",state:"B"};
 const output={chart:i.chart,permission:m,hourEvaluation,global:{gate:old.gate,layoutState:g.length?"consistent":"C",candidateCount:g.length,candidates:g,conflictCore:g.length?[]:geometryCore(i,p),constraints:rows.filter(r=>r.layer==="P"&&major.includes(r.name)),directConflicts:directConflicts(rows),hourCandidates:loc.hours,layoutGatePass:old.gate==="OK"&&g.length>0,allCheckedDomainsConsistent:consistency(i,m,p,t).valid},carrier,localCarrier:loc.localCarrier,local,usableClaims:usable,conditionalReasons:Object.keys(local).filter(k=>local[k].state==="T"),repairs,globalConclusion:"U",old:{gate:old.gate,carrier:old.carrier?.state??null,claims:old.claims,states:oldState(old)},errors};
 return output;
}
export function openConflict(raw,m,p,t,b,c,receipts=[]){
 const i=freeze(cp(raw)),r=freeze(cp(receipts)),calc=()=>calculate(i,m,p,t,b,c,r),answer=calc();
 const consume=a=>{try{const z=cp(a),ok=equal(z,calc())&&!z.errors.length&&z.globalConclusion==="U"&&(z.global.layoutState!=="C"||z.usableClaims.length===0)&&(!z.carrier.evidence?z.carrier.state==="B":z.carrier.evaluation==="evaluated");return {audit:{pass:ok},answer:ok?freeze(z):null};}catch(e){return {audit:{pass:false,error:String(e)},answer:null};}};
 return {answer,consume};
}
export function summarize(a){return {gate:a.global.gate,layout:a.global.candidateCount,carrier:a.carrier.state,hourEvaluation:a.hourEvaluation.state,localCarrier:a.localCarrier?.state??null,local:Object.fromEntries(Object.entries(a.local).map(([k,v])=>[k,v.state])),conditional:a.conditionalReasons,usable:ids({claims:a.usableClaims}),repairs:a.repairs?Object.fromEntries(Object.entries(a.repairs).map(([k,v])=>[k,{classification:v.classification,options:v.options.length,certain:v.certain,possible:v.possible,rejected:v.rejected}])):null};}
function run(i,m,data,receipts=[]){const {p,t,b,c}=data,s=openConflict(i,m,p,t,b,c,receipts),v=s.consume(s.answer);return {audit:v.audit.pass,answer:s.answer};}
const row=(i,name,site,layer="P",value="T",source="E158 scoped observation")=>({chart:i.chart,name,site,layer,period:layer==="P"?"fixed":i.anchors.natal.period,value,source});
const sparse=(i,rows)=>({...cp(i),rows:cp(rows)});
function expected56(name){return {TL_GENERAL:name==="天梁"?"C":"T",FORM_WITNESS:["天梁","太阳"].includes(name)?"C":"T",TL_FORM:["天梁","太阳","天同","天机","太阴"].includes(name)?"C":"T",TL_WEAK:["天梁","太阳","天同","天机","太阴"].includes(name)?"C":"F"};}
export function mainExperiment(data){
 const {p,t,b,c,n}=data,records=[],controls=[],attacks=[],baseline=[];
 for(const base of ["ziForm","wuForm"])for(const m of ["observed","derived"]){
  const full=n.bases[base],orig=run(full,m,data),oldIds=ids({claims:orig.answer.usableClaims}),root=full.anchors.natal.root;
  baseline.push({base,m,input:full,answer:orig.answer,audit:orig.audit});
  for(const r of full.rows.filter(x=>x.layer==="P"&&major.includes(x.name))){
   const neg={...r,value:"F",source:"management same-site counterproof"},i={...cp(full),rows:[...cp(full.rows),neg]},z=run(i,m,data),restore=run(full,m,data),a=z.answer,exp=expected56(r.name),states=Object.fromEntries(Object.entries(a.local).map(([k,v])=>[k,v.state]));
   const naiveDirectWouldAdopt=a.conditionalReasons.length>0,wholeGate=a.global.layoutState==="C"&&a.usableClaims.length===0&&a.old.carrier===null&&a.carrier.state==="B",independentLocal=same(states,exp),repair=a.repairs.row.options.length===1&&same(a.repairs.row.options[0].removed,[neg]),restorePass=restore.audit&&same(ids({claims:restore.answer.usableClaims}),oldIds),counterproofPreserved=a.global.directConflicts.some(c=>c.rows.some(x=>same(x,neg))&&c.rows.some(x=>same(x,r)))&&a.global.constraints.some(x=>same(x,neg))&&a.global.constraints.some(x=>same(x,r))&&geometry(a.global.conflictCore,p).length===0&&a.global.conflictCore.every((_,j)=>geometry(a.global.conflictCore.filter((_,k)=>j!==k),p).length>0);
   records.push({base,permission:m,star:r.name,input:i,oldBaseline:oldIds,answer:a,expected:exp,naiveDirectWouldAdopt,checks:{audit:z.audit,wholeGate,independentLocal,repair,restore:restorePass,counterproofPreserved},pass:z.audit&&wholeGate&&independentLocal&&repair&&restorePass&&counterproofPreserved});
  }
  const get=n=>full.rows.find(r=>r.name===n),sun=get("太阳"),tl=get("天梁"),ke=get("天梁化科"),ch=get("文昌"),qu=get("文曲"),zhi=get("紫微");
  const add=(id,i,test,receipts=[])=>{const z=run(i,m,data,receipts),a=z.answer;controls.push({base,permission:m,id,input:i,receipts,answer:a,pass:z.audit&&test(a),audit:z.audit});return a;};
  add("same-site mark counterproof",{...cp(full),rows:[...cp(full.rows),{...ke,value:"F",source:"counterproof mark"}]},a=>a.global.candidateCount===1&&a.carrier.state==="C"&&a.local.TL_GENERAL.state==="C"&&a.local.FORM_WITNESS.state==="T"&&a.usableClaims.some(x=>x.id==="FORM_WITNESS")&&!a.usableClaims.some(x=>x.id==="TL_GENERAL"));
  add("negative mark only",{...cp(full),rows:full.rows.filter(r=>r.name!=="天梁化科").concat({...ke,value:"F"})},a=>a.carrier.state==="F"&&a.local.TL_GENERAL.state==="F"&&a.local.FORM_WITNESS.state==="T");
  add("wrong carrier positive",{...cp(full),rows:full.rows.filter(r=>r.name!=="天梁化科").concat({...ke,name:"太阳化科"})},a=>a.carrier.state==="C"&&a.local.TL_GENERAL.state==="C"&&a.local.FORM_WITNESS.state==="T");
  add("other-site mark negative",{...cp(full),rows:full.rows.concat({...ke,site:mod(ke.site+1),value:"F"})},a=>same(ids({claims:a.usableClaims}),oldIds)&&a.localCarrier.state==="T");
  add("major negative only",{...cp(full),rows:full.rows.filter(r=>r.name!=="太阳").concat({...sun,value:"F",source:"negative only"})},a=>a.global.layoutState==="C"&&a.carrier.state==="B"&&a.local.TL_GENERAL.state==="T"&&a.local.FORM_WITNESS.negative.some(r=>r.name==="太阳"&&r.value==="F")&&a.usableClaims.length===0);
  add("hour contradiction",{...cp(full),rows:full.rows.concat({...ch,value:"F",source:"hour contradiction"})},a=>a.global.candidateCount===1&&a.global.hourCandidates.length===0&&a.carrier.state==="T"&&a.local.TL_GENERAL.state==="T"&&a.local.FORM_WITNESS.state==="C"&&ids({claims:a.usableClaims}).includes("TL_GENERAL"));
  const hourBoth=cp(full);hourBoth.rows=hourBoth.rows.filter(r=>r.name!=="文曲").concat({...qu,site:mod(qu.site+1)});add("two stars incompatible hours",hourBoth,a=>a.global.hourCandidates.length===0&&a.local.TL_GENERAL.state==="T"&&a.local.TL_FORM.state==="C");
  for(const [id,r] of [["wrong chart",{...sun,chart:"foreign",value:"F"}],["wrong fixed period",{...sun,period:"P2",value:"F"}],["wrong mark period",{...ke,period:"N2",value:"F"}],["missing source",{...sun,source:"",value:"F"}]])add(id,{...cp(full),rows:full.rows.concat(r)},a=>same(ids({claims:a.usableClaims}),oldIds)&&a.global.candidateCount===1&&a.local.TL_GENERAL.state==="T");
  const conflict={...sun,value:"F",source:"repeat same observation"},one={...cp(full),rows:full.rows.concat(conflict)},duplicate={...cp(full),rows:full.rows.concat(conflict,cp(conflict)).reverse()};
  const a1=add("single conflict for order",one,a=>a.carrier.state==="B"&&a.repairs.row.options.length===1),a2=add("duplicate and reverse",duplicate,a=>same(summarize(a),summarize(a1))&&same(a.local,a1.local)&&same(a.repairs,a1.repairs));
  const f1={...sun,value:"F",source:"synthetic exact receipt"},f2={...zhi,value:"F",source:"synthetic exact receipt"},twice={...cp(full),rows:full.rows.concat(f1,f2)};
  add("two contradictions no receipt",twice,a=>a.repairs.row.classification==="no_one_unit_repair"&&a.repairs.bundle.classification==="no_one_unit_repair"&&a.repairs.row.certain.length===0&&a.repairs.bundle.certain.length===0&&a.usableClaims.length===0);
  const receipt={id:"bundle-A",source:f1.source,rows:[f1,f2]};
  add("two contradictions documented bundle",twice,a=>a.repairs.row.classification==="no_one_unit_repair"&&a.repairs.bundle.classification==="unique_hypothesis"&&same(a.repairs.bundle.options[0].removed.slice().sort((a,b)=>key(a).localeCompare(key(b))),[f1,f2].sort((a,b)=>key(a).localeCompare(key(b))))&&a.repairs.bundle.adopted===false&&a.usableClaims.length===0,[receipt]);
  add("invalid bundle provenance",twice,a=>a.repairs.bundle.rejected.includes("bundle-A")&&a.repairs.bundle.classification==="no_one_unit_repair",[{...receipt,source:"not same source"}]);
  const twoZhi=sparse(full,[zhi,{...zhi,site:mod(zhi.site+1),source:"second independent observation"}]);
  add("two compatible sparse layouts same answer",twoZhi,a=>a.global.layoutState==="C"&&a.repairs.row.classification==="multiple_same_answer"&&a.repairs.row.options.length===2&&a.repairs.row.certain.length===0&&a.usableClaims.length===0);
  const otherSun={...sun,site:mod(sun.site+1),source:"other valid sparse layout"},mixed=sparse(full,[tl,otherSun,ke]);
  add("two compatible sparse layouts different answers",mixed,a=>a.global.layoutState==="C"&&a.repairs.row.classification==="multiple_different_answers"&&a.repairs.row.options.some(o=>o.supported.includes("TL_GENERAL"))&&a.repairs.row.options.some(o=>!o.supported.includes("TL_GENERAL"))&&!a.repairs.row.certain.includes("TL_GENERAL")&&a.usableClaims.length===0);
  const hourSparse={...cp(full),rows:full.rows.filter(r=>!["文昌","文曲"].includes(r.name))},sameHours={...cp(hourSparse),rows:hourSparse.rows.concat(ch,{...ch,site:mod(ch.site-2),source:"second compatible local hour option"})};
  add("multiple hour repairs same positive reasons",sameHours,a=>a.global.candidateCount===1&&a.global.hourCandidates.length===0&&a.repairs.row.classification==="multiple_same_answer"&&a.repairs.row.options.length===2&&a.repairs.row.certain.includes("TL_GENERAL")&&a.repairs.row.certain.includes("FORM_WITNESS")&&a.usableClaims.some(x=>x.id==="TL_GENERAL")&&!a.usableClaims.some(x=>x.id==="FORM_WITNESS")&&!a.repairs.row.adopted);
  const diffHours={...cp(hourSparse),rows:hourSparse.rows.concat(ch,{...ch,site:mod(ch.site+1),source:"other hour, outside domain"})};
  add("multiple hour repairs different conditional reasons",diffHours,a=>a.global.hourCandidates.length===0&&a.repairs.row.classification==="multiple_different_answers"&&a.repairs.row.options.length===2&&a.repairs.row.certain.includes("TL_GENERAL")&&!a.repairs.row.certain.includes("FORM_WITNESS")&&a.repairs.row.possible.includes("FORM_WITNESS")&&!a.repairs.row.adopted);
  add("many layouts no observations",sparse(full,[]),a=>a.global.candidateCount===12&&a.usableClaims.length===0&&a.local.TL_GENERAL.state==="U");
  const s=openConflict(one,m,p,t,b,c);
  for(const [id,mut] of [["promote local reason",a=>a.usableClaims=orig.answer.usableClaims],["fake carrier C",a=>a.carrier.state="C"],["adopt diagnostic",a=>a.repairs.row.adopted=true],["erase local counterproof",a=>a.local.FORM_WITNESS.negative=[]],["assert exam result",a=>a.globalConclusion="T"]]){
   const q=cp(s.answer);mut(q);attacks.push({base,permission:m,id,pass:!s.consume(q).audit.pass});
  }
 }
 const counts={oldRefusal:records.filter(x=>x.answer.old.gate==="C").length,naiveUnsafe:records.filter(x=>x.naiveDirectWouldAdopt).length,zeroGlobal:records.filter(x=>x.answer.global.candidateCount===0).length,localGeneral:records.filter(x=>x.answer.local.TL_GENERAL.state==="T").length,localForm:records.filter(x=>x.answer.local.FORM_WITNESS.state==="T").length,localRelative:records.filter(x=>x.answer.local.TL_FORM.state==="T").length,blocked:records.filter(x=>x.answer.carrier.state==="B").length,adopted:records.filter(x=>x.answer.usableClaims.length).length};
 return {summary:{records:records.length,passed:records.filter(x=>x.pass).length,controls:controls.length,controlsPassed:controls.filter(x=>x.pass).length,attacks:attacks.length,attacksPassed:attacks.filter(x=>x.pass).length,...counts},baseline,records,controls,attacks};
}
