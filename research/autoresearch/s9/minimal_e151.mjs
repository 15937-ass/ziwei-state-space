import {buildInput,solveCross,openCross} from './cross_period_e151.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x));
const mk=(layer,name,site,release=layer)=>({chart:"A",layer,period:layer+"1",name,site,value:"T",release,source:"synthetic explicit control"});
const extras=[mk("N","文昌化科",5),mk("D","文曲化科",9),mk("N","擎羊",6,"D"),mk("N","陀罗",4,"D")];
// Predeclared constructive sufficient sets relative to disclosed chart and epoch IDs.
// No negative evidence is present in these two positive controls. This proves deletion-minimality, not uniqueness.
const requirements={
 N_CHANG_KE:{table:["stem:N","star:文昌"],observed:["row:N:文昌化科","star:文昌"]},
 D_CHANG_JI:{table:["stem:D","star:文昌"],observed:["row:D:文昌化忌","star:文昌"]},
 D_QU_KE:{table:["stem:D","star:文曲"],observed:["row:D:文曲化科","star:文曲"]},
 SAME_CHANG_CROSS_PERIOD:{table:["stem:N","stem:D","star:文昌"],observed:["row:N:文昌化科","row:D:文昌化忌","star:文昌"]},
 D_OPPOSITE:{table:["stem:D","star:文昌","star:天机","root:D"],observed:["row:D:文昌化忌","star:文昌","star:天机","root:D"]},
 N_CLIP_D_JI:{table:["stem:N","stem:D","star:文昌"],observed:["row:N:擎羊","row:N:陀罗","row:D:文昌化忌","star:文昌"]},
 Y_QU_JI:{table:["stem:Y","star:文曲"],observed:["row:Y:文曲化忌","star:文曲"]},
 Y_FLOW_COLOCATION:{table:["stem:Y","star:文曲"],observed:["row:Y:文曲化忌","row:Y:流昌","star:文曲"]}
};
function restrict(base,keys){const i=cp(base);for(const [l,a] of Object.entries(i.anchors)){if(!keys.includes("stem:"+l))delete a.stem;if(!keys.includes("root:"+l))delete a.root;}i.physical=i.physical.filter(r=>keys.includes("star:"+r.name));i.rows=i.rows.filter(r=>keys.includes("row:"+r.layer+":"+r.name));return i;}
export function scoreMinimal(raw,layouts,f,e100){
 const t={version:"E051/初39",stems:f.stems,kinds:f.kinds,rows:f.rows},flow=e100.flowRows,checks=[],runs=[];
 for(const permission of ["observed","table"]){
 const full=buildInput(raw,"Y",permission,layouts,permission==="observed"?extras:[]);
 for(const [id,sets] of Object.entries(requirements)){
 const keys=sets[permission],i=restrict(full,keys),s=openCross(i,t,flow),a=s.answer,v=a.facts[id].state,cut=keys.map(k=>{const sub=restrict(full,keys.filter(x=>x!==k)),b=solveCross(sub,t,flow);return {removed:k,state:b.facts[id].state,pass:b.facts[id].state!=="T"};});
 const pass=s.consume(a).audit.pass&&v==="T"&&cut.every(r=>r.pass);
 runs.push({id,permission,keys,input:i,state:v,proof:a.facts[id].deps,cut,pass});checks.push({id:permission+":"+id,pass});
 }}
 return {summary:{runs:runs.length,passed:runs.filter(x=>x.pass).length,deletions:runs.flatMap(x=>x.cut).length,deletionsPassed:runs.flatMap(x=>x.cut).filter(x=>x.pass).length,sourceGroups:1},checks,runs};
}
