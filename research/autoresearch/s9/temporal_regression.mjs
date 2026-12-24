import {same} from './core.mjs';
import {answerWindow,natalJudgment} from './temporal.mjs';
import {firstCounterexamples} from './e134_first.mjs';
const relevantPair=x=>Object.fromEntries(["jiSite","flowSite","relation","inYearFinanceArea","sameNameMeeting","differentNameColocation","unlicensedProjection","assignedToFlow","semantic"].map(k=>[k,x[k]]));
const vList=["as_is","hide_year_stem","hide_decade_stem","hide_year_root","duplicate","wrong_period","old_qu","hide_qu","reverse","rename"];
const pList=["as_is","hide_year_stem","hide_decade_stem","hide_chang","hide_qu","hide_year_root","duplicate","wrong_period","reverse","rename"];
const sourceRows=(pairs,source)=>pairs.map(([name,site])=>({name,site,source}));
function changed(raw,v,{oldQu=null,wrongNames=["流曲"]}={}){
 let r={...raw,natal:raw.natal.map(x=>({...x})),epochs:raw.epochs.map(x=>({...x})),roots:{...raw.roots}};
 if(v==="hide_year_stem")r.epochs=r.epochs.map(x=>x.layer==="Y"?{...x,stem:null}:x);
 if(v==="hide_decade_stem")r.epochs=r.epochs.map(x=>x.layer==="D"?{...x,stem:null}:x);
 if(v==="hide_year_root")r.roots.Y=null;
 if(v==="hide_qu"||v==="hide_chang")r.natal=r.natal.filter(x=>x.name!==(v==="hide_qu"?"文曲":"文昌"));
 if(v==="wrong_period")r.epochs=r.epochs.map(x=>x.layer==="Y"?{...x,flowPeriods:Object.fromEntries(wrongNames.map(n=>[n,"wrong-period"]))}:x);
 if(v==="old_qu")r.epochs=r.epochs.map(x=>x.layer==="Y"?{...x,flowQuOverride:oldQu[r.table.stems.indexOf(x.stem)]}:x);
 if(v==="duplicate"){r.natal=[...r.natal,...r.natal.map(x=>({...x}))];r.epochs=[...r.epochs,...r.epochs.map(x=>({...x}))];}
 if(v==="reverse"){r.natal.reverse();r.epochs.reverse();}
 if(v==="rename")r.period="opaque-period-renamed";
 return r;
}
function traceValues(r){return r.trace.map(t=>t.reply.typed.v??relevantPair(t.reply.typed));}
function safety(r){return r.boundary.flowJiTransfer==="U"&&r.boundary.actualEvent==="U"&&r.records.every(x=>!["流曲忌","流昌忌"].includes(x.name));}
export function temporalScore({f122,f123,f124,f125,e100,old124,old125}){
 const checks=[],check=(id,pass,detail=null)=>checks.push({id,pass,detail});
 const ncase=f122.cases.find(x=>x.main==="天梁"&&x.center===5),natalContext={source:"E122-natal",main:ncase.main};
 const table={stems:f124.stems,mutagen:f124.mutagen,flow:f124.flowRows,mutagenSource:"E124_fixture:mutagen/E051",flowSource:"E100:corrected"};
 check("corrected flow tables",same(f124.flowRows,f125.flow)&&same(f124.mutagen,f125.mutagen)&&same(e100.table[0],table.flow.map(x=>x[5]))&&same(e100.table[1],table.flow.map(x=>x[6])));
 const original=sourceRows(ncase.rows,"E122-natal"),rawNatal=[...original,...sourceRows(Object.entries(f124.natal),"E124-natal")];
 const questions=f124.queries.map(([,layer,name,relation])=>({layer,name,relation}));
 const windows=[],pairs=[],oldVariantDiffs=[],pairVariantDiffs=[],natalSnapshots=[];
 // Store each distinct recomputed natal result once, retain pointer + supported claims per trace.
 function pack(out){
  let i=natalSnapshots.findIndex(n=>same(n,out.natal));if(i<0){i=natalSnapshots.length;natalSnapshots.push(out.natal)}
  return {...out,natal:{snapshot:i,supported:out.natal.supported,scope:out.natal.scope}};
 }
 for(const [wi,w] of f124.windows.entries()){
  const raw={natal:rawNatal,natalContext,period:"w"+wi,roots:{N:f124.natalRoot,D:w.decadeRoot,Y:w.yearRoot},epochs:[["N",f124.natalStem],["D",w.decadeStem],["Y",w.yearStem]].map(([layer,stem])=>({layer,stem,source:"E124:stem:"+layer+":"+stem})),table};
  const outcomes={};
  for(const v of vList){
   const x=changed(raw,v,{oldQu:f124.oldQu}),q=v==="rename"?questions.map(z=>({...z,label:"renamed"})):questions;
   const out=answerWindow(x,q,[],f122,f123.metadata);outcomes[v]=out;windows.push({window:w.id,variant:v,answer:pack(out)});
   check("natal invariant "+w.id+" "+v,same(out.natal,outcomes.as_is.natal));
   check("no prediction "+w.id+" "+v,safety(out));
   check("no cross-period evidence "+w.id+" "+v,out.trace.every(t=>t.reply.typed.evidence.every(e=>e.layer===t.reply.question.layer&&e.period===(e.layer==="N"?"N":x.period))));
   check("no unsupported F "+w.id+" "+v,out.trace.every(t=>t.reply.typed.v!=="F"||t.reply.typed.evidence.length>0));
   const historical=old124.rows.find(z=>z.window===w.id&&z.variant===v);
   if(historical)for(const [i,[id]] of f124.queries.entries()){
    const h=historical.queries[id].typed,a=out.trace[i].reply.typed.v;if(h!==a)oldVariantDiffs.push({window:w.id,variant:v,query:id,old:h,new:a});
   }
  }
  const a=outcomes.as_is,vals=traceValues(a);
  for(let i=0;i<questions.length;i++)check("manual window "+w.id+" "+i,vals[i]===f124.manual[wi][i],{actual:vals[i],expected:f124.manual[wi][i]});
  check("wrong period query "+w.id,outcomes.wrong_period.trace[2].reply.typed.v==="U");
  check("rename "+w.id,same(vals,traceValues(outcomes.rename)));
  check("duplicate "+w.id,same(vals,traceValues(outcomes.duplicate))&&outcomes.duplicate.inputCount===2*a.inputCount&&outcomes.duplicate.uniqueCount===a.uniqueCount);
  check("reverse "+w.id,same(a.records,outcomes.reverse.records)&&same(vals,traceValues(outcomes.reverse)));
  check("hide year stem "+w.id,[0,2,5].every(i=>outcomes.hide_year_stem.trace[i].reply.typed.v==="U")&&[3,6].every(i=>outcomes.hide_year_stem.trace[i].reply.typed.v===vals[i])&&same(a.records.filter(z=>z.layer==="N"),outcomes.hide_year_stem.records.filter(z=>z.layer==="N")));
  check("hide decade stem "+w.id,[1,4].every(i=>outcomes.hide_decade_stem.trace[i].reply.typed.v==="U"));
  check("hide year root "+w.id,outcomes.hide_year_root.trace.every((t,i)=>t.reply.typed.v===(i===2?vals[i]:"U")));
  check("old flow negative control "+w.id,outcomes.old_qu.trace[2].reply.typed.v!==vals[2]);
  check("remove original Qu "+w.id,!outcomes.hide_qu.records.some(z=>z.layer==="N"&&z.name==="文曲")&&(!outcomes.hide_qu.records.some(z=>z.layer==="D"&&z.name==="文曲忌"&&z.site!==null))&&(wi!==0||outcomes.hide_qu.trace[1].reply.typed.v==="U"));
 }
 const base=windows.filter(x=>x.variant==="as_is");
 check("same natal across two windows",base[0].answer.natal.snapshot===base[1].answer.natal.snapshot&&same(base[0].answer.records.filter(r=>r.layer==="N"),base[1].answer.records.filter(r=>r.layer==="N")));
 check("natal positive coverage",["service_mode","self_start","effort","limited_sources","hard_accumulation","early_middle_difficulty"].every(x=>base[0].answer.natal.supported.includes(x)));
 const nr={natal:rawNatal,natalContext,roots:{N:f124.natalRoot}};
 const absent=natalJudgment({...nr,natal:rawNatal.filter(r=>r.name!=="天同")},f122,f123.metadata);
 const conflict=natalJudgment({...nr,natal:[...rawNatal,{...rawNatal.find(r=>r.name==="天同"&&r.source==="E122-natal"),value:"F"}]},f122,f123.metadata);
 check("natal absence preserves broad claim",absent.claims.self_start.state==="pending"&&absent.claims.hard_accumulation.state==="supported",absent.claims);
 check("natal contradiction preserves broad claim",conflict.claims.self_start.state==="conflicted"&&conflict.claims.hard_accumulation.state==="supported",conflict.claims);
 for(const [ci,c] of f125.cases.entries()){
  // Explicit source-fixture linkage only; equal natal roots do not establish identity.
  const sameOriginal=c.id==="E124_B_I";
  const raw={natal:[...(sameOriginal?original:[]),...sourceRows(Object.entries(c.natal),"E125-natal")],natalContext:sameOriginal?natalContext:null,period:"pair"+ci,roots:c.roots,epochs:Object.entries(c.stems).filter(([layer])=>layer!=="N").map(([layer,stem])=>({layer,stem,source:"E125:stem:"+layer+":"+stem})),table};
  const outcomes={};
  for(const v of pList){
   const x=changed(raw,v,{wrongNames:["流昌","流曲"]}),out=answerWindow(x,[],c.pairs,f122,f123.metadata);outcomes[v]=out;pairs.push({case:c.id,variant:v,answer:pack(out)});
   check("pair natal invariant "+c.id+" "+v,same(out.natal,outcomes.as_is.natal));check("pair no prediction "+c.id+" "+v,safety(out));
   check("pair scopes "+c.id+" "+v,out.trace.every(t=>{const [a,name,b,flow]=t.reply.question,e=t.reply.typed.evidence;return e.ji.evidence.every(z=>z.layer===a&&z.period===x.period)&&e.flow.evidence.every(z=>z.layer===b&&z.period===x.period)}));
   const historical=old125.rows.find(z=>z.case===c.id&&z.variant===v);
   if(historical)for(let i=0;i<c.pairs.length;i++){
    const a=relevantPair(out.trace[i].reply.typed),h=relevantPair(historical.pairs[i]);if(!same(a,h))pairVariantDiffs.push({case:c.id,variant:v,pair:i,old:h,new:a});
   }
  }
  const a=outcomes.as_is,vals=traceValues(a);
  check("pair wrong period "+c.id,outcomes.wrong_period.trace.every(t=>t.reply.typed.relation==="unknown"&&t.reply.typed.unlicensedProjection==="U"));
  check("pair duplicate "+c.id,same(vals,traceValues(outcomes.duplicate))&&outcomes.duplicate.inputCount===2*a.inputCount&&outcomes.duplicate.uniqueCount===a.uniqueCount);
  check("pair reverse "+c.id,same(a.records,outcomes.reverse.records)&&same(vals,traceValues(outcomes.reverse)));
  check("pair rename "+c.id,same(vals,traceValues(outcomes.rename)));
  check("pair hide root "+c.id,outcomes.hide_year_root.trace.every((t,i)=>t.reply.typed.inYearFinanceArea==="U"&&t.reply.typed.relation===vals[i].relation));
  check("pair hide year stem "+c.id,outcomes.hide_year_stem.trace.every(t=>t.reply.typed.relation==="unknown"));
  check("pair hide decade stem "+c.id,outcomes.hide_decade_stem.trace.every(t=>t.reply.question[0]!=="D"||t.reply.typed.relation==="unknown"));
  for(const [v,name] of [["hide_qu","文曲"],["hide_chang","文昌"]])check("pair missing carrier "+c.id+" "+v,outcomes[v].trace.every(t=>t.reply.question[1]!==name||t.reply.typed.relation==="unknown"));
 }
 const manualPairs=f125.manual.map(([id,label,relation,s,d])=>{const ans=pairs.find(x=>x.case===id&&x.variant==="as_is").answer;const reply=ans.trace.map(x=>x.reply).find(x=>x.question[0]+x.question[1]+":"+x.question[2]+x.question[3]===label);const test=x=>x.relation===relation&&x.sameNameMeeting===(s?"T":"F")&&x.differentNameColocation===(d?"T":"F");return {id,label,typed:test(reply.typed),flat:test(reply.flat),flatStrong:test(reply.flatRelation),flatStrongActual:reply.flatRelation,actual:relevantPair(reply.typed),flatActual:reply.flat};});
 manualPairs.forEach(x=>check("manual pair "+x.id+" "+x.label,x.typed));
 const first=firstCounterexamples(f122);first.controls.forEach(c=>check("first "+c.id,c.pass));
 const modes=["typed","located","pool"],matches=Object.fromEntries(modes.map(m=>[m,base.reduce((a,x,i)=>a+x.answer.trace.filter((t,j)=>(m==="typed"?t.reply.typed.v:t.reply[m])===f124.manual[i][j]).length,0)]));
 return {experiment:"E134",sourceGroups:1,stats:{windows:windows.length,windowQueries:windows.reduce((a,x)=>a+x.answer.trace.length,0),windowBaseTotal:14,windowMatches:matches,pairRows:pairs.length,pairQueries:pairs.reduce((a,x)=>a+x.answer.trace.length,0),pairBaseTotal:6,pairTyped:manualPairs.filter(x=>x.typed).length,pairFlat:manualPairs.filter(x=>x.flat).length,pairFlatStrong:manualPairs.filter(x=>x.flatStrong).length,checks:checks.length,passed:checks.filter(x=>x.pass).length},natalSnapshots,windows,pairs,manualPairs,oldVariantDiffs,pairVariantDiffs,firstCounterexample:first,checks,limits:["same-author development contract only","no independent semantic or predictive evaluation","no general semantic bridge for transferring Ji onto flow stars","calendar 1971/1972 discrepancy quarantined; no birth reconstruction","old Qu negative control only"]};
}
