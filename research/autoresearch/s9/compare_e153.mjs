import {auditFinanceCarriers as oldFinance} from './finance_carrier_e149.mjs';
import {openExampleA as oldPrefix,sourceReceipt} from './example_a_e150.mjs';
import {buildInput as oldBuild,openCross as oldCross} from './cross_period_e151.mjs';
import {scoreLive153} from './score_e153.mjs';
import {openCheckedExam} from './exam_e152_checked.mjs';
const copy=x=>JSON.parse(JSON.stringify(x));
export function scoreComparisons153(raw,layouts,f,g,e,first){
 const t={version:"E051/初39",stems:f.stems,kinds:f.kinds,rows:f.rows},ft={stems:g.stems,mutagen:g.mutagen,flow:e.flowRows,mutagenSource:"E051/初39",flowSource:"E100 CORR-001"};
 const req=[{layer:"D",kind:"忌",carrier:"文昌"},{layer:"Y",kind:"忌",carrier:"文曲"}],receipt=sourceReceipt(raw,"1cd57c205297f78004c0d59db7cb77b05ecad53313757e55d8f1c78600609e9a");
 function oldRun(i,l){
  const a=oldFinance(i,ft,t,req),p=oldPrefix(i,"Y","observed",layouts,ft,t,{receipt}),z=p.consume(p.answer),cross={};
  for(const m of ["observed","table"]){const s=oldCross(oldBuild(i,"Y",m,layouts),t,e.flowRows),c=s.consume(s.answer);cross[m]={pass:c.audit.pass,state:c.answer.facts[l==="D"?"D_CHANG_JI":"Y_QU_JI"].state};}
  return {finance:a.consumed.answer.jointContext,prefix:z.answer.claims.some(c=>c.id==="DY_CONTEXT"),cross,accepted:a.consumed.audit.pass&&z.audit.pass&&Object.values(cross).every(x=>x.pass)};
 }
 const live=scoreLive153(raw,layouts,f,g,e,first),rows=first.result.map((r,k)=>{
  const a=oldRun(r.input,r.layer),no=copy(r.input);no.overlays=no.overlays.filter(x=>x.value!=="F");const b=oldRun(no,r.layer),want=r.same?"C":"T",pass=x=>x.accepted&&x.finance===want&&x.prefix===!r.same&&Object.values(x.cross).every(y=>y.state===want);
  const u=live.runs[k];return {layer:r.layer,site:r.site,same:r.same,old:a,ignore:b,expected:want,oldPass:pass(a),ignorePass:pass(b),directPass:u.direct.pass&&u.direct.expected.facts[r.layer==="D"?0:1].state===want,repairPass:u.pass};
 });
 const counts=Object.fromEntries(["old","ignore","direct","repair"].map(m=>[m,rows.filter(r=>r[m+"Pass"]).length]));
 return {summary:{cases:rows.length,counts,oldFalseWithdraw:rows.filter(r=>!r.same&&!r.oldPass).length,ignoreMissConflict:rows.filter(r=>r.same&&!r.ignorePass).length},rows};
}
export function scoreNegative152(n,t,p,b,c){
 return ["observed","derived"].map(permission=>{const a=openCheckedExam(n.input,permission,t,p,b,c),v=a.consume(a.answer),x=v.answer.answer;return {permission,audit:v.audit,claims:x.claims.map(z=>z.id),carrier:x.carrier?.state??null,pass:v.audit.pass&&x.claims.length===1&&x.claims[0].id==="FORM_WITNESS"};});
}
