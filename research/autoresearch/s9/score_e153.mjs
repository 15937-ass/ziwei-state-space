import {openPositionCompatibility} from './position_compatibility_e153.mjs';
import {auditFinanceCarriers,financeCarrierInput} from './finance_carrier_e153.mjs';
import {openExampleA,sourceReceipt} from './example_a_e153.mjs';
import {buildInput,openCross} from './cross_period_e153.mjs';
import {strictRecordEqual as eq} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),R=Array.from({length:12},(_,i)=>i),K=["禄","权","科","忌"],S="甲乙丙丁戊己庚辛壬癸";
const tableRows=["廉破武阳","机梁紫阴","同机昌廉","阴同机巨","贪阴阳机","武贪梁曲","阳武府同","巨阳曲昌","梁紫府武","破巨阴贪"],short={廉:"廉贞",破:"破军",武:"武曲",阳:"太阳",机:"天机",梁:"天梁",紫:"紫微",阴:"太阴",同:"天同",昌:"文昌",巨:"巨门",贪:"贪狼",曲:"文曲",府:"天府"};
const mnemonic=tableRows.map(x=>[...x].map(n=>short[n]));
const sort=x=>x.slice().sort(),ids=a=>sort(a.claims.map(c=>c.id)),states=a=>Object.fromEntries(Object.entries(a.facts).map(([k,v])=>[k,v.state]));
const good=x=>typeof x==="string"&&x.trim().length>0;
const bound=(r,a)=>a&&r.chart===a.chart&&r.layer===a.layer&&r.period===a.period;
const stateAll=x=>x.includes("C")?"C":x.includes("F")?"F":x.includes("U")?"U":"T";
// Direct finite reference: enumerate table rows and absolute positions independently. No use of adapter projection,
// returned compatibility answers, or generated claim IDs as truth. Distinct local observation and period quantifier.
export function directPosition(i,permission){
 const facts=i.requirements.map((q,index)=>{
 const a=q.binding,valid=a&&a.chart===i.chart&&good(a.source)&&good(q.source)&&K.includes(q.kind)&&q.value!=="F"&&i.anchors.some(x=>bound(x,a)&&good(x.source)&&(x.stem==null||S.includes(x.stem)));
 const raw=i.rows.filter(r=>bound(r,a)&&good(r.source)&&good(r.carrier)&&K.includes(r.kind)&&["T","F"].includes(r.value)&&(r.extent==="period"?(r.site==null):R.includes(r.site)));
 const carriers=[...new Set(raw.map(r=>r.carrier))],global=[];
 for(const k of K)for(const n of carriers){
 const x=raw.filter(r=>r.kind===k&&r.carrier===n);
 if(x.some(r=>r.value==="T"))global.push([k,n,true]);
 if(x.some(r=>r.extent==="period"&&r.value==="F")||R.every(s=>x.some(r=>r.extent!=="period"&&r.site===s&&r.value==="F")))global.push([k,n,false]);
 }
 const anchorStems=i.anchors.filter(r=>bound(r,a)&&good(r.source)&&r.stem!=null&&S.includes(r.stem)).map(r=>r.stem);
 const allowed=[...S].filter((s,j)=>anchorStems.every(x=>x===s)&&global.every(([k,n,v])=>(mnemonic[j][K.indexOf(k)]===n)===v));
 const elig=allowed.map(s=>mnemonic[S.indexOf(s)][K.indexOf(q.kind)]===q.carrier),tableState=!valid?"U":!allowed.length?"C":elig.every(Boolean)?"T":elig.every(x=>!x)?"F":"U";
 const pr=i.physical.filter(r=>r.chart===i.chart&&r.layer==="P"&&r.period==="fixed"&&r.name===q.carrier&&good(r.source)&&R.includes(r.site)&&["T","F"].includes(r.value));
 const positives=new Set(pr.filter(r=>r.value==="T").map(r=>r.site)),excluded=new Set(pr.filter(r=>r.value==="F").map(r=>r.site));
 const physical=R.filter(s=>!excluded.has(s)&&(!positives.size||positives.size===1&&positives.has(s))),site=physical.length===1&&positives.size===1?physical[0]:null;
 const own=raw.filter(r=>r.carrier===q.carrier&&r.kind===q.kind),pos=new Set(own.filter(r=>r.extent!=="period"&&r.value==="T").map(r=>r.site)),neg=new Set(own.filter(r=>r.extent!=="period"&&r.value==="F").map(r=>r.site)),periodNegative=own.some(r=>r.extent==="period"&&r.value==="F")||neg.size===12;
 const candidates=physical.filter(s=>!periodNegative&&!neg.has(s)&&(!pos.size||pos.size===1&&pos.has(s)));
 let state="U";
 if(valid){
  if(tableState==="C"||physical.length===0||!candidates.length&&(pos.size||tableState==="T"))state="C";
  else if(tableState==="F"||periodNegative||site!==null&&neg.has(site))state="F";
  else if(site!==null&&tableState==="T"&&(permission==="table"||pos.has(site)))state="T";
 }
 return {index,state,tableState,physical,site,candidates,periodNegative,observed:state==="T"&&pos.has(site)};
 });
 const scopes=i.requirements.map(r=>r.binding).filter(a=>a&&a.chart===i.chart&&good(a.source)&&i.anchors.some(x=>bound(x,a)&&good(x.source)&&(x.stem==null||S.includes(x.stem))));
 const uniq=[...new Set(scopes.map(x=>x.layer+"/"+x.period))],e=i.relation;let relation=!e&&uniq.length<=1?"not_requested":"U";
 if(e&&e.kind==="contains"&&e.from.layer==="D"&&e.to.layer==="Y"&&uniq.length===2&&uniq.includes("D/"+e.from.period)&&uniq.includes("Y/"+e.to.period)){
 const v=i.links.filter(r=>r.chart===i.chart&&r.kind==="contains"&&r.from.layer===e.from.layer&&r.from.period===e.from.period&&r.to.layer===e.to.layer&&r.to.period===e.to.period&&good(r.source)&&["T","F"].includes(r.value)).map(r=>r.value);
 relation=v.includes("T")?v.includes("F")?"C":"T":v.includes("F")?"F":"U";
 }
 const positionState=facts.length?stateAll(facts.map(f=>f.state)):"U",jointContext=positionState!=="T"?positionState:relation==="not_requested"?"T":relation;
 return {facts,relation,positionState,jointContext};
}
function compare(i,a,p){
 const d=directPosition(i,p),actual=a.positionFacts.map((f,index)=>({index,state:f.state,tableState:f.tableState,physical:f.physical.candidates,site:f.physical.knownSite,candidates:f.positionCandidates,periodNegative:f.periodNegative,observed:f.observed}));
 return {pass:eq(actual,d.facts)&&a.relation.state===d.relation&&a.positionState===d.positionState&&a.jointContext===d.jointContext&&a.event==="U"&&a.textIntent==="U"&&a.reachability==="U",expected:d,actual};
}
function tables(f,g,e){return {t:{version:"E051/初39",stems:f.stems,kinds:f.kinds,rows:f.rows},ft:{stems:g.stems,mutagen:g.mutagen,flow:e.flowRows,mutagenSource:"E051/初39",flowSource:"E100 CORR-001"}};}
const req=[{layer:"D",kind:"忌",carrier:"文昌"},{layer:"Y",kind:"忌",carrier:"文曲"}];
const doc="1cd57c205297f78004c0d59db7cb77b05ecad53313757e55d8f1c78600609e9a";
export function scoreLive153(raw,layouts,f,g,e,first){
 const {t,ft}=tables(f,g,e),receipt=sourceReceipt(raw,doc),checks=[],runs=[],check=(id,pass,detail)=>checks.push({id,pass:!!pass,...(pass?{}:{detail})});
 function run(i,phase="Y",permission="observed",supp=[]){
 const q=auditFinanceCarriers(i,ft,t,req),s=openExampleA(i,phase,permission,layouts,ft,t,{receipt}),z=s.consume(s.answer),cross={};
 for(const mode of ["table","observed"]){const v=openCross(buildInput(i,phase,mode,layouts,supp),t,e.flowRows),c=v.consume(v.answer);cross[mode]={answer:c.answer,audit:c.audit};}
 return {finance:q,prefix:z,cross};
 }
 function summarize(z){
 return {finance:{audit:z.finance.consumed.audit,marks:Object.fromEntries(Object.entries(z.finance.facts.marks).map(([k,v])=>[k,v.state])),position:z.finance.consumed.answer.positionFacts,table:z.finance.consumed.answer.tableCompatibility,joint:z.finance.consumed.answer.jointContext,relation:z.finance.consumed.answer.relation.state},prefix:{audit:z.prefix.audit,ids:ids(z.prefix.answer),quotes:sort(z.prefix.answer.quotes.map(c=>c.id)),time:z.prefix.answer.time.state,carrier:z.prefix.answer.carrier.jointContext,marks:Object.fromEntries(Object.entries(z.prefix.answer.stages).map(([l,s])=>[l,s.mark.state])),position:z.prefix.answer.carrier.positionFacts},cross:Object.fromEntries(Object.entries(z.cross).map(([m,c])=>[m,{audit:c.audit,states:states(c.answer),allowed:c.answer.allowed}]))};
 }
 const base=run(raw),b=summarize(base);check("baseline",b.finance.joint==="T"&&b.prefix.ids.includes("DY_CONTEXT")&&b.cross.table.states.N_CLIP_D_JI==="T");
 check("40 source table cells",eq(t.rows,mnemonic));
 const removedD=["D_JI_OPPOSITE","DY_CONTEXT"],removedY=["Y_JI_BORROW_CARRIER","Y_FLOW_COLOCATION","DY_CONTEXT"];
 const crossD=["D_CHANG_JI","SAME_CHANG_CROSS_PERIOD","D_OPPOSITE","N_CLIP_D_JI"],crossY=["Y_QU_JI","Y_FLOW_COLOCATION"];
 function expectedCross(mode,l,same){const v=cp(b.cross[mode].states);if(same){for(const k of l==="D"?crossD:crossY)v[k]="C";}return v;}
 for(const old of first.result){
  const z=run(old.input),a=summarize(z),l=old.layer,want=old.same?"C":"T",ix=l==="D"?0:1,other=1-ix;
  const wantIds=b.prefix.ids.filter(k=>!old.same||!(l==="D"?removedD:removedY).includes(k));
  const wantQuotes=b.prefix.quotes.filter(k=>!(old.same&&l==="Y"&&k==="Y_CASE_STRENGTH"));
  // In observed mode, independent N Ke is unobserved; C for D overrides the conjunction, as fixed by E151.
  const c=compare(z.finance.input,z.finance.consumed.answer,"table");
  const pass=a.finance.audit.pass&&a.prefix.audit.pass&&Object.values(a.cross).every(x=>x.audit.pass)&&c.pass&&a.finance.position[ix].state===want&&a.finance.position[other].state==="T"&&a.finance.joint===want&&a.finance.relation==="T"&&a.prefix.time==="T"&&a.prefix.carrier===want&&eq(a.prefix.ids,wantIds)&&eq(a.prefix.quotes,wantQuotes)&&["table","observed"].every(m=>eq(a.cross[m].states,expectedCross(m,l,old.same)));
  check(l+":"+old.site,pass,{actual:a,expected:{want,ids:wantIds,quotes:wantQuotes,cross:Object.fromEntries(["table","observed"].map(m=>[m,expectedCross(m,l,old.same)]))},direct:c});
  runs.push({layer:l,site:old.site,same:old.same,input:old.input,answer:a,direct:c,pass});
 }
 const rev=cp(first.result.find(x=>x.same).input);rev.overlays.reverse();const r=summarize(run(rev));check("reverse positives negatives",r.finance.joint==="C"&&r.finance.relation==="T"&&r.cross.table.states.D_CHANG_JI==="C");
 const back=cp(rev);back.overlays=back.overlays.filter(x=>x.value!=="F");const restored=summarize(run(back));check("withdraw and restore same-site negative",eq(restored.prefix.ids,b.prefix.ids)&&eq(restored.cross.table.states,b.cross.table.states)&&restored.finance.joint==="T");
 const wrong=cp(raw);wrong.overlays.find(x=>x.name==="文昌化忌").site=9;const w=summarize(run(wrong));check("wrong position positive",w.finance.position[0].state==="C"&&w.finance.table==="T"&&w.finance.relation==="T"&&!w.prefix.ids.includes("D_JI_OPPOSITE")&&w.cross.table.states.D_CHANG_JI==="C");
 const mis=cp(raw);const rr=mis.overlays[0];mis.overlays.push({...rr,value:"F",chart:"B"},{...rr,value:"F",period:"D2"});const m=summarize(run(mis));check("foreign chart and period",eq(m.prefix.ids,b.prefix.ids)&&eq(m.cross.table.states,b.cross.table.states)&&m.finance.joint==="T");
 const no=cp(raw);no.overlays=no.overlays.filter(r=>r.name!=="文昌化忌");const n=summarize(run(no));check("table vs observed no positive mark",n.finance.position[0].basis==="table_and_physical"&&n.cross.table.states.D_CHANG_JI==="T"&&n.cross.observed.states.D_CHANG_JI==="U");
 const missing=cp(raw);missing.cells[5].rows=missing.cells[5].rows.filter(r=>r.name!=="文昌");const u=summarize(run(missing));check("physical carrier missing even with positive mark",u.finance.position[0].state==="U"&&u.finance.relation==="T"&&!u.prefix.ids.includes("D_JI_OPPOSITE")&&u.cross.table.states.D_CHANG_JI==="U");
 const future=cp(raw);future.overlays.push({...future.overlays[1],value:"F",site:9});const d=run(raw,"D"),h=run(future,"D");check("future Y negative not visible in D prefix",eq(d.prefix.answer,h.prefix.answer)&&eq(d.cross.table.answer,h.cross.table.answer)&&eq(d.cross.observed.answer,h.cross.observed.answer));
 const both=cp(first.result.find(x=>x.same&&x.layer==="D").input);both.timeLinks=[];const x=summarize(run(both));check("independent missing time edge",x.finance.joint==="C"&&x.finance.relation==="U"&&x.prefix.time==="U"&&x.cross.table.states.Y_QU_JI==="T");
 const se=openExampleA(raw,"Y","observed",layouts,ft,t,{receipt}),bad=cp(se.answer);bad.carrier.positionFacts[0].physical.knownSite=9;check("reject fabricated location in prefix",!se.consume(bad).audit.pass);
 const sc=openCross(buildInput(raw,"Y","table",layouts),t,e.flowRows),cb=cp(sc.answer);cb.facts.D_CHANG_JI.deps[0].site=9;check("reject fabricated cross proof",!sc.consume(cb).audit.pass);
 return {summary:{checks:checks.length,passed:checks.filter(c=>c.pass).length,original:12,originalPassed:runs.filter(r=>r.pass).length,otherRetained:runs.filter(r=>!r.same&&r.pass).length,sameConflict:runs.filter(r=>r.same&&r.pass).length,sourceGroups:1},checks,base:b,runs,controls:{reverse:r,restored,wrongPosition:w,foreign:m,withdraw:n,missing:u,independentEdge:x}};
}
export function scoreLocal153(raw,f,g,e){
 const {t,ft}=tables(f,g,e),base=financeCarrierInput(raw,ft,req).input,checks=[],runs=[],check=(id,pass,detail)=>checks.push({id,pass:!!pass,...(pass?{}:{detail})});
 const d=base.rows.find(r=>r.layer==="D"),neg=(s,extra={})=>({...d,site:s,value:"F",source:"conditional local exclusion "+s,...extra});
 const edit=(fn)=>{const i=cp(base);fn(i);return i;};
 const removeD=i=>{i.rows=i.rows.filter(r=>r.layer!=="D");},removeP=i=>{i.physical=i.physical.filter(r=>r.name!=="文昌");};
 const cases=[
 ["baseline",base,"T","T","T"],
 ["other site",edit(i=>i.rows.push(neg(9))),"T","T","T"],
 ["same site",edit(i=>i.rows.push(neg(5))),"C","C","T"],
 ["same site reverse order",edit(i=>i.rows.unshift(neg(5))),"C","C","T"],
 ["two negative sites",edit(i=>i.rows.push(neg(1),neg(9))),"T","T","T"],
 ["eleven other negative sites",edit(i=>{for(const s of R.filter(s=>s!==5))i.rows.push(neg(s));}),"T","T","T"],
 ["all twelve negative",edit(i=>{for(const s of R)i.rows.push(neg(s));}),"C","C","T"],
 ["other negative but no positive",edit(i=>{removeD(i);i.rows.push(neg(9));}),"T","U","T"],
 ["same negative but no positive",edit(i=>{removeD(i);i.rows.push(neg(5));}),"C","C","T"],
 ["no observation",edit(removeD),"T","U","T"],
 ["no physical but explicit positive",edit(removeP),"U","U","T"],
 ["no physical and two possible sites",edit(i=>{removeP(i);removeD(i);for(const s of R.filter(s=>![5,9].includes(s)))i.rows.push(neg(s));}),"U","U","T"],
 ["no physical and only one nonexcluded site",edit(i=>{removeP(i);removeD(i);for(const s of R.filter(s=>s!==5))i.rows.push(neg(s));}),"U","U","T"],
 ["no physical and all twelve excluded",edit(i=>{removeP(i);removeD(i);for(const s of R)i.rows.push(neg(s));}),"C","C","T"],
 ["explicit full-period negative",edit(i=>{removeD(i);i.rows.push(neg(null,{extent:"period",source:"explicit period exclusion"}));}),"C","C","T"],
 ["unknown stem plus explicit period negative",edit(i=>{removeD(i);i.anchors.find(a=>a.layer==="D").stem=null;i.rows.push(neg(null,{extent:"period",source:"explicit period exclusion"}));}),"F","F","T"],
 ["unknown stem no observation",edit(i=>{removeD(i);i.anchors.find(a=>a.layer==="D").stem=null;}),"U","U","T"],
 ["unknown stem valid positive",edit(i=>{i.anchors.find(a=>a.layer==="D").stem=null;}),"T","T","T"],
 ["two physical positives",edit(i=>i.physical.push({...i.physical.find(r=>r.name==="文昌"),site:9,source:"incompatible physical position"})),"C","C","T"],
 ["physical positive counter",edit(i=>i.physical.push({...i.physical.find(r=>r.name==="文昌"),value:"F",source:"physical counter"})),"C","C","T"],
 ["positive mark at wrong site",edit(i=>i.rows.find(r=>r.layer==="D").site=9),"C","C","T"],
 ["two positive mark locations",edit(i=>i.rows.push({...d,site:9,source:"second positive"})),"C","C","T"],
 ["foreign and other-period negatives",edit(i=>i.rows.push(neg(5,{chart:"B"}),neg(5,{period:"D2"}))),"T","T","T"],
 ["duplicate",edit(i=>i.rows.push(cp(d),neg(9),neg(9))),"T","T","T"],
 ["negative edge",edit(i=>i.links[0].value="F"),"T","T","F"],
 ["contradictory edge",edit(i=>i.links.push({...i.links[0],value:"F",source:"edge counter"})),"T","T","C"],
 ["missing edge",edit(i=>i.links=[]),"T","T","U"],
 ["local conflict plus positive edge",edit(i=>i.rows.push(neg(5))),"C","C","T"],
 ["malformed site-less negative",edit(i=>i.rows.push(neg(null))),"T","T","T"],
 ["different carrier at different site negative",edit(i=>i.rows.push(neg(9,{carrier:"文曲"}))),"T","T","T"]
 ];
 for(const [id,i,table,observed,rel] of cases)for(const p of ["table","observed"]){
 const s=openPositionCompatibility(i,t,p),c=s.consume(s.answer),a=c.answer,ref=compare(i,a,p),want=p==="table"?table:observed;
 const pass=c.audit.pass&&ref.pass&&a.positionFacts[0].state===want&&a.positionFacts[1].state==="T"&&a.relation.state===rel;
 check(id+":"+p,pass,{want,rel,actual:ref.actual,direct:ref.expected});
 runs.push({id,permission:p,input:i,expected:want,relation:rel,answer:a,direct:ref,pass});
 }
 const other=runs.find(r=>r.id==="other site"&&r.permission==="table").answer;check("local negative retained in proof but not promoted",other.positionFacts[0].localRows.some(r=>r.site===9&&r.value==="F")&&!other.projection.some(x=>x.predicate.value==="F"));
 const eleven=runs.find(r=>r.id==="no physical and only one nonexcluded site"&&r.permission==="observed").answer;check("elimination is not positive observation",eq(eleven.positionFacts[0].positionCandidates,[5])&&!eleven.positionFacts[0].observed&&eleven.positionFacts[0].state==="U");
 const all=runs.find(r=>r.id==="all twelve negative"&&r.permission==="table").answer;check("quantifier certificate all 12",all.projection.some(x=>x.predicate.value==="F"&&new Set(x.witnesses.map(r=>r.site)).size===12));
 const s=openPositionCompatibility(base,t),mutators=[["wrong site",x=>x.positionFacts[0].physical.knownSite=9],["wrong eligibility",x=>x.positionFacts[0].tableState="F"],["delete observed evidence",x=>x.positionFacts[0].localRows=[]],["wrong time",x=>x.relation.state="F"],["force joint",x=>x.jointContext="F"],["forge positive",x=>x.positionFacts[0].observed=false]];
 for(const [id,fn] of mutators){const a=cp(s.answer);fn(a);check("attack "+id,!s.consume(a).audit.pass);}
 const c=s.consume(s.answer);let frozen=false;try{c.answer.positionFacts[0].physical.knownSite=9;}catch(e){frozen=true;}check("frozen consumed snapshot",frozen&&s.consume(c.answer).audit.pass);
 return {summary:{cases:runs.length,casePassed:runs.filter(r=>r.pass).length,checks:checks.length,passed:checks.filter(c=>c.pass).length,sourceGroups:1},checks,runs};
}
