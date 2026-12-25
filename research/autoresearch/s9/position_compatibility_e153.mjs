import {comparePosition} from './position_reference_e153.mjs';
import {openCompatibility} from './carrier_compatibility_e149.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),R=Array.from({length:12},(_,i)=>i),K=["禄","权","科","忌"],L=["N","D","Y"],src=x=>typeof x==="string"&&!!x.trim(),site=x=>R.includes(x),unique=x=>x.filter((r,k)=>!x.slice(0,k).some(s=>equal(s,r)));
const frozen=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(frozen);Object.freeze(x);}return x;};
const conjunction=xs=>xs.includes("C")?"C":xs.includes("F")?"F":xs.includes("U")?"U":"T";
const matches=(r,a)=>r.chart===a.chart&&r.layer===a.layer&&r.period===a.period;
function physicalRows(i,name){return unique((i.physical??[]).filter(r=>r.chart===i.chart&&r.layer==="P"&&r.period==="fixed"&&r.name===name&&site(r.site)&&src(r.source)&&["T","F"].includes(r.value)));}
function localRows(i){return unique(i.rows.filter(r=>r.chart===i.chart&&L.includes(r.layer)&&src(r.period)&&src(r.source)&&src(r.carrier)&&K.includes(r.kind)&&["T","F"].includes(r.value)&&i.anchors.some(a=>matches(r,a))&&(site(r.site)&&r.extent!=="period"||r.extent==="period"&&(r.site===undefined||r.site===null))));}
const bare=r=>({chart:r.chart,layer:r.layer,period:r.period,kind:r.kind,carrier:r.carrier,value:r.value,source:r.source});
// A local positive asserts existence somewhere; a local negative does NOT negate the carrier for the period.
// Exhaustion of all 12 explicit negatives is the only automatic local->period negative projection.
// Keep the actual witnesses outside the legacy bare-table contract.
export function projectCarrier(i){
 const local=localRows(i),rows=[],projection=[];
 for(const r of local.filter(r=>r.value==="T"||r.extent==="period")){
  const x=bare(r);rows.push(x);projection.push({predicate:x,reason:r.extent==="period"?"explicit period predicate":"local existence assertion",witnesses:[r]});
 }
 const groups=unique(local.filter(r=>r.extent!=="period"&&r.value==="F").map(r=>({chart:r.chart,layer:r.layer,period:r.period,kind:r.kind,carrier:r.carrier})));
 for(const g of groups){
  const ws=local.filter(r=>matches(r,g)&&r.kind===g.kind&&r.carrier===g.carrier&&r.value==="F"&&r.extent!=="period");
  if(R.every(s=>ws.some(r=>r.site===s))){const x={...g,value:"F",source:"explicit exhaustive local negative witness"};rows.push(x);projection.push({predicate:x,reason:"all 12 physical sites explicitly excluded",witnesses:ws});}
 }
 return {input:{chart:i.chart,anchors:i.anchors,requirements:i.requirements,rows:unique(rows),links:i.links??[],relation:i.relation??null},local,projection};
}
function localFact(i,r,tableFact,local,permission){
 const a=r.binding,ps=physicalRows(i,r.carrier),positive=R.filter(s=>ps.some(x=>x.site===s&&x.value==="T")),possible=R.filter(s=>ps.every(x=>(x.site===s)===(x.value==="T")));
 const known=positive.length===1&&possible.length===1?positive[0]:null;
 const own=local.filter(x=>a&&matches(x,a)&&x.kind===r.kind&&x.carrier===r.carrier),pos=own.filter(x=>x.value==="T"&&site(x.site)),neg=own.filter(x=>x.value==="F"&&site(x.site)),periodNegative=own.some(x=>x.extent==="period"&&x.value==="F")||R.every(s=>neg.some(x=>x.site===s));
 const markPossible=possible.filter(s=>pos.every(x=>x.site===s)&&!neg.some(x=>x.site===s)&&!periodNegative);
 const stems=tableFact?.contextStems??[],eligible=tableFact?.compatibleStems??[],tableState=!tableFact?"U":!stems.length?"C":stems.every(x=>eligible.includes(x))?"T":stems.every(x=>!eligible.includes(x))?"F":"U",actualPositive=known!==null&&pos.some(x=>x.site===known),localConflict=possible.length===0||pos.length>0&&markPossible.length===0||tableState==="T"&&markPossible.length===0;
 let state=tableState==="C"||localConflict?"C":tableState==="F"?"F":periodNegative?"F":known!==null&&neg.some(x=>x.site===known)?"F":known===null?"U":tableState==="T"&&(permission==="table"||actualPositive)?"T":"U";
 // A negative requirement belongs to the unchanged bare-period contract, not this local positive query interface.
 if(!tableFact||r.value!==undefined&&r.value!=="T")state="U";
 return {index:tableFact?.index??null,binding:a,kind:r.kind,carrier:r.carrier,state,tableState,bareState:tableFact?.state??"U",physical:{state:!possible.length?"C":known!==null?"T":"U",knownSite:known,candidates:possible,rows:ps},positionCandidates:markPossible,observed:actualPositive&&state==="T",basis:state==="T"?actualPositive?"observed":"table_and_physical":"unresolved",localRows:own,periodNegative,quantifier:periodNegative?own.some(x=>x.extent==="period"&&x.value==="F")?"explicit period":"all 12 positions excluded":"local only"};
}
export function solvePositionCompatibility(i,t,permission="table"){
 if(!["observed","table"].includes(permission))throw Error("invalid permission");
 const p=projectCarrier(i),s=openCompatibility(p.input,t),c=s.consume(s.answer);
 if(!c.audit.pass)throw Error("bare carrier audit failed");
 const table=c.answer,facts=i.requirements.map((r,k)=>localFact(i,r,table.groups.flatMap(g=>g.facts).find(f=>f.index===k),p.local,permission));
 const positionState=facts.length?conjunction(facts.map(f=>f.state)):"U",joint=positionState!=="T"?positionState:table.relation.state==="not_requested"?"T":table.relation.state;
 return {...cp(table),tableCompatibility:table.compatibility,tableJointContext:table.jointContext,tableRetained:table.retained,positionState,positionFacts:facts,retained:facts.filter(f=>f.state==="T").map(f=>f.index),jointContext:joint,localEvidence:p.local,projection:p.projection,permission,stop:positionState==="C"?"resolve_local_conflict":positionState!=="T"?"local_fact_unresolved":joint!=="T"?"relation_unresolved":"position_and_period_facts_only"};
}
export function openPositionCompatibility(input,t,permission="table"){
 const a=frozen(cp({input,t,permission})),calc=()=>solvePositionCompatibility(a.input,a.t,a.permission),answer=calc();
 const consume=x=>{try{const b=cp(x),same=equal(b,calc()),direct=same&&comparePosition(a.input,b,a.permission).pass,pass=same&&direct;return {audit:{pass,errors:pass?[]:[same?"independent position reference mismatch":"position/period answer mismatch"]},answer:pass?frozen(b):null};}catch(e){return {audit:{pass:false,errors:[String(e)]},answer:null};}};
 return {answer,consume};
}
