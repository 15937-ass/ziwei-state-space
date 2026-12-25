import {financeCarrierInput,auditFinanceCarriers} from './finance_carrier_e149.mjs';
import {openCompatibility,directCompatibility} from './carrier_compatibility_e149.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x));
const reverse=x=>Array.isArray(x)?x.map(reverse):x&&typeof x==="object"?Object.fromEntries(Object.entries(x).reverse().map(([k,v])=>[k,reverse(v)])):x;
const sig=a=>({compatibility:a.compatibility,jointContext:a.jointContext,relation:a.relation.state,edgeCount:a.relation.evidence.length,retained:a.retained,unbound:a.unbound,groups:a.groups.map(g=>({scope:g.scope,candidates:g.candidates,facts:g.facts.map(f=>({index:f.index,state:f.state,observed:f.observed}))})),stop:a.stop});
export function scoreE149Live(raw,f125,e100,f){
 const ft={stems:f125.stems,mutagen:f125.mutagen,flow:e100.flowRows,mutagenSource:"E051/初39",flowSource:"E100 CORR-001"},t={version:"E051/初39",stems:f.stems,kinds:f.kinds,rows:f.rows},request=[{layer:"D",kind:"忌",carrier:"文昌"},{layer:"Y",kind:"忌",carrier:"文曲"}],runs=[],checks=[];
 function real(id,edit,req,expectR,expectC,extra=()=>true,transform=null,source=raw){
  const i=cp(source);edit(i);const saved=cp(i),prepared=financeCarrierInput(i,ft,req),j=cp(prepared.input);if(transform)transform(j);const ji=cp(j),tab=cp(t),s=openCompatibility(j,tab),c=s.consume(s.answer),a=s.answer,d=directCompatibility(j,tab);
  const joint=expectC!=="T"?expectC:expectR==="not_requested"||expectR==="T"?"T":expectR;
  const direct=equal(d.groups,a.groups.map(({scope,candidates})=>({scope,candidates})))&&equal(d.unbound,a.unbound)&&d.compatibility===a.compatibility;
  const pass=c.audit.pass&&prepared.facts.audit.pass&&direct&&a.relation.state===expectR&&a.compatibility===expectC&&a.jointContext===joint&&extra(a,prepared.facts)&&equal(saved,i)&&equal(ji,j)&&equal(tab,t);
  runs.push({id,rawInput:i,carrierInput:j,facts:prepared.facts,result:sig(a),direct:d,audit:c.audit,pass});
  checks.push({id,pass});return runs[runs.length-1];
 }
 const noop=()=>{},both=a=>a.retained.length===2&&a.groups.every(g=>g.facts.every(f=>f.observed));
 const base=real("full raw E147 live",noop,request,"T","T",(a,f)=>both(a)&&f.marks.D.site===5&&f.marks.Y.site===9&&f.time.state==="T");
 const withdrawn=real("withdraw relationship",i=>i.timeLinks=[],request,"U","T",(a,f)=>both(a)&&f.time.state==="U");
 const restored=real("restore relationship",i=>i.timeLinks=cp(raw.timeLinks),request,"T","T",both,null,withdrawn.rawInput);
 checks.push({id:"withdrawal restoration returns exact carrier signature",pass:equal(base.result,restored.result)});
 real("wrong period",i=>i.timeLinks[0].to="Y2",request,"U","T",both);
 real("reverse direction",i=>{const l=i.timeLinks[0];[l.from,l.to]=[l.to,l.from];[l.fromLayer,l.toLayer]=[l.toLayer,l.fromLayer];},request,"U","T",both);
 real("foreign chart",i=>i.timeLinks[0].chart="B",request,"U","T",both);
 real("unrelated additional edge",i=>i.timeLinks.push({...cp(i.timeLinks[0]),to:"Y2"}),request,"T","T",a=>both(a)&&a.relation.evidence.length===1);
 real("negative relationship",i=>i.timeLinks[0].value="F",request,"F","T",(a,f)=>both(a)&&f.time.state==="F");
 real("contradict relationship",i=>i.timeLinks.push({...cp(i.timeLinks[0]),value:"F",source:"counterproof"}),request,"C","T",(a,f)=>both(a)&&f.time.state==="C");
 real("reorder raw and extracted objects",i=>{const q=reverse(i);for(const k of Object.keys(i))delete i[k];Object.assign(i,q);},request,"T","T",both,j=>{j.relation=reverse(j.relation);j.links=j.links.map(reverse);});
 real("mistakenly bind decade carrier to annual",noop,[{...request[0],layer:"Y"},request[1]],"U","C",a=>a.retained.includes(1)&&!a.retained.includes(0));
 real("withdraw annual mark observation, retain derived fact",i=>i.overlays=i.overlays.filter(r=>r.name!=="文曲化忌"),request,"T","T",a=>a.retained.length===2&&!a.groups[1].facts[0].observed);
 real("wrong observation period",i=>i.overlays.find(r=>r.name==="文曲化忌").period="Y2",request,"T","T",a=>a.retained.length===2&&!a.groups[1].facts[0].observed);
 real("negative annual mark",i=>{const y=i.overlays.find(r=>r.name==="文曲化忌");i.overlays.push({...cp(y),value:"F",source:"counterproof"});},request,"T","C",a=>a.retained.includes(0)&&!a.retained.includes(1));
 real("wrong annual carrier",i=>i.overlays.find(r=>r.name==="文曲化忌").name="文昌化忌",request,"T","C",a=>a.retained.includes(0)&&!a.retained.includes(1));
 real("wrong layer mark",i=>{const y=i.overlays.find(r=>r.name==="文曲化忌");y.layer="D";y.period="D1";},request,"T","C",a=>!a.retained.includes(0)&&a.retained.includes(1));
 real("wrong physical position stays a separate conflict",i=>i.overlays.find(r=>r.name==="文曲化忌").site=5,request,"T","T",(a,f)=>f.marks.Y.state==="C"&&a.reachability==="U"&&a.event==="U");
 const entry=auditFinanceCarriers(raw,ft,t,request);
 checks.push({id:"exported live entry consumes valid facts",pass:entry.consumed.audit.pass&&entry.consumed.answer?.jointContext==="T"});
 const summary={live:runs.length,livePassed:runs.filter(r=>r.pass).length,checks:checks.length,passed:checks.filter(x=>x.pass).length,sourceGroups:1};
 return {summary,checks,runs};
}
