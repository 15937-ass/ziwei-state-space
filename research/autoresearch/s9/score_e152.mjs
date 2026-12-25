import {natalExam,openExam} from './exam_e152.mjs';
import {unifiedAnswer,verifyUnified} from './unified_answer.mjs';
import {sharedAnswer} from './shared_hour.mjs';
import {examConditions} from './exam_conditions.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),R=[0,1,2,3,4,5,6,7,8,9,10,11],B="子丑寅卯辰巳午未申酉戌亥",S="甲乙丙丁戊己庚辛壬癸",CQ=["文昌","文曲"],HT={文昌:[10,9,8,7,6,5,4,3,2,1,0,11],文曲:[4,5,6,7,8,9,10,11,0,1,2,3]},LU=[2,3,5,6,5,6,8,9,11,0],M="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" ");
const sort=a=>a.slice().sort(),ids=a=>sort((a.claims??a.items??[]).map(c=>c.id)),src=x=>typeof x==="string"&&!!x.trim(),same=(a,b)=>equal(sort(a),sort(b)),four=c=>[c,(c+4)%12,(c+8)%12,(c+6)%12],keMap={己:"天梁",戊:"太阳",甲:"武曲"};
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
// Group by actual visible contract rather than generated question ID; source is retained separately, not used as answer cue.
export function visibleKey(i){
 const rows=(i.rows??[]).filter(r=>r.chart===i.chart&&src(r.source)&&src(r.name)&&R.includes(r.site)&&["T","F"].includes(r.value)&&((r.layer==="P"&&r.period==="fixed")||(["N","D","Y"].includes(r.layer)&&src(r.period)))).map(({chart,layer,period,name,site,value})=>({chart,layer,period,name,site,value})).map(x=>JSON.stringify(canonical(x)));
 const strip=a=>a?Object.fromEntries(Object.entries(a).filter(([k])=>k!=="source")):null;
 return JSON.stringify(canonical({chart:i.chart,question:i.question,anchors:Object.fromEntries(Object.entries(i.anchors??{}).map(([k,a])=>[k,strip(a)])),annuals:(i.annuals??(i.anchors?.annual?[i.anchors.annual]:[])).map(strip),links:(i.links??[]).map(strip),rows:sort([...new Set(rows)])}));
}
const makeRow=(i,n,s,layer="P",period="fixed",value="T",source="E152 synthetic control")=>({chart:i.chart,name:n,site:s,layer,period,value,source});
const trim=(a)=>({gate:a.gate,ids:ids(a),relative:a.relative??null,hours:a.physical?.hours??null,stars:a.physical?.stars??null,carrier:a.carrier??null,solar:a.solar??null,actions:a.actions??a.next,stop:a.stop,claims:a.claims??a.items,globalConclusion:a.globalConclusion});
function layoutMap(prior){return Object.fromEntries(R.map(z=>[z,Object.fromEntries(prior.slots.filter(s=>s.z===B[z]&&s.g).flatMap(s=>s.g.split("+").map(n=>[n,B.indexOf(s.p)])))]));}
// Direct reference is separate from implementation: explicit lookup table from E047 and direct enumeration of allowed sites.
export function referenceNatal(raw,permission,prior){
 const i=raw,a=i.anchors?.natal,q=i.question??{},empty=()=>({ids:[],hours:null,relative:"U",solar:null});
 if(!a||a.chart!==i.chart||a.layer!=="N"||!src(a.source)||!R.includes(a.root)||q.layer!=="N"||q.role!=="life"||q.goal!=="exam"||q.period!==a.period||!Number.isInteger(a.cycle)||a.cycle<0||a.cycle>=60||a.stem!==S[a.cycle%10]||a.branch!==B[a.cycle%12])return empty();
 const rs=i.rows.filter(r=>r.chart===i.chart&&src(r.source)&&src(r.name)&&R.includes(r.site)&&["T","F"].includes(r.value)),p=rs.filter(r=>r.layer==="P"&&r.period==="fixed"),c=a.root,d=four(c),op=d[3],tr=d.slice(1,3),map=layoutMap(prior);
 const zs=R.filter(z=>p.filter(r=>M.includes(r.name)).every(r=>r.value==="T"?map[z][r.name]===r.site:map[z][r.name]!==r.site));
 if(!zs.length)return empty();
 const hr=p.filter(r=>CQ.includes(r.name)),hours=R.filter(h=>hr.every(r=>r.value==="T"?HT[r.name][h]===r.site:HT[r.name][h]!==r.site));
 const rawSites=(rows)=>R.filter(s=>rows.every(r=>r.value==="T"?s===r.site:s!==r.site));
 const own=n=>rawSites(p.filter(r=>r.name===n)),poss=n=>permission==="derived"?[...new Set(hours.map(h=>HT[n][h]))]:own(n);
 const allIn=(s,d)=>s.length>0&&s.every(x=>d.includes(x)),allOut=(s,d)=>s.length>0&&s.every(x=>!d.includes(x)),observed=(n,d)=>allIn(own(n),d);
 const lu=(d)=>{const ps=own("禄存");return ps.length===1&&ps[0]===LU[S.indexOf(a.stem)]&&d.includes(ps[0]);};
 const n=keMap[a.stem],m=rs.filter(r=>r.layer==="N"&&r.period===a.period&&r.name.endsWith("化科")),ke=!!n&&observed(n,[c])&&m.some(r=>r.name===n+"化科"&&r.value==="T"&&r.site===c)&&allIn(rawSites(m.filter(r=>r.name===n+"化科")),[c])&&!m.some(r=>r.value==="T"&&r.name!==n+"化科");
 const tl=observed("天梁",[c]),sun=observed("太阳",[op]),zi=[0,6].includes(c),mao=[3,9].includes(c),cp=poss("文昌"),qp=poss("文曲"),claims=[];
 if(n==="天梁"&&ke)claims.push("TL_GENERAL");
 const form=!!hours.length&&(zi&&tl&&sun&&lu([c,op])&&allIn(cp,d)||mao&&tl&&observed("太阳",[c])&&lu([c])&&allIn(cp,[c]));
 if(form)claims.push("FORM_WITNESS");
 const tt=own("天同"),jj=own("天机"),yy=own("太阴");
 const special=tl&&sun&&lu([c,op])&&allIn(tt,tr)&&tt.length===1&&zs.every(z=>Object.entries(map[z]).filter(([name,site])=>site===tt[0]).map(([n])=>n).join(",")==="天同")&&allIn(jj,tr)&&allIn(yy,tr)&&jj.length===1&&yy.length===1&&jj[0]===yy[0];
 let relative="U",solar=null;
 if(zi&&n==="天梁"&&ke&&special&&hours.length){if(form&&allIn(cp,d)&&allIn(qp,d)){claims.push("TL_FORM");relative="FORM";}else if(allOut(cp,d)&&allOut(qp,d)){claims.push("TL_WEAK");relative="WEAK";}}
 if(zi&&n==="太阳"&&ke){
  claims.push("SUN_GENERAL");
  const worlds=permission==="derived"?hours.map(h=>[HT.文昌[h],HT.文曲[h]]):cp.flatMap(x=>qp.map(y=>[x,y]));
  const truth=[[],[],[],[]];
  for(const z of zs){const extended=d.concat(d.filter(s=>!Object.values(map[z]).includes(s)).map(s=>(s+6)%12));for(const [x,y] of worlds){truth[0].push(d.includes(x)&&d.includes(y));truth[1].push(d.includes(x)||d.includes(y));truth[2].push(extended.includes(x)&&extended.includes(y));truth[3].push(extended.includes(x)||extended.includes(y));}}
  solar=hours.length?truth.map(a=>a.length&&a.every(Boolean)?"T":a.length&&a.every(x=>!x)?"F":a.length?"U":"C"):["C","C","C","C"];
  if(solar.every(s=>s==="T"))claims.push("SUN_NECESSARY");
 }
 if(n==="武曲"&&ke)claims.push("WU_LIMIT","WU_REPUTATION");
 return {ids:sort(claims),hours,relative,solar};
}
function checkReference(i,a,p,prior){const r=referenceNatal(i,p,prior);return {expected:r,pass:equal(ids(a),r.ids)&&equal(a.physical?.hours??null,r.hours)&&a.relative===r.relative&&equal(a.solar?.readings??null,r.solar)};}
export function cross96(f,prior,t,book){
 const runs=[],checks=[],counts={},queries={observed:0,derived:0};
 const check=(id,pass,detail)=>checks.push({id,pass:!!pass,...(pass?{}:{detail})});
 for(const base of ["ziWeak","wuWeak"])for(const h of R){
 const full=cp(f.bases[base]);full.rows=full.rows.filter(r=>!CQ.includes(r.name));
 const oracle=CQ.map(n=>makeRow(full,n,HT[n][h],"P","fixed","T","E144 conditional observed row"));
 full.rows.push(...oracle);
 const d=four(full.anchors.natal.root),C=d.includes(HT.文昌[h]),Q=d.includes(HT.文曲[h]),want=sort(["TL_GENERAL",...(C?["FORM_WITNESS"]:[]),...(C&&Q?["TL_FORM"]:!C&&!Q?["TL_WEAK"]:[])]);
 for(let mask=0;mask<4;mask++){
  const i={...full,rows:full.rows.filter(r=>!CQ.includes(r.name)||mask&(1<<CQ.indexOf(r.name)))};
  const old=unifiedAnswer(i,book),shared=sharedAnswer(i),exam=examConditions(i),obs=natalExam(i,"observed",t),der=natalExam(i,"derived",t),oldIds=ids(old),sharedIds=ids(shared),examIds=ids(exam),derIds=ids(der),obsIds=ids(obs);
  const reasons=oldIds.filter(x=>!sharedIds.includes(x)).map(x=>({id:x,reason:x==="TL_FORM"?"single Chang is not sufficient for relative formation":"other"})).concat(sharedIds.filter(x=>!oldIds.includes(x)).map(x=>({id:x,reason:"shared-hour inference supplies missing placement or absence"})));
  const category=equal(oldIds,sharedIds)?"same":oldIds.includes("TL_FORM")&&!sharedIds.includes("TL_FORM")?"old_extra_single_form":sharedIds.includes("TL_WEAK")&&!oldIds.includes("TL_WEAK")?"derived_weak":sharedIds.includes("FORM_WITNESS")&&!oldIds.includes("FORM_WITNESS")?(sharedIds.includes("TL_FORM")?"derived_form_and_relative":"derived_form_only"):"other";
  counts[category]=(counts[category]??0)+1;
  const pass=equal(sharedIds,examIds)&&equal(sharedIds,derIds)&&checkReference(i,obs,"observed",prior).pass&&checkReference(i,der,"derived",prior).pass;
  check(base+":"+h+":"+mask,pass,{oldIds,sharedIds,examIds,derIds,obsIds});
  const tracks={};for(const p of ["observed","derived"]){let raw=cp(i),a=natalExam(raw,p,t),steps=[];while(a.actions.some(x=>x.type==="fixed_star_placement")&&steps.length<2){const action=a.actions.find(x=>x.type==="fixed_star_placement"),r=oracle.find(r=>r.name===action.name&&!raw.rows.some(x=>equal(x,r)));if(!r)break;raw.rows.push(r);steps.push({action,returned:r,before:ids(a)});a=natalExam(raw,p,t);}queries[p]+=steps.length;tracks[p]={steps,final:ids(a),pass:equal(ids(a),want)};check("query:"+base+":"+h+":"+mask+":"+p,tracks[p].pass,{want,actual:ids(a),actions:a.actions});}
  runs.push({base,h,mask,category,reasons,old:oldIds,shared:sharedIds,exam:examIds,observed:trim(obs),derived:trim(der),visibleKey:visibleKey(i),query:tracks,pass});
 }}
 const zero=[];for(const [base,positions] of [["ziWeak",[9,3]],["ziForm",[8,8]]]){
 const i=cp(f.bases[base]);i.rows=i.rows.filter(r=>!CQ.includes(r.name)).concat(CQ.map((n,k)=>makeRow(i,n,positions[k])));
 const old=unifiedAnswer(i,book),o=natalExam(i,"observed",t),d=natalExam(i,"derived",t),pass=equal(ids(o),["TL_GENERAL"])&&equal(ids(d),["TL_GENERAL"])&&o.physical.hours.length===0&&d.physical.hours.length===0&&o.stop==="resolve_hour_conflict"&&d.stop==="resolve_hour_conflict";
 zero.push({base,positions,old:ids(old),observed:trim(o),derived:trim(d),input:i,pass});check("zero:"+base,pass);}
 check("management counts",equal(counts,{same:56,old_extra_single_form:8,derived_weak:24,derived_form_and_relative:4,derived_form_only:4}),counts);
 return {summary:{runs:runs.length,differences:96-counts.same,counts,queries,checks:checks.length,passed:checks.filter(x=>x.pass).length},checks,runs,zero};
}
export function generateMain(record,prior,t){
 const map=layoutMap(prior),pos=map[record.z],stem=record.stem,si=S.indexOf(stem),names=t.rows[si],root=pos[names[2]],i={chart:"A",question:{goal:"exam",role:"life",layer:"N",period:"N1"},anchors:{natal:{chart:"A",layer:"N",period:"N1",root,stem,cycle:si,branch:B[si],source:"conditional epoch"}},rows:[]};
 const x={...pos,文昌:HT.文昌[record.h],文曲:HT.文曲[record.h],禄存:LU[si]};
 const mk=(n,s,l="P",p="fixed")=>makeRow(i,n,s,l,p,"T","E146 conditional "+n+" "+s);
 i.rows=Object.entries(x).map(([n,s])=>mk(n,s));i.rows.push(...names.map((n,k)=>mk(n+"化"+t.kinds[k],x[n],"N","N1")));
 i.rows=i.rows.filter(r=>r.name!=="文昌"||record.mask&1).filter(r=>!["文曲","文曲化忌"].includes(r.name)||record.mask&2);
 return i;
}
export function scoreMain(records,probes,prior,t){
 const checks=[],runs=[],check=(id,pass,detail)=>checks.push({id,pass:!!pass,...(pass?{}:{detail})});
 const totals={main:{n:0,stemOnly:0,stemPlusKe:0,direct:0,positive:0},probes:{n:0,stemOnly:0,stemPlusKe:0,direct:0,positive:0}};
 for(const [group,arr] of [["main",records],["probes",probes]]){
 for(const r of arr){const i=group==="main"?generateMain(r,prior,t):r.input,old=examConditions(i),o=natalExam(i,"observed",t),d=natalExam(i,"derived",t),a=checkReference(i,o,"observed",prior),b=checkReference(i,d,"derived",prior),expected=b.expected.ids.includes("TL_GENERAL"),g=totals[group],stem=i.anchors.natal.stem==="己",root=i.anchors.natal.root,anchor=i.anchors.natal;
 const stemKe=stem&&i.rows.some(x=>x.chart===i.chart&&x.layer==="N"&&x.period===anchor.period&&x.name==="天梁化科"&&x.value==="T"&&x.site===root);
 const oldIds=ids(old),archiveIds=group==="main"?sort(r.answer.claims):ids(r.answer),legacy=equal(oldIds,archiveIds),pass=a.pass&&b.pass&&legacy&&d.globalConclusion==="U"&&o.globalConclusion==="U";
 g.n++;g.stemOnly+=+(stem===expected);g.stemPlusKe+=+(stemKe===expected);g.direct+=+(ids(d).includes("TL_GENERAL")===expected);g.positive+=+expected;
 check(group+":"+r.id,pass,{referenceO:a,referenceD:b,oldIds,archiveIds,observed:ids(o),derived:ids(d)});
 runs.push({group,id:r.id,visibleKey:visibleKey(i),old:oldIds,observed:trim(o),derived:trim(d),expected:a.expected,expectedDerived:b.expected,pass,oldArchiveEqual:legacy});
 }}
 return {summary:{main:records.length,probes:probes.length,totals,checks:checks.length,passed:checks.filter(x=>x.pass).length},checks,runs};
}
export function scoreUnifiedReplay(records,prior,t,book,criteria){
 const runs=[],checks=[];
 for(const r of records){const i=r.input,old=unifiedAnswer(i,book),oldAudit=verifyUnified(i,old,criteria),archive=equal(old,r.answer),o=openExam(i,"observed",t,book,criteria),d=openExam(i,"derived",t,book,criteria);
 const re=i.question.layer==="N"?[checkReference(i,o.answer.answer,"observed",prior),checkReference(i,d.answer.answer,"derived",prior)]:[];
 const pass=oldAudit.pass&&archive&&o.consume(o.answer).audit.pass&&d.consume(d.answer).audit.pass&&re.every(x=>x.pass)&&(i.question.layer==="N"||equal(o.answer.answer,old)&&equal(d.answer.answer,old));
 checks.push({id:r.id,pass,...(pass?{}:{oldAudit,archive,re})});
 runs.push({id:r.id,group:r.group,visibleKey:visibleKey(i),old:ids(old),observed:trim(o.answer.answer),derived:trim(d.answer.answer),route:d.answer.route,pass,oldArchiveEqual:archive,reference:re});
 }
 return {summary:{runs:runs.length,natal:runs.filter(r=>r.route==="natal_E152").length,annual:runs.filter(r=>r.route==="annual_E143").length,checks:checks.length,passed:checks.filter(c=>c.pass).length},checks,runs};
}

export function compactMain(r){
 const {runs:all,...rest}=r;
 const compact=a=>{const {claims,carrier,stars,...keep}=a;return {...keep,claims:claims.map(c=>({id:c.id,meaning:c.meaning,source:c.source,limit:c.limit,evidence:c.evidence.map(r=>[r.layer,r.period,r.name??"anchor",r.site??r.root,r.value??r.stem,r.source]),proof:c.proof?{permission:c.proof.permission,hours:c.proof.hours,stars:c.proof.stars,solar:c.proof.solar}:null})),carrier:carrier?{name:carrier.name,state:carrier.state,anchor:carrier.anchor,physicalRows:carrier.physicalRows,markRows:carrier.markRows}:null,stars:stars?.map(({rows,...x})=>x)??null}};
 const compactRuns=all.map(({observed,derived,visibleKey,...x})=>({...x,visibleKey,observed:compact(observed),derived:compact(derived)}));return {...rest,runs:compactRuns.map(({visibleKey,...x})=>({...x,visibleKey}))};
}
