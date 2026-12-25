import {financeAcross,verifyFinance} from './finance_across.mjs';
import {projectAt,solvePrefix} from './example_a_e150_working.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x));
const ids=a=>a?.claims.map(c=>c.id)??[];
const yearText=x=>JSON.stringify(x).includes("己未");
const neutral=x=>{const i=cp(x);for(const c of Object.values(i.cells)){if(c.occupancySource)c.occupancySource="opaque";for(const r of c.rows)if(r.source)r.source="opaque";}for(const a of Object.values(i.anchors))if(a.source)a.source="opaque";for(const r of [...i.overlays,...i.links,...i.timeLinks])if(r.source)r.source="opaque";return i;};
export function scoreWorking(rawRuns,layouts,f125,e100,f){
 const table={stems:f125.stems,mutagen:f125.mutagen,flow:e100.flowRows,mutagenSource:"E051/初39",flowSource:"E100 CORR-001"},ct={version:"E051/初39",stems:f.stems,kinds:f.kinds,rows:f.rows},checks=[],prefix=[],counter=[],base=rawRuns[2].input;
 function run(raw,phase,permission,visible){const p=projectAt(raw,phase,permission,layouts,{visible});return {projection:p,result:solvePrefix(p.input,table,ct)};}
 const old=financeAcross(rawRuns[1].input,table),blind=financeAcross(neutral(rawRuns[1].input),table);
 const oldText=yearText(old),blindText=yearText(blind),blindStillMao=blind.stages.N.target.answer.views.some(v=>v.site===3&&v.occupancy==="empty");
 checks.push({id:"old future text reproduced",pass:oldText&&verifyFinance(rawRuns[1].input,old,table).pass},{id:"renaming alone retains future fact",pass:!blindText&&blindStillMao});
 const variants=[["baseline",()=>{}],["delete annual",i=>{delete i.anchors.annual;delete i.cells[3];i.overlays=i.overlays.filter(r=>r.layer!=="Y");i.links=[];i.timeLinks=[];}],["change annual stem",i=>i.anchors.annual.stem="甲"],["replace Mao cell",i=>{i.cells[3].occupancy="occupied";i.cells[3].occupancySource="future different";i.cells[3].rows=[{chart:"A",layer:"P",period:"fixed",name:"破军",site:3,value:"T",source:"future"}];}],["reverse year rows",i=>{i.overlays.reverse();i.links.reverse();i.timeLinks.reverse();}],["annual counterproof",i=>{i.overlays.push({...i.overlays.find(r=>r.layer==="Y"),value:"F",source:"future counterproof"});i.timeLinks.push({...i.timeLinks[0],value:"F",source:"future contrary"});}],["replace all annual evidence",i=>{i.anchors.annual={chart:"A",layer:"Y",period:"Y9",root:0,stem:"壬",source:"future altered"};i.cells[3]={site:3,chart:"A",occupancy:"occupied",occupancySource:"future changed",rows:[]};i.overlays=i.overlays.filter(r=>r.layer!=="Y");i.links=[];i.timeLinks=[];}]];
 for(const phase of ["N","D"])for(const permission of ["observed","layout"]){
 const visible=phase==="N"?[5,9]:[1,3,5,7,9,11],first=run(base,phase,permission,visible);
 for(const [id,mut] of variants){const i=cp(base);mut(i);const z=run(i,phase,permission,visible),a=z.result.answer,pass=z.result.audit.pass&&equal(first.result,z.result)&&equal(first.projection.input,z.projection.input)&&!yearText(z.result)&&!yearText(z.projection.input);
 prefix.push({phase,permission,id,pass,claims:ids(a),actions:a?.actions,layout:z.projection.layout,derived:z.projection.derived,projection:z.projection.input});checks.push({id:phase+":"+permission+":"+id,pass});}
 }
 for(const name of ["太阳","天梁","文曲"]){const baseline=run(base,"Y","observed",base.observedSites),oldBase=financeAcross(base,table);
 for(const mode of ["visible","missing","contradiction","restore"]){const i=cp(base),r=i.cells[9].rows.find(x=>x.name===name);if(mode==="missing")i.cells[9].rows=i.cells[9].rows.filter(x=>x.name!==name);if(mode==="contradiction")i.cells[9].rows.push({...r,value:"F",source:"counterproof"});if(mode==="restore"){i.cells[9].rows.push({...r,value:"F",source:"counterproof"});i.cells[9].rows=i.cells[9].rows.filter(x=>!(x.name===name&&x.value==="F"));}
 const z=run(i,"Y","observed",i.observedSites),a=z.result.answer,oldAnswer=financeAcross(i,table),all=ids(a),keep=mode==="visible"||mode==="restore",expected={colocation:name!=="文曲"||keep,borrowQu:name!=="文曲"||keep,borrowSunbeam:name==="文曲"||keep},pass=z.result.audit.pass&&all.includes("Y_FLOW_COLOCATION")===expected.colocation&&all.includes("Y_JI_BORROW_CARRIER")===expected.borrowQu&&all.includes("Y_BORROW_SUNBEAM")===expected.borrowSunbeam&&(mode!=="restore"||equal(z.result,baseline.result));
 counter.push({name,mode,pass,old:ids(oldAnswer),new:all,expected,actions:a?.actions,positions:a?.positions});checks.push({id:name+":"+mode,pass});}
 }
 return {summary:{prefix:prefix.length,prefixPassed:prefix.filter(x=>x.pass).length,counter:counter.length,counterPassed:counter.filter(x=>x.pass).length,checks:checks.length,passed:checks.filter(x=>x.pass).length,oldText,blindText,blindStillMao},checks,prefix,counter};
}
