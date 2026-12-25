import {financeAcross,verifyFinance} from './finance_across.mjs';
import {openCompatibility} from './carrier_compatibility_e149.mjs';
const cp=x=>JSON.parse(JSON.stringify(x));
const endpoint=(layer,period)=>({layer,period});
// Invoke E147 on original input; no archived answer or interpretation crosses into carrier solving.
export function financeCarrierInput(raw,financeTable,request){
 const input=cp(raw),table=cp(financeTable),finance=financeAcross(input,table),audit=verifyFinance(input,finance,table);
 if(!audit.pass)throw Error("E147 fact extraction failed:"+JSON.stringify(audit));
 const stages=finance.stages,anchors=Object.values(stages).map(s=>cp(s.anchor));
 const rows=Object.values(stages).flatMap(s=>s.mark.proof.filter(r=>r.chart===input.chart&&r.layer===s.layer&&r.period===s.period&&typeof r.name==="string"&&r.name.endsWith("化忌")).map(r=>({chart:r.chart,layer:r.layer,period:r.period,kind:"忌",carrier:r.name.slice(0,-2),value:r.value,source:r.source})));
 const requirements=request.map(q=>{const a=stages[q.layer]?.anchor;return {kind:q.kind,carrier:q.carrier,value:q.value??"T",source:"explicit caller predicate",binding:a?{chart:a.chart,layer:q.layer,period:q.period??a.period,source:a.source}:null};});
 // Translate ALL raw flat time links; do not use the old filtered time.rows as the new input.
 const links=(input.timeLinks??[]).map(r=>({chart:r.chart,kind:r.kind,from:endpoint(r.fromLayer,r.from),to:endpoint(r.toLayer,r.to),value:r.value,source:r.source}));
 const d=stages.D?.anchor,y=stages.Y?.anchor,relation=d&&y?{kind:"contains",from:endpoint(d.layer,d.period),to:endpoint(y.layer,y.period)}:null;
 return {input:cp({chart:input.chart,anchors,rows,requirements,links,relation}),facts:{marks:Object.fromEntries(Object.entries(stages).map(([k,s])=>[k,{state:s.mark.state,carrier:s.mark.carrier,site:s.mark.site,scope:s.mark.scope,proof:s.mark.proof}])),time:finance.time,audit}};
}
export function auditFinanceCarriers(raw,financeTable,carrierTable,request){
 const prepared=financeCarrierInput(raw,financeTable,request),s=openCompatibility(prepared.input,carrierTable);
 return {...prepared,consumed:s.consume(s.answer)};
}
